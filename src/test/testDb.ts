import { vi } from "vitest";
import type Database from "@tauri-apps/plugin-sql";
import { runMigrations } from "../database/migrate";
import { createDbClient, type DbClient } from "./sqlClient";
import { createSqlJsEngine } from "./sqlJsEngine";

/**
 * Database SQLite dalam memori yang sudah lengkap dengan seluruh migration asli, siap dipakai
 * sebagai pengganti `getDb()` di test integrasi:
 *
 *   vi.mock("../../database/db", () => ({ getDb: vi.fn() }));
 *   ...
 *   vi.mocked(getDb).mockResolvedValue(await createTestDb() as never);
 *
 * Catatan: sql.js memakai SATU koneksi, sedangkan plugin Tauri memakai pool koneksi. Perilaku
 * transaksi (BEGIN/COMMIT lintas panggilan) karena itu TIDAK terwakili di sini dan harus
 * diuji di aplikasi sungguhan (utang #12).
 */
export async function createTestDb(): Promise<DbClient> {
  const client = createDbClient(await createSqlJsEngine());
  // Plugin sqlx menyalakan foreign key secara default; sql.js tidak.
  await client.execute("PRAGMA foreign_keys = ON");

  // runMigrations menulis satu baris log per migration; tidak perlu memenuhi keluaran test.
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  try {
    await runMigrations(client as unknown as Database);
  } finally {
    log.mockRestore();
  }
  return client;
}