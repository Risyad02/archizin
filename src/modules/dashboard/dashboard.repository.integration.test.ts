import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../database/db", () => ({ getDb: vi.fn() }));

import { getDb } from "../../database/db";
import { createTestDb } from "../../test/testDb";
import {
  seedUser,
  seedPermitType,
  seedPermitRecord,
  seedDocument,
  seedAuditLog,
  statusIdByCode,
} from "../../test/seed";
import type { DbClient } from "../../test/sqlClient";
import {
  getTotals,
  countByStatus,
  countByPermitType,
  listExpiryDateCounts,
  listMonthlyCounts,
  listExpiringRecords,
  getArchiveHealthCounts,
  listRecentActivity,
} from "./repository";

// Test integrasi: query dashboard dijalankan terhadap SQLite sungguhan (skema dan seed dari
// migration asli). Menutup utang #20 untuk modul dashboard.

let db: DbClient;
let typeA: number;
let typeB: number;
let aktif: number;
let dicabut: number;
let draft: number;

beforeEach(async () => {
  db = await createTestDb();
  vi.mocked(getDb).mockResolvedValue(db as never);
  typeA = await seedPermitType(db, "UJI_A", "Izin Usaha");
  typeB = await seedPermitType(db, "UJI_B", "Izin Bangunan");
  aktif = await statusIdByCode(db, "aktif");
  dicabut = await statusIdByCode(db, "dicabut");
  draft = await statusIdByCode(db, "draft");
});

describe("getTotals", () => {
  it("menghitung semua izin yang tidak terhapus dan yang tahun/bulan terbitnya kosong", async () => {
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tahun: 2026, bulan: 1 });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tahun: 2026, bulan: null });
    await seedPermitRecord(db, { permitTypeId: typeB, statusId: aktif, tahun: null, bulan: null });
    await seedPermitRecord(db, { permitTypeId: typeB, statusId: aktif, tahun: 2026, bulan: 2, deleted: true });
    expect(await getTotals()).toEqual({ total: 3, without_issue_date: 2 });
  });

  it("database kosong: total 0 dan tidak error", async () => {
    expect(await getTotals()).toEqual({ total: 0, without_issue_date: 0 });
  });
});

describe("countByStatus", () => {
  it("memuat semua status (juga yang 0) berurutan sort_order; izin terhapus dan tanpa status tidak dihitung", async () => {
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: dicabut });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, deleted: true });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: null });

    const rows = await countByStatus();
    expect(rows.map((r) => r.code)).toEqual([
      "draft",
      "dalam_proses",
      "aktif",
      "akan_berakhir",
      "kedaluwarsa",
      "dicabut",
      "tidak_aktif",
      "lainnya",
    ]);
    const byCode = Object.fromEntries(rows.map((r) => [r.code, r.total]));
    expect(byCode["aktif"]).toBe(2);
    expect(byCode["dicabut"]).toBe(1);
    expect(byCode["draft"]).toBe(0);
    expect(rows.reduce((sum, r) => sum + r.total, 0)).toBe(3);
  });
});

describe("countByPermitType", () => {
  it("jenis aktif selalu muncul (juga yang 0); jenis nonaktif hanya bila masih punya data; terbanyak dulu", async () => {
    const nonaktifKosong = await seedPermitType(db, "UJI_C", "Jenis Nonaktif Kosong");
    const nonaktifIsi = await seedPermitType(db, "UJI_D", "Jenis Nonaktif Berisi");
    await db.execute("UPDATE permit_types SET is_active = 0 WHERE id IN ($1, $2)", [nonaktifKosong, nonaktifIsi]);

    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, deleted: true });
    await seedPermitRecord(db, { permitTypeId: nonaktifIsi, statusId: aktif });

    const rows = await countByPermitType();
    expect(rows.map((r) => [r.name, r.total])).toEqual([
      ["Izin Usaha", 2],
      ["Jenis Nonaktif Berisi", 1],
      ["Izin Bangunan", 0],
    ]);
  });
});

describe("listExpiryDateCounts", () => {
  it("mengelompokkan per tanggal berakhir dan mengecualikan status yang diminta", async () => {
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tanggalBerakhir: "2026-12-01" });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tanggalBerakhir: "2026-12-01" });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: dicabut, tanggalBerakhir: "2026-12-01" });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: draft, tanggalBerakhir: "2027-01-15" });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tanggalBerakhir: "2027-01-15", deleted: true });

    const rows = await listExpiryDateCounts(["dicabut", "tidak_aktif"]);
    const sorted = [...rows].sort((a, b) => String(a.tanggal_berakhir).localeCompare(String(b.tanggal_berakhir)));
    expect(sorted).toEqual([
      { tanggal_berakhir: "2026-12-01", total: 2 },
      { tanggal_berakhir: "2027-01-15", total: 1 },
    ]);
  });

  it("izin tanpa status tetap dihitung (NOT IN terhadap NULL tidak boleh membuangnya) dan tanggal kosong jadi satu kelompok", async () => {
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: null, tanggalBerakhir: "2026-12-01" });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tanggalBerakhir: null });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: dicabut, tanggalBerakhir: null });

    const rows = await listExpiryDateCounts(["dicabut"]);
    const byDate = Object.fromEntries(rows.map((r) => [String(r.tanggal_berakhir), r.total]));
    expect(byDate["2026-12-01"]).toBe(1);
    expect(byDate["null"]).toBe(1);
  });

  it("tanpa daftar pengecualian: semua status dihitung", async () => {
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: dicabut, tanggalBerakhir: "2026-12-01" });
    const rows = await listExpiryDateCounts([]);
    expect(rows).toEqual([{ tanggal_berakhir: "2026-12-01", total: 1 }]);
  });
});

describe("listMonthlyCounts", () => {
  it("mengelompokkan per (tahun, bulan) berurutan; tanpa tahun/bulan dan yang terhapus tidak ikut", async () => {
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tahun: 2026, bulan: 3 });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tahun: 2026, bulan: 3 });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tahun: 2025, bulan: 12 });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tahun: 2026, bulan: null });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tahun: 2026, bulan: 3, deleted: true });

    expect(await listMonthlyCounts()).toEqual([
      { tahun: 2025, bulan: 12, total: 1 },
      { tahun: 2026, bulan: 3, total: 2 },
    ]);
  });
});

describe("listExpiringRecords", () => {
  const today = "2026-10-14";

  it("overdue: berakhir sebelum hari ini, terbaru lewat dulu, batas jumlah, status dikecualikan tidak ikut", async () => {
    const a = await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tanggalBerakhir: "2026-10-13" });
    const b = await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tanggalBerakhir: "2026-09-01" });
    const c = await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tanggalBerakhir: "2026-10-13" });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: dicabut, tanggalBerakhir: "2026-10-12" });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tanggalBerakhir: "2026-10-14" }); // hari ini: bukan overdue
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tanggalBerakhir: "" });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tanggalBerakhir: null });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tanggalBerakhir: "2026-10-01", deleted: true });

    const all = await listExpiringRecords({ kind: "overdue", today, excludedStatusCodes: ["dicabut"], limit: 10 });
    expect(all.map((r) => r.id)).toEqual([a, c, b]); // 10-13 (id kecil dulu), 10-13, 09-01
    const limited = await listExpiringRecords({ kind: "overdue", today, excludedStatusCodes: ["dicabut"], limit: 2 });
    expect(limited.map((r) => r.id)).toEqual([a, c]);
  });

  it("upcoming: batas bawah dan atas inklusif, terdekat dulu; mengembalikan data JOIN", async () => {
    const hariIni = await seedPermitRecord(db, { permitTypeId: typeB, statusId: aktif, tanggalBerakhir: "2026-10-14" });
    const batas = await seedPermitRecord(db, { permitTypeId: typeA, statusId: draft, tanggalBerakhir: "2026-12-01" });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tanggalBerakhir: "2026-12-02" }); // lewat batas
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tanggalBerakhir: "2026-10-13" }); // sudah lewat
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: null, tanggalBerakhir: "2026-11-01" });

    const rows = await listExpiringRecords({
      kind: "upcoming",
      today,
      upTo: "2026-12-01",
      excludedStatusCodes: ["dicabut"],
      limit: 10,
    });
    expect(rows.length).toBe(3);
    expect(rows[0]?.id).toBe(hariIni);
    expect(rows[0]?.permit_type_name).toBe("Izin Bangunan");
    expect(rows[0]?.status_code).toBe("aktif");
    expect(rows[1]?.status_code).toBeNull(); // izin tanpa status tetap muncul
    expect(rows[2]?.id).toBe(batas);
  });
});

describe("getArchiveHealthCounts", () => {
  it("menghitung izin tanpa dokumen/folder dan status dokumen; izin terhapus dan dokumennya tidak ikut", async () => {
    const r1 = await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, lokasiFolder: "D:\\Arsip\\r1" });
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, lokasiFolder: null }); // tanpa folder, tanpa dokumen
    const r3 = await seedPermitRecord(db, { permitTypeId: typeB, statusId: dicabut, lokasiFolder: "" });
    const terhapus = await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, deleted: true });

    await seedDocument(db, r1, "valid");
    await seedDocument(db, r1, "not_found");
    await seedDocument(db, r3, "unchecked");
    await seedDocument(db, r3, "not_found");
    await seedDocument(db, terhapus, "not_found");

    expect(await getArchiveHealthCounts()).toEqual({
      totalRecords: 3,
      withoutDocuments: 1, // hanya r2
      withoutFolder: 2, // r2 (NULL) dan r3 ('')
      totalDocuments: 4,
      documentsNotFound: 2,
      recordsWithMissingDocuments: 2, // r1 dan r3
      documentsUnchecked: 1,
    });
  });

  it("izin berstatus Dicabut tetap dihitung (Kesehatan Arsip tidak memakai pengecualian masa berlaku)", async () => {
    await seedPermitRecord(db, { permitTypeId: typeA, statusId: dicabut });
    const counts = await getArchiveHealthCounts();
    expect(counts.totalRecords).toBe(1);
    expect(counts.withoutDocuments).toBe(1);
  });

  it("database kosong: semua nol", async () => {
    expect(await getArchiveHealthCounts()).toEqual({
      totalRecords: 0,
      withoutDocuments: 0,
      withoutFolder: 0,
      totalDocuments: 0,
      documentsNotFound: 0,
      recordsWithMissingDocuments: 0,
      documentsUnchecked: 0,
    });
  });
});

describe("listRecentActivity", () => {
  it("terbaru dulu (id menentukan bila waktunya sama), dibatasi limit, nama pelaku dari full_name lalu username", async () => {
    const budi = await seedUser(db, "budi", "OPERATOR");
    const tanpaNama = await seedUser(db, "tanpanama", "ADMIN");
    await db.execute("UPDATE users SET full_name = NULL WHERE id = $1", [tanpaNama]);

    const a1 = await seedAuditLog(db, { userId: budi, action: "CREATE", entity: "permit_records", recordId: 1, timestamp: "2026-10-14 01:00:00" });
    const a2 = await seedAuditLog(db, { userId: tanpaNama, action: "UPDATE", entity: "permit_records", recordId: 2, timestamp: "2026-10-14 03:00:00" });
    const a3 = await seedAuditLog(db, { userId: null, action: "LOGIN", entity: "auth", timestamp: "2026-10-14 03:00:00" });
    await seedAuditLog(db, { userId: budi, action: "DELETE", entity: "permit_records", recordId: 3, timestamp: "2026-10-13 23:59:59" });

    const rows = await listRecentActivity(3);
    expect(rows.map((r) => r.id)).toEqual([a3, a2, a1]);
    expect(rows[0]?.actor_name).toBeNull(); // pelaku tidak ada (LEFT JOIN)
    expect(rows[1]?.actor_name).toBe("tanpanama");
    expect(rows[2]?.actor_name).toBe("Pengguna budi");
    expect(rows[2]?.record_id).toBe(1);
  });

  it("tanpa log: daftar kosong", async () => {
    expect(await listRecentActivity(8)).toEqual([]);
  });
});