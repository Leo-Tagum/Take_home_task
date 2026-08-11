// @ts-check
import {
  CirclePlusMinor,
  DeleteMinor,
  EditMinor,
  PackageMajor,
  RefreshMinor,
} from "@shopify/polaris-icons";

/** Icon + Polaris `Icon` color per `activity_log.action` (schema.js: created|updated|deleted|synced|seeded). */
const ACTION_META = {
  created: { icon: CirclePlusMinor, color: "success" },
  updated: { icon: EditMinor, color: "interactive" },
  deleted: { icon: DeleteMinor, color: "critical" },
  synced: { icon: RefreshMinor, color: "highlight" },
  seeded: { icon: PackageMajor, color: "primary" },
};

const FALLBACK_META = { icon: EditMinor, color: "subdued" };

/** @param {string} action */
export function activityIconMeta(action) {
  return ACTION_META[action] ?? FALLBACK_META;
}

/** Polaris `Badge` `status` per action (task9.md 9.3's IndexTable action column). */
const ACTION_BADGE_STATUS = {
  created: "success",
  updated: "info",
  deleted: "critical",
  synced: "new",
  seeded: "attention",
};

/** @param {string} action */
export function actionBadgeStatus(action) {
  return ACTION_BADGE_STATUS[action];
}

/** Title-cased, underscore-free entity type for table cells ("persona_products" → "Persona products"). */
export function formatEntityType(entityType) {
  const words = entityType.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Builds the plain-English summary line for one `activity_log` row —
 * "Assigned 3 products to Video Editor" rather than raw action/entity
 * codes. `personasById` lets us resolve a friendlier name than a bare id
 * when the log row only stored `entityId` (task9.md 9.3 wants the same
 * treatment for the full activity page; this is the shared version).
 *
 * @param {{ actor: string, action: string, entityType: string, entityId: string | null, details: any }} row
 * @param {{ personasById?: Map<number, { name: string }> }} [context]
 */
export function summarizeActivity(row, { personasById } = {}) {
  const details = row.details ?? {};
  const personaName = (id) => personasById?.get(Number(id))?.name ?? `persona #${id}`;

  switch (`${row.entityType}:${row.action}`) {
    case "persona:created":
      return `Created persona "${details.name ?? personaName(row.entityId)}"`;
    case "persona:updated":
      return `Updated persona "${details.after?.name ?? details.before?.name ?? personaName(row.entityId)}"`;
    case "persona:deleted":
      return `Deleted persona "${details.name ?? `#${row.entityId}`}"`;
    case "persona:seeded":
      return `Loaded ${details.count ?? "the"} starter persona${details.count === 1 ? "" : "s"}`;
    case "persona_products:updated":
      return `Assigned ${details.count ?? 0} product${details.count === 1 ? "" : "s"} to ${personaName(row.entityId)}`;
    case "product:synced":
      return `Synced ${details.fields?.length ?? "spec"} translation${details.fields?.length === 1 ? "" : "s"} to the storefront`;
    default:
      return `${capitalize(row.action)} ${row.entityType.replace(/_/g, " ")}${row.entityId ? ` #${row.entityId}` : ""}`;
  }
}

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}
