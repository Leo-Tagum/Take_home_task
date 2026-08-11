// @ts-check
/**
 * Applies pending Drizzle migrations (db/migrations/*.sql) to DATABASE_URL.
 *
 * Run after `npm run db:generate` whenever db/schema.js changes, and once
 * against a fresh database as part of setup. Idempotent — already-applied
 * migrations are skipped via Drizzle's internal `__drizzle_migrations` table.
 */
import "dotenv/config";
import mysql from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set (see app/web/.env)");
}

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection, { mode: "default" });

console.log("Applying migrations from db/migrations ...");
await migrate(db, { migrationsFolder: "./db/migrations" });
console.log("Done.");

await connection.end();
