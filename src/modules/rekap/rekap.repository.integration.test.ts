import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../database/db", () => ({ getDb: vi.fn() }));

import { getDb } from "../../database/db";
import { createTestDb } from "../../test/testDb";
import { seedPermitType, seedPermitRecord, statusIdByCode } from "../../test/seed";
import type { DbClient } from "../../test/sqlClient";
import { listRekapRows } from "./repository";
import { getRekap } from "./service";
import { rekapCellFilters } from "./cellLinks";
import { periodsForYear, type DateBasis, type PeriodKind } from "./periods";
import type { RekapGrouping } from "./crossTab";
import { EMPTY_LIST_FILTERS, type ListFilters } from "../permit-records/listFilters";
import { searchPermitRecords } from "../permit-records/repository";
import type { PermitRecordQuery } from "../permit-records/searchQuery";

// Test integrasi: query rekap terhadap SQLite sungguhan, dan pemeriksaan otomatis bahwa angka
// tiap sel rekap = jumlah izin di daftar yang dibuka lewat tautannya (sebelumnya hanya diverifikasi
// manual pada 506 sel).

let db: DbClient;
let typeA: number; // "Izin Usaha"
let typeB: number; // "Izin Bangunan"
let aktif: number;
let dicabut: number;

beforeEach(async () => {
  db = await createTestDb();
  vi.mocked(getDb).mockResolvedValue(db as never);
  typeA = await seedPermitType(db, "UJI_A", "Izin Usaha");
  typeB = await seedPermitType(db, "UJI_B", "Izin Bangunan");
  aktif = await statusIdByCode(db, "aktif");
  dicabut = await statusIdByCode(db, "dicabut");
});

/** Data kecil dengan jawaban yang bisa dihitung tangan (tahun rekap 2026). */
async function seedSmall(): Promise<void> {
  await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tanggalTerbit: "2026-01-01" }); // batas awal
  await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tanggalTerbit: "2026-12-31" }); // batas akhir
  await seedPermitRecord(db, { permitTypeId: typeA, statusId: dicabut, tanggalTerbit: "2026-06-15" });
  await seedPermitRecord(db, { permitTypeId: typeB, statusId: aktif, tanggalTerbit: "2025-12-31" }); // di luar tahun
  await seedPermitRecord(db, { permitTypeId: typeB, statusId: aktif, tanggalTerbit: "2027-01-01" }); // di luar tahun
  await seedPermitRecord(db, { permitTypeId: typeB, statusId: null, tanggalTerbit: "2026-03-03" });
  await seedPermitRecord(db, { permitTypeId: typeB, statusId: aktif, tanggalTerbit: "" }); // tanpa tanggal
  await seedPermitRecord(db, { permitTypeId: typeB, statusId: aktif, tanggalTerbit: null }); // tanpa tanggal
  await seedPermitRecord(db, { permitTypeId: typeA, statusId: aktif, tanggalTerbit: "2026-05-05", deleted: true });
}

describe("listRekapRows", () => {
  it("pengelompokan jenis izin: urut nama jenis lalu tanggal; '' dan NULL digabung jadi satu baris tanpa tanggal", async () => {
    await seedSmall();
    const rows = await listRekapRows({ year: 2026, basis: "terbit", grouping: "permitType" });
    expect(rows.map((r) => [r.group_label, r.tanggal, r.total])).toEqual([
      ["Izin Bangunan", null, 2],
      ["Izin Bangunan", "2026-03-03", 1],
      ["Izin Usaha", "2026-01-01", 1],
      ["Izin Usaha", "2026-06-15", 1],
      ["Izin Usaha", "2026-12-31", 1],
    ]);
    expect(rows[0]?.group_id).toBe(typeB);
  });

  it("batas tahun inklusif (1 Jan dan 31 Des ikut); tahun lain dan izin terhapus tidak ikut", async () => {
    await seedSmall();
    const rows = await listRekapRows({ year: 2026, basis: "terbit", grouping: "total" });
    expect(rows.map((r) => [r.tanggal, r.total])).toEqual([
      [null, 2],
      ["2026-01-01", 1],
      ["2026-03-03", 1],
      ["2026-06-15", 1],
      ["2026-12-31", 1],
    ]);
  });

  it("pengelompokan status: izin tanpa status jadi satu baris 'Tanpa status' di akhir; status Dicabut tetap dihitung", async () => {
    await seedSmall();
    const rows = await listRekapRows({ year: 2026, basis: "terbit", grouping: "status" });
    expect(rows.map((r) => [r.group_label, r.tanggal, r.total])).toEqual([
      ["Aktif", null, 2],
      ["Aktif", "2026-01-01", 1],
      ["Aktif", "2026-12-31", 1],
      ["Dicabut", "2026-06-15", 1],
      ["Tanpa status", "2026-03-03", 1],
    ]);
    expect(rows[4]?.group_id).toBeNull();
  });

  it("dasar tanggal berakhir memakai kolom tanggal_berakhir, bukan tanggal_terbit", async () => {
    await seedSmall();
    await db.execute("UPDATE permit_records SET tanggal_berakhir = '2026-02-02' WHERE tanggal_terbit = '2026-01-01'");
    const rows = await listRekapRows({ year: 2026, basis: "berakhir", grouping: "total" });
    expect(rows.map((r) => [r.tanggal, r.total])).toEqual([
      [null, 7], // semua izin tidak terhapus lain tidak punya tanggal berakhir
      ["2026-02-02", 1],
    ]);
  });

  it("tahun yang tidak valid ditolak sebelum menyentuh database", async () => {
    await expect(listRekapRows({ year: 1899, basis: "terbit", grouping: "total" })).rejects.toThrow();
  });
});

describe("getRekap (service dengan repository asli)", () => {
  it("menyusun tabel triwulan: sel, total kolom, tanpa tanggal, dan jumlah besar", async () => {
    await seedSmall();
    const table = await getRekap({ year: 2026, basis: "terbit", grouping: "total", kind: "quarter" });
    expect(table.columnTotals).toEqual([2, 1, 0, 1]);
    expect(table.noDateTotal).toBe(2);
    expect(table.grandTotal).toBe(4);
    expect(table.rows.length).toBe(1);
  });

  it("tahun tidak valid ditolak oleh service", async () => {
    await expect(getRekap({ year: 3500, basis: "terbit", grouping: "total", kind: "year" })).rejects.toThrow();
  });
});

// ---------- Konsistensi rekap dan daftar ----------

/**
 * Salinan pemetaan ListFilters -> PermitRecordQuery dari PermitRecordsPage (baris `const query`).
 * Bila halaman itu berubah, ubah juga di sini; idealnya diekstrak jadi fungsi murni bersama.
 */
function toQuery(partial: Partial<ListFilters>): PermitRecordQuery {
  const f = { ...EMPTY_LIST_FILTERS, ...partial };
  return {
    permitTypeId: f.permitTypeId === "all" ? undefined : f.permitTypeId,
    statusId: typeof f.statusId === "number" ? f.statusId : undefined,
    tanpaStatus: f.statusId === "none" ? true : undefined,
    tanpaTanggal: f.noDate || undefined,
    tahun: f.tahun ? Number(f.tahun) : undefined,
    tanggalBerakhirFrom: f.berakhirFrom || undefined,
    tanggalBerakhirTo: f.berakhirTo || undefined,
    tanggalTerbitFrom: f.terbitFrom || undefined,
    tanggalTerbitTo: f.terbitTo || undefined,
  };
}

async function listCount(partial: Partial<ListFilters>): Promise<number> {
  const page = await searchPermitRecords({ ...toQuery(partial), pageSize: 100 });
  return page.total;
}

/** Pembangkit acak deterministik supaya data uji sama di setiap jalan. */
function makeRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function pickDate(rnd: () => number): string | null {
  const r = rnd();
  if (r < 0.1) return null;
  if (r < 0.2) return "";
  const year = 2025 + Math.floor(rnd() * 3);
  const month = 1 + Math.floor(rnd() * 12);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const day = [1, 15, lastDay][Math.floor(rnd() * 3)] ?? 1;
  return `${year}-${pad(month)}-${pad(day)}`;
}

async function seedRandomDataset(): Promise<void> {
  const typeC = await seedPermitType(db, "UJI_C", "Izin Nonaktif");
  await db.execute("UPDATE permit_types SET is_active = 0 WHERE id = $1", [typeC]);
  const draft = await statusIdByCode(db, "draft");
  const types = [typeA, typeB, typeC];
  const statuses: (number | null)[] = [aktif, dicabut, draft, null];
  const rnd = makeRandom(20261014);
  for (let i = 0; i < 80; i++) {
    await seedPermitRecord(db, {
      permitTypeId: types[Math.floor(rnd() * types.length)] ?? typeA,
      statusId: statuses[Math.floor(rnd() * statuses.length)] ?? null,
      tanggalTerbit: pickDate(rnd),
      tanggalBerakhir: pickDate(rnd),
      deleted: rnd() < 0.1,
    });
  }
}

const BASES: DateBasis[] = ["terbit", "berakhir"];
const KINDS: PeriodKind[] = ["month", "quarter", "semester", "year"];
const YEARS = [2025, 2026];

describe("konsistensi rekap dan daftar izin", () => {
  for (const grouping of ["permitType", "status", "total"] as RekapGrouping[]) {
    it(`pengelompokan ${grouping}: setiap sel, total baris/kolom, dan kolom Tanpa tanggal sama dengan jumlah di daftar`, async () => {
      await seedRandomDataset();
      const mismatches: string[] = [];
      let checked = 0;

      const check = async (label: string, shown: number, filters: Partial<ListFilters>): Promise<void> => {
        const actual = await listCount(filters);
        checked += 1;
        if (actual !== shown) mismatches.push(`${label}: rekap ${shown}, daftar ${actual}`);
      };

      for (const basis of BASES) {
        for (const kind of KINDS) {
          for (const year of YEARS) {
            const table = await getRekap({ year, basis, grouping, kind });
            const context = { grouping, basis, year };
            const tag = `${grouping}/${basis}/${kind}/${year}`;

            for (const row of table.rows) {
              const group = { id: row.groupId };
              for (const [i, period] of table.periods.entries()) {
                await check(
                  `${tag} ${row.label} ${period.key}`,
                  row.cells[i] ?? -1,
                  rekapCellFilters(context, { group, column: { type: "period", period } })
                );
              }
              await check(`${tag} ${row.label} Total`, row.total, rekapCellFilters(context, { group, column: { type: "year" } }));
              await check(`${tag} ${row.label} Tanpa tanggal`, row.noDate, rekapCellFilters(context, { group, column: { type: "noDate" } }));
            }

            for (const [i, period] of table.periods.entries()) {
              await check(
                `${tag} Jumlah ${period.key}`,
                table.columnTotals[i] ?? -1,
                rekapCellFilters(context, { group: "all", column: { type: "period", period } })
              );
            }
            await check(`${tag} Jumlah Total`, table.grandTotal, rekapCellFilters(context, { group: "all", column: { type: "year" } }));
            await check(`${tag} Jumlah Tanpa tanggal`, table.noDateTotal, rekapCellFilters(context, { group: "all", column: { type: "noDate" } }));
          }
        }
      }

      expect(checked).toBeGreaterThan(150); // pagar: bukan lulus karena tidak memeriksa apa pun
      expect(mismatches).toEqual([]);
    });
  }

  it("jumlah besar tabel dan kolom Tanpa tanggal cocok dengan hitungan SQL mentah, tanpa izin yang hilang atau ganda", async () => {
    await seedRandomDataset();
    const table = await getRekap({ year: 2026, basis: "terbit", grouping: "permitType", kind: "month" });

    const bertanggal = await db.select<{ n: number }[]>(
      `SELECT COUNT(*) AS n FROM permit_records
       WHERE deleted_at IS NULL AND tanggal_terbit >= '2026-01-01' AND tanggal_terbit <= '2026-12-31'`
    );
    const tanpaTanggal = await db.select<{ n: number }[]>(
      `SELECT COUNT(*) AS n FROM permit_records
       WHERE deleted_at IS NULL AND (tanggal_terbit IS NULL OR tanggal_terbit = '')`
    );
    expect(table.grandTotal).toBe(bertanggal[0]?.n);
    expect(table.noDateTotal).toBe(tanpaTanggal[0]?.n);
    expect(table.columnTotals.reduce((a, b) => a + b, 0)).toBe(table.grandTotal);
    expect(table.rows.reduce((a, r) => a + r.total, 0)).toBe(table.grandTotal);
    expect(periodsForYear(2026, "month").length).toBe(12);
  });
});