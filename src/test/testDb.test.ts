import { describe, it, expect } from "vitest";
import { createTestDb } from "./testDb";

// Smoke test: seluruh migration asli (0001 sampai terbaru) berjalan di SQLite sungguhan dan
// menghasilkan skema yang diharapkan. Ini sekaligus menjadi test integrasi pertama untuk
// migrate.ts (sebelumnya hanya diuji dengan database tiruan).
describe("createTestDb", () => {
  it("menerapkan semua migration dan menyalakan foreign key", async () => {
    const db = await createTestDb();
    const version = await db.select<{ user_version: number }[]>("PRAGMA user_version");
    expect(version[0]?.user_version).toBeGreaterThanOrEqual(6);
    const fk = await db.select<{ foreign_keys: number }[]>("PRAGMA foreign_keys");
    expect(fk[0]?.foreign_keys).toBe(1);
  });

  it("seed bawaan ada dan indeks document_links terbentuk (regresi 0005/0006)", async () => {
    const db = await createTestDb();
    const roles = await db.select<{ n: number }[]>("SELECT COUNT(*) AS n FROM roles");
    expect(roles[0]?.n).toBe(3);
    const statuses = await db.select<{ n: number }[]>("SELECT COUNT(*) AS n FROM permit_status");
    expect(statuses[0]?.n).toBeGreaterThan(0);
    const index = await db.select<{ name: string }[]>(
      "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = $1",
      ["document_links"]
    );
    expect(index.map((r) => r.name)).toContain("idx_document_links_permit_record");
  });

  it("setiap pemanggilan menghasilkan database terpisah", async () => {
    const a = await createTestDb();
    const b = await createTestDb();
    await a.execute("CREATE TABLE hanya_di_a (x INTEGER)");
    await expect(b.select("SELECT * FROM hanya_di_a")).rejects.toThrow();
  });
});