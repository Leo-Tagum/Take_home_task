// @ts-check
import { Session } from "@shopify/shopify-api";
import { eq } from "drizzle-orm";
import { db } from "./client.js";
import { shops } from "./schema.js";

/**
 * Drizzle + MySQL implementation of @shopify/shopify-api's SessionStorage
 * interface, replacing the template's default SQLiteSessionStorage.
 *
 * The `shops` table's columns match Session's own property names 1:1, so
 * storing/loading is a direct round-trip through session.toPropertyArray()
 * and Session.fromPropertyArray() — no field mapping needed, same approach
 * the official SQLite/Postgres storage adapters use internally.
 */
export class DrizzleMySQLSessionStorage {
  async storeSession(session) {
    const row = Object.fromEntries(session.toPropertyArray());
    await db
      .insert(shops)
      .values(row)
      .onDuplicateKeyUpdate({ set: row });
    return true;
  }

  async loadSession(id) {
    const [row] = await db.select().from(shops).where(eq(shops.id, id));
    if (!row) return undefined;
    return this.rowToSession(row);
  }

  async deleteSession(id) {
    await db.delete(shops).where(eq(shops.id, id));
    return true;
  }

  async deleteSessions(ids) {
    for (const id of ids) {
      await db.delete(shops).where(eq(shops.id, id));
    }
    return true;
  }

  async findSessionsByShop(shop) {
    const rows = await db.select().from(shops).where(eq(shops.shop, shop));
    return rows.map((row) => this.rowToSession(row));
  }

  rowToSession(row) {
    // Session.fromPropertyArray() expects raw property entries; it converts
    // `expires` (ms number) back into a Date and reconstructs onlineAccessInfo
    // from the associated user id.
    const entries = Object.entries(row).filter(
      ([key]) => !["installedAt", "uninstalledAt"].includes(key)
    );
    return Session.fromPropertyArray(entries);
  }
}
