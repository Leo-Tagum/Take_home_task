// @ts-check
import { Session } from "@shopify/shopify-api";
import { eq, inArray } from "drizzle-orm";
import { sessions } from "./schema.js";

/**
 * Shopify `SessionStorage` implementation backed by Drizzle + MySQL
 * (replaces the template's `SQLiteSessionStorage`). This is the OAuth
 * persistence piece — every offline/online session Shopify hands us lives
 * in the `sessions` table.
 *
 * @implements {import("@shopify/shopify-app-session-storage").SessionStorage}
 */
export class DrizzleSessionStorage {
  /** @param {import("./index.js").db} db */
  constructor(db) {
    this.db = db;
  }

  /** @param {Session} session */
  async storeSession(session) {
    const row = sessionToRow(session);
    await this.db
      .insert(sessions)
      .values(row)
      .onDuplicateKeyUpdate({ set: row });
    return true;
  }

  /** @param {string} id */
  async loadSession(id) {
    const [row] = await this.db.select().from(sessions).where(eq(sessions.id, id)).limit(1);
    return row ? rowToSession(row) : undefined;
  }

  /** @param {string} id */
  async deleteSession(id) {
    await this.db.delete(sessions).where(eq(sessions.id, id));
    return true;
  }

  /** @param {string[]} ids */
  async deleteSessions(ids) {
    if (ids.length === 0) return true;
    await this.db.delete(sessions).where(inArray(sessions.id, ids));
    return true;
  }

  /** @param {string} shop */
  async findSessionsByShop(shop) {
    const rows = await this.db.select().from(sessions).where(eq(sessions.shop, shop));
    return rows.map(rowToSession);
  }
}

function sessionToRow(session) {
  return {
    id: session.id,
    shop: session.shop,
    state: session.state ?? null,
    isOnline: Boolean(session.isOnline),
    expires: session.expires ? new Date(session.expires) : null,
    accessToken: session.accessToken ?? null,
    scope: session.scope ?? null,
  };
}

function rowToSession(row) {
  return new Session({
    id: row.id,
    shop: row.shop,
    state: row.state ?? undefined,
    isOnline: Boolean(row.isOnline),
    expires: row.expires ? new Date(row.expires) : undefined,
    accessToken: row.accessToken ?? undefined,
    scope: row.scope ?? undefined,
  });
}
