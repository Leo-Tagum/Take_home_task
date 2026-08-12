// @ts-check
import { and, desc, eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { rules, activityLog } from "../db/schema.js";

/**
 * CRUD for the use-case -> spec-tier -> software rules, with every mutation
 * wrapped in a transaction alongside an activity_log row (audit trail).
 * See APP_DECISIONS.md for why: whole-row snapshots, one transaction per
 * write so the rule and its audit entry never go out of sync.
 */

/** @typedef {{ useCaseSlug?: string, useCaseLabel?: string, track?: string, specTier?: string, reasonPlain?: string, specSummary?: object, productTag?: string, softwareRecommendations?: readonly object[], isActive?: boolean }} RuleInput */

// Fields a client is allowed to set. shopId/id/createdAt/updatedAt are
// server-owned — never trust a client payload for those, even though the
// route handlers don't currently forward them either (defense in depth).
/** @type {(keyof RuleInput)[]} */
const WRITABLE_FIELDS = [
  "useCaseSlug",
  "useCaseLabel",
  "track",
  "specTier",
  "reasonPlain",
  "specSummary",
  "productTag",
  "softwareRecommendations",
  "isActive",
];

/**
 * Filters a client payload down to the writable field set. The return type
 * is intentionally loose (Object.fromEntries can't preserve per-key literal
 * types) — the real safety net is runtime, not compile-time: business-rule
 * validation below requires the right fields/shape, and MySQL's own enum
 * columns (track, specTier) reject invalid values as a backstop.
 * @param {RuleInput} data
 * @returns {any}
 */
function pickWritableFields(data) {
  return Object.fromEntries(
    WRITABLE_FIELDS.filter((field) => data[field] !== undefined).map((field) => [field, data[field]])
  );
}

/** Thrown for business-rule violations (as opposed to unexpected server errors) —
 * routes catch this specifically to return 400 with the message, per the rule
 * form spec (docs/specs/rule-create-edit-form.md). */
export class ValidationError extends Error {}

const REQUIRED_FIELDS = [
  "useCaseSlug",
  "useCaseLabel",
  "track",
  "specTier",
  "reasonPlain",
  "specSummary",
  "productTag",
  "softwareRecommendations",
];

const SPEC_SUMMARY_KEYS = ["cpu", "gpu", "ram", "storage"];

/**
 * Validates the *effective* final state of a rule (already merged with any
 * existing row, for updates) against the hard requirements from the rule
 * form spec: required fields present, at least one software recommendation,
 * and all four plain-language spec fields filled in.
 * @param {Record<string, any>} effective
 */
function validateRuleShape(effective) {
  const missing = REQUIRED_FIELDS.filter(
    (field) => effective[field] === undefined || effective[field] === null || effective[field] === ""
  );
  if (missing.length > 0) {
    throw new ValidationError(`Missing required field(s): ${missing.join(", ")}`);
  }

  const hasSoftware = Array.isArray(effective.softwareRecommendations)
    && effective.softwareRecommendations.some((row) => row && String(row.name || "").trim());
  if (!hasSoftware) {
    throw new ValidationError("At least one software recommendation is required.");
  }

  const specSummary = effective.specSummary || {};
  const missingSpecs = SPEC_SUMMARY_KEYS.filter((key) => !String(specSummary[key] || "").trim());
  if (missingSpecs.length > 0) {
    throw new ValidationError(`Missing spec field(s): ${missingSpecs.join(", ")}`);
  }
}

/**
 * Blocks a second active rule for the same (use case, spec tier) pair — the
 * quiz matches on persona *and* budget tier (see APP_DECISIONS.md, "Persona
 * + budget tier matching"), so a persona can have up to one active rule per
 * spec tier (starter/balanced/performance/pro) rather than just one active
 * rule overall. Two active rules at the same persona+tier would be a silent,
 * confusing ambiguity rather than a hard error at write time. excludeRuleId
 * lets an update re-save its own row without tripping on itself.
 * @param {string} shopId
 * @param {string} useCaseSlug
 * @param {"starter" | "balanced" | "performance" | "pro"} specTier
 * @param {number} [excludeRuleId]
 */
async function assertNoDuplicateActiveRule(shopId, useCaseSlug, specTier, excludeRuleId) {
  const conditions = [
    eq(rules.shopId, shopId),
    eq(rules.useCaseSlug, useCaseSlug),
    eq(rules.specTier, specTier),
    eq(rules.isActive, true),
  ];
  const matches = await db.select().from(rules).where(and(...conditions));
  const conflict = matches.find((row) => row.id !== excludeRuleId);
  if (conflict) {
    throw new ValidationError(
      `An active rule for this use case at the ${specTier} tier already exists (id ${conflict.id}) — edit it instead of creating a duplicate.`
    );
  }
}

/**
 * @param {string} shopId
 * @param {{ includeInactive?: boolean }} [options]
 */
export async function listRules(shopId, { includeInactive = false } = {}) {
  const conditions = includeInactive
    ? eq(rules.shopId, shopId)
    : and(eq(rules.shopId, shopId), eq(rules.isActive, true));

  return db.select().from(rules).where(conditions).orderBy(rules.useCaseLabel);
}

/**
 * @param {string} shopId
 * @param {number} id
 */
export async function getRule(shopId, id) {
  const [row] = await db
    .select()
    .from(rules)
    .where(and(eq(rules.id, id), eq(rules.shopId, shopId)));
  return row;
}

/**
 * @param {string} shopId
 * @param {RuleInput} data
 * @param {string | null} [actor]
 */
export async function createRule(shopId, data, actor = null) {
  const writable = pickWritableFields(data);
  validateRuleShape(writable);
  if (writable.isActive !== false) {
    await assertNoDuplicateActiveRule(shopId, writable.useCaseSlug, writable.specTier);
  }

  return db.transaction(async (tx) => {
    // pickWritableFields' return type can't statically prove it matches the
    // schema's strict insert shape (see its own comment) — the runtime
    // allowlist + validateRuleShape + MySQL's enum columns are the actual
    // guardrails here, so this cast is a deliberate, narrow escape hatch.
    const insertValues = /** @type {any} */ ({ ...writable, shopId });
    const [result] = await tx.insert(rules).values(insertValues);
    const insertId = result.insertId;

    const [created] = await tx.select().from(rules).where(eq(rules.id, insertId));

    await tx.insert(activityLog).values({
      shopId,
      ruleId: created.id,
      ruleSnapshotLabel: created.useCaseLabel,
      action: "create",
      previousValue: null,
      newValue: created,
      actor,
    });

    return created;
  });
}

/**
 * @param {string} shopId
 * @param {number} id
 * @param {RuleInput} data
 * @param {string | null} [actor]
 */
export async function updateRule(shopId, id, data, actor = null) {
  const writable = pickWritableFields(data);

  // Validate against the *effective* final row (existing + incoming
  // changes merged), not just whatever fields this particular request
  // happened to send — a partial update shouldn't be able to leave the
  // row in an invalid state.
  const [existing] = await db.select().from(rules).where(and(eq(rules.id, id), eq(rules.shopId, shopId)));
  if (!existing) return undefined;
  // existing.specSummary comes back from Drizzle typed as `unknown` (it's a
  // JSON column with no `.$type<T>()` annotation on the schema) — cast to
  // spread it; the actual runtime shape is guaranteed by validateRuleShape
  // having passed on whatever created this row in the first place.
  const existingSpecSummary = /** @type {Record<string, string>} */ (existing.specSummary) || {};
  const effective = { ...existing, ...writable, specSummary: { ...existingSpecSummary, ...writable.specSummary } };
  validateRuleShape(effective);
  if (effective.isActive) {
    await assertNoDuplicateActiveRule(shopId, effective.useCaseSlug, effective.specTier, id);
  }

  return db.transaction(async (tx) => {
    const [before] = await tx
      .select()
      .from(rules)
      .where(and(eq(rules.id, id), eq(rules.shopId, shopId)));
    if (!before) return undefined;

    await tx
      .update(rules)
      .set(writable)
      .where(and(eq(rules.id, id), eq(rules.shopId, shopId)));

    const [after] = await tx.select().from(rules).where(eq(rules.id, id));

    await tx.insert(activityLog).values({
      shopId,
      ruleId: id,
      ruleSnapshotLabel: after.useCaseLabel,
      action: "update",
      previousValue: before,
      newValue: after,
      actor,
    });

    return after;
  });
}

/**
 * @param {string} shopId
 * @param {number} id
 * @param {string | null} [actor]
 */
export async function deleteRule(shopId, id, actor = null) {
  return db.transaction(async (tx) => {
    const [before] = await tx
      .select()
      .from(rules)
      .where(and(eq(rules.id, id), eq(rules.shopId, shopId)));
    if (!before) return false;

    // Insert the audit row while the rule still exists (FK requires it),
    // then delete — the FK's ON DELETE SET NULL nulls activity_log.rule_id
    // for this row too, which is fine: ruleSnapshotLabel keeps it readable.
    await tx.insert(activityLog).values({
      shopId,
      ruleId: id,
      ruleSnapshotLabel: before.useCaseLabel,
      action: "delete",
      previousValue: before,
      newValue: null,
      actor,
    });

    await tx.delete(rules).where(and(eq(rules.id, id), eq(rules.shopId, shopId)));

    return true;
  });
}

/**
 * @param {string} shopId
 * @param {{ ruleId?: number, action?: "create" | "update" | "delete", limit?: number, offset?: number }} [options]
 */
export async function listActivityLog(shopId, { ruleId, action, limit = 50, offset = 0 } = {}) {
  const conditions = [eq(activityLog.shopId, shopId)];
  if (ruleId) conditions.push(eq(activityLog.ruleId, ruleId));
  if (action) conditions.push(eq(activityLog.action, action));

  return db
    .select()
    .from(activityLog)
    .where(and(...conditions))
    .orderBy(desc(activityLog.changedAt))
    .limit(limit)
    .offset(offset);
}
