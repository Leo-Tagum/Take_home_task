// @ts-check
import {
  mysqlTable,
  varchar,
  boolean,
  bigint,
  int,
  json,
  text,
  timestamp,
  mysqlEnum,
  index,
} from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

/**
 * Shopify session storage.
 *
 * Column names deliberately match the property names on @shopify/shopify-api's
 * Session class (id, shop, state, isOnline, scope, accessToken, expires,
 * onlineAccessInfo) so rows round-trip through Session.fromPropertyArray() /
 * session.toPropertyArray() with no field mapping. See db/sessionStorage.js.
 *
 * installedAt/uninstalledAt are our own bookkeeping, not part of the Session
 * interface.
 */
export const shops = mysqlTable(
  "shops",
  {
    id: varchar("id", { length: 255 }).primaryKey(), // session id, e.g. `offline_<shop>`
    shop: varchar("shop", { length: 255 }).notNull(),
    state: varchar("state", { length: 255 }).notNull(),
    isOnline: boolean("isOnline").notNull().default(false),
    scope: varchar("scope", { length: 1024 }),
    accessToken: varchar("accessToken", { length: 255 }),
    expires: bigint("expires", { mode: "number" }), // ms since epoch; null = offline token, no expiry
    onlineAccessInfo: bigint("onlineAccessInfo", { mode: "number" }), // associated user id, online sessions only
    installedAt: timestamp("installed_at").notNull().defaultNow(),
    uninstalledAt: timestamp("uninstalled_at"),
  },
  (t) => [index("shops_shop_idx").on(t.shop)]
);

/** Use-case -> spec-tier -> software rules, the merchant-editable core data. */
export const rules = mysqlTable(
  "rules",
  {
    id: int("id").autoincrement().primaryKey(),
    shopId: varchar("shop_id", { length: 255 })
      .notNull()
      .references(() => shops.id),
    useCaseSlug: varchar("use_case_slug", { length: 100 }).notNull(), // e.g. "architecture-student"
    useCaseLabel: varchar("use_case_label", { length: 150 }).notNull(), // e.g. "Architecture Student"
    track: mysqlEnum("track", [
      "creative",
      "engineering",
      "gaming",
      "business",
      "general",
    ]).notNull(),
    specTier: mysqlEnum("spec_tier", [
      "starter",
      "balanced",
      "performance",
      "pro",
    ]).notNull(),
    reasonPlain: text("reason_plain").notNull(), // "Handles Revit and Twinmotion comfortably"
    specSummary: json("spec_summary").notNull(), // { cpu, gpu, ram, storage } as plain-language strings
    productTag: varchar("product_tag", { length: 100 }).notNull(), // matches the product tag Liquid filters on
    softwareRecommendations: json("software_recommendations").notNull(), // [{ name, why }]
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (t) => [index("rules_shop_use_case_idx").on(t.shopId, t.useCaseSlug)]
);

/** Audit trail: one row per rule create/update/delete, whole-row before/after snapshots. */
export const activityLog = mysqlTable(
  "activity_log",
  {
    id: int("id").autoincrement().primaryKey(),
    shopId: varchar("shop_id", { length: 255 })
      .notNull()
      .references(() => shops.id),
    ruleId: int("rule_id").references(() => rules.id, { onDelete: "set null" }),
    ruleSnapshotLabel: varchar("rule_snapshot_label", { length: 200 }), // denormalized, survives hard delete
    action: mysqlEnum("action", ["create", "update", "delete"]).notNull(),
    previousValue: json("previous_value"), // full rule row before the change, null on create
    newValue: json("new_value"), // full rule row after the change, null on delete
    actor: varchar("actor", { length: 255 }),
    changedAt: timestamp("changed_at").notNull().defaultNow(),
  },
  (t) => [index("activity_log_shop_changed_idx").on(t.shopId, t.changedAt)]
);

export const shopsRelations = relations(shops, ({ many }) => ({
  rules: many(rules),
  activityLog: many(activityLog),
}));

export const rulesRelations = relations(rules, ({ one, many }) => ({
  shop: one(shops, { fields: [rules.shopId], references: [shops.id] }),
  activityLog: many(activityLog),
}));

export const activityLogRelations = relations(activityLog, ({ one }) => ({
  shop: one(shops, { fields: [activityLog.shopId], references: [shops.id] }),
  rule: one(rules, { fields: [activityLog.ruleId], references: [rules.id] }),
}));
