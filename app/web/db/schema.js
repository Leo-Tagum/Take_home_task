// @ts-check
/**
 * Drizzle schema (design doc §3 — 5 related tables).
 *
 * `sessions` is Shopify's OAuth session-storage table (backs
 * `db/session-storage.js`); the other four are Persona Manager's own data.
 */
import { relations } from "drizzle-orm";
import {
  boolean,
  datetime,
  int,
  json,
  mysqlTable,
  text,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/mysql-core";

/** One row per installed store. */
export const shops = mysqlTable("shops", {
  id: int("id").autoincrement().primaryKey(),
  shopDomain: varchar("shop_domain", { length: 255 }).notNull().unique(),
  accessToken: text("access_token").notNull(),
  installedAt: timestamp("installed_at").notNull().defaultNow(),
});

/**
 * Shopify session persistence for `DrizzleSessionStorage` — the visible
 * "we implemented OAuth persistence" table. `id` is the Shopify session id
 * (offline sessions use `offline_<shop>`), not a surrogate key.
 */
export const sessions = mysqlTable("sessions", {
  id: varchar("id", { length: 255 }).primaryKey(),
  shop: varchar("shop", { length: 255 }).notNull(),
  state: varchar("state", { length: 255 }),
  isOnline: boolean("is_online").notNull().default(false),
  expires: datetime("expires"),
  accessToken: text("access_token"),
  scope: text("scope"),
});

export const personas = mysqlTable("personas", {
  id: int("id").autoincrement().primaryKey(),
  shopId: int("shop_id")
    .notNull()
    .references(() => shops.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  icon: varchar("icon", { length: 32 }).notNull().default("🧑"),
  description: text("description"),
  budgetMin: int("budget_min").notNull().default(0),
  budgetMax: int("budget_max").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
});

/** Persona ↔ Shopify product assignment, with the per-assignment "why this fits" note. */
export const personaProducts = mysqlTable(
  "persona_products",
  {
    id: int("id").autoincrement().primaryKey(),
    personaId: int("persona_id")
      .notNull()
      .references(() => personas.id, { onDelete: "cascade" }),
    productGid: varchar("product_gid", { length: 255 }).notNull(),
    // Denormalized for cheap rendering without a Shopify round-trip.
    productTitle: varchar("product_title", { length: 500 }),
    fitNote: text("fit_note"),
  },
  (table) => [unique("persona_product_unique").on(table.personaId, table.productGid)]
);

/** Plain-English spec translations, synced to the product's `clearspec.spec_translations` metafield. */
export const specTranslations = mysqlTable(
  "spec_translations",
  {
    id: int("id").autoincrement().primaryKey(),
    shopId: int("shop_id")
      .notNull()
      .references(() => shops.id, { onDelete: "cascade" }),
    productGid: varchar("product_gid", { length: 255 }).notNull(),
    specField: varchar("spec_field", { length: 100 }).notNull(),
    technicalValue: text("technical_value"),
    plainEnglish: text("plain_english"),
    syncedAt: timestamp("synced_at"),
  },
  (table) => [
    unique("spec_translation_unique").on(table.shopId, table.productGid, table.specField),
  ]
);

export const activityLog = mysqlTable("activity_log", {
  id: int("id").autoincrement().primaryKey(),
  shopId: int("shop_id")
    .notNull()
    .references(() => shops.id, { onDelete: "cascade" }),
  actor: varchar("actor", { length: 255 }).notNull(),
  /** created | updated | deleted | synced | seeded */
  action: varchar("action", { length: 20 }).notNull(),
  entityType: varchar("entity_type", { length: 50 }).notNull(),
  entityId: varchar("entity_id", { length: 255 }),
  details: json("details"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const shopsRelations = relations(shops, ({ many }) => ({
  personas: many(personas),
  specTranslations: many(specTranslations),
  activityLog: many(activityLog),
}));

export const personasRelations = relations(personas, ({ one, many }) => ({
  shop: one(shops, { fields: [personas.shopId], references: [shops.id] }),
  products: many(personaProducts),
}));

export const personaProductsRelations = relations(personaProducts, ({ one }) => ({
  persona: one(personas, { fields: [personaProducts.personaId], references: [personas.id] }),
}));

export const specTranslationsRelations = relations(specTranslations, ({ one }) => ({
  shop: one(shops, { fields: [specTranslations.shopId], references: [shops.id] }),
}));

export const activityLogRelations = relations(activityLog, ({ one }) => ({
  shop: one(shops, { fields: [activityLog.shopId], references: [shops.id] }),
}));
