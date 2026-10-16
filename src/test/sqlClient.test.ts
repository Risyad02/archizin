import { describe, it, expect, beforeEach } from "vitest";
import { createDbClient, normalizeParam, toNumberedPlaceholders, type DbClient } from "./sqlClient";
import { createSqlJsEngine } from "./sqlJsEngine";

describe("toNumberedPlaceholders", () => {
  it("mengubah $N menjadi ?N dan melaporkan nomor terbesar", () => {
    expect(toNumberedPlaceholders("SELECT * FROM t WHERE a = $1 AND b = $2")).toEqual({
      sql: "SELECT * FROM t WHERE a = ?1 AND b = ?2",
      maxIndex: 2,
    });
  });

  it("placeholder yang dipakai dua kali dan nomor dua digit tetap benar", () => {
    const result = toNumberedPlaceholders("UPDATE t SET a = $12, b = $12 WHERE id = $13");
    expect(result.sql).toBe("UPDATE t SET a = ?12, b = ?12 WHERE id = ?13");
    expect(result.maxIndex).toBe(13);
  });

  it("tidak menyentuh $N di dalam string literal, termasuk yang memuat kutip ganda ''", () => {
    const result = toNumberedPlaceholders("SELECT '$1 it''s $2', $1");
    expect(result.sql).toBe("SELECT '$1 it''s $2', ?1");
    expect(result.maxIndex).toBe(1);
  });

  it("SQL tanpa placeholder tidak berubah", () => {
    expect(toNumberedPlaceholders("SELECT 1")).toEqual({ sql: "SELECT 1", maxIndex: 0 });
  });

  it("menolak $0", () => {
    expect(() => toNumberedPlaceholders("SELECT $0")).toThrow();
  });
});

describe("normalizeParam", () => {
  it("null/undefined jadi null, boolean jadi 0/1, angka dan teks apa adanya", () => {
    expect(normalizeParam(null)).toBeNull();
    expect(normalizeParam(undefined)).toBeNull();
    expect(normalizeParam(true)).toBe(1);
    expect(normalizeParam(false)).toBe(0);
    expect(normalizeParam(3.5)).toBe(3.5);
    expect(normalizeParam("abc")).toBe("abc");
  });

  it("menolak NaN, Infinity, Date, dan objek", () => {
    expect(() => normalizeParam(NaN)).toThrow(TypeError);
    expect(() => normalizeParam(Infinity)).toThrow(TypeError);
    expect(() => normalizeParam(new Date())).toThrow(TypeError);
    expect(() => normalizeParam({})).toThrow(TypeError);
  });
});

describe("createDbClient dengan sql.js", () => {
  let db: DbClient;

  beforeEach(async () => {
    db = createDbClient(await createSqlJsEngine());
    await db.execute("CREATE TABLE t (id INTEGER PRIMARY KEY, a TEXT, b INTEGER)");
  });

  it("insert mengembalikan lastInsertId dan rowsAffected", async () => {
    const first = await db.execute("INSERT INTO t (a, b) VALUES ($1, $2)", ["x", 1]);
    const second = await db.execute("INSERT INTO t (a, b) VALUES ($1, $2)", ["y", 2]);
    expect(first).toEqual({ rowsAffected: 1, lastInsertId: 1 });
    expect(second).toEqual({ rowsAffected: 1, lastInsertId: 2 });
  });

  it("select mengembalikan baris sebagai objek bernama kolom", async () => {
    await db.execute("INSERT INTO t (a, b) VALUES ($1, $2)", ["x", 1]);
    const rows = await db.select<{ id: number; a: string; b: number }[]>(
      "SELECT id, a, b FROM t WHERE a = $1",
      ["x"]
    );
    expect(rows).toEqual([{ id: 1, a: "x", b: 1 }]);
  });

  it("$N berarti argumen ke-N walau urutan di SQL terbalik", async () => {
    await db.execute("INSERT INTO t (a, b) VALUES ($2, $1)", [7, "teks"]);
    const rows = await db.select<{ a: string; b: number }[]>("SELECT a, b FROM t");
    expect(rows).toEqual([{ a: "teks", b: 7 }]);
  });

  it("update menghitung baris yang berubah; update tanpa hasil mengembalikan 0", async () => {
    await db.execute("INSERT INTO t (a, b) VALUES ($1, $2)", ["x", 1]);
    expect((await db.execute("UPDATE t SET b = $1 WHERE a = $2", [5, "x"])).rowsAffected).toBe(1);
    expect((await db.execute("UPDATE t SET b = $1 WHERE a = $2", [5, "tidak ada"])).rowsAffected).toBe(0);
  });

  it("jumlah argumen yang tidak cocok dengan placeholder ditolak (kurang maupun lebih)", async () => {
    await expect(db.execute("INSERT INTO t (a, b) VALUES ($1, $2)", ["x"])).rejects.toThrow(/tidak cocok/);
    await expect(db.execute("INSERT INTO t (a, b) VALUES ($1, $2)", ["x", 1, 2])).rejects.toThrow(/tidak cocok/);
  });

  it("kesalahan SQL (tabel tidak ada, constraint) dilempar sebagai error", async () => {
    await expect(db.select("SELECT * FROM tidak_ada")).rejects.toThrow();
    await db.execute("INSERT INTO t (id, a) VALUES ($1, $2)", [1, "x"]);
    await expect(db.execute("INSERT INTO t (id, a) VALUES ($1, $2)", [1, "dobel"])).rejects.toThrow();
  });

  it("menolak perintah transaksi (BEGIN/COMMIT/ROLLBACK/SAVEPOINT/RELEASE/END), karena tidak andal di plugin Tauri", async () => {
    for (const sql of [
      "BEGIN",
      "  begin transaction",
      "BEGIN IMMEDIATE",
      "COMMIT",
      "END TRANSACTION",
      "ROLLBACK",
      "SAVEPOINT sp1",
      "RELEASE sp1",
    ]) {
      await expect(db.execute(sql)).rejects.toThrow(/transaksi/);
      await expect(db.select(sql)).rejects.toThrow(/transaksi/);
    }
  });

  it("kata BEGIN/COMMIT di dalam pernyataan biasa tidak dianggap perintah transaksi", async () => {
    await db.execute("INSERT INTO t (a, b) VALUES ($1, $2)", ["begin", 1]);
    const rows = await db.select<{ a: string }[]>("SELECT a FROM t WHERE a = 'begin' OR a = 'commit'");
    expect(rows).toEqual([{ a: "begin" }]);
  });

  it("NULL dan boolean tersimpan sesuai kontrak plugin", async () => {
    await db.execute("INSERT INTO t (a, b) VALUES ($1, $2)", [null, true]);
    const rows = await db.select<{ a: string | null; b: number }[]>("SELECT a, b FROM t");
    expect(rows).toEqual([{ a: null, b: 1 }]);
  });
});