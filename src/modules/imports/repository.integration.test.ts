import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../database/db", () => ({ getDb: vi.fn() }));

import { getDb } from "../../database/db";
import { createTestDb } from "../../test/testDb";
import { seedUser, seedPermitType, statusIdByCode } from "../../test/seed";
import type { DbClient } from "../../test/sqlClient";
import { createPermitRecordCore, getPermitRecordById } from "../permit-records/repository";
import {
  IMPORT_SOURCE_PREFIX,
  MAX_RAW_VALUE_LENGTH,
  countActiveRecordsOfImport,
  createImport,
  finalizeImport,
  getImportById,
  importSourceTag,
  insertImportErrors,
  listImportErrors,
  listImports,
  softDeleteRecordsOfImport,
  truncateRawValue,
} from "./repository";

// Test integrasi terhadap SQLite sungguhan (skema dari migration asli).

let db: DbClient;
let userId: number;
let typeId: number;
let aktifId: number;

async function createRecord(nomor: string, sumberData?: string | null): Promise<number> {
  return createPermitRecordCore({
    permitTypeId: typeId,
    nomorIzin: nomor,
    namaPemohon: "PT Contoh",
    namaUsaha: null,
    tanggalDokumen: null,
    tanggalTerbit: "2026-01-05",
    tanggalMulaiBerlaku: null,
    tanggalBerakhir: null,
    statusId: aktifId,
    tahun: 2026,
    bulan: 1,
    keterangan: null,
    createdBy: userId,
    sumberData,
  });
}

beforeEach(async () => {
  db = await createTestDb();
  vi.mocked(getDb).mockResolvedValue(db as never);
  userId = await seedUser(db, "operator1", "OPERATOR");
  typeId = await seedPermitType(db, "UJI_A", "Izin Contoh");
  aktifId = await statusIdByCode(db, "aktif");
});

describe("penanda batch", () => {
  it("importSourceTag memakai awalan tetap dan id batch", () => {
    expect(IMPORT_SOURCE_PREFIX).toBe("import:");
    expect(importSourceTag(12)).toBe("import:12");
  });

  it("truncateRawValue memotong nilai terlalu panjang dan membiarkan null/pendek", () => {
    expect(truncateRawValue(null)).toBeNull();
    expect(truncateRawValue("abc")).toBe("abc");
    expect(truncateRawValue("x".repeat(MAX_RAW_VALUE_LENGTH + 50))?.length).toBe(MAX_RAW_VALUE_LENGTH);
  });
});

describe("createPermitRecordCore dengan sumberData", () => {
  it("menyimpan penanda sumber_data; tanpa penanda nilainya NULL", async () => {
    const bertanda = await createRecord("A/1", "import:3");
    const biasa = await createRecord("A/2");
    expect((await getPermitRecordById(bertanda))?.sumber_data).toBe("import:3");
    expect((await getPermitRecordById(biasa))?.sumber_data).toBeNull();
  });
});

describe("createImport, finalizeImport, getImportById", () => {
  it("mencatat batch baru dengan hitungan awal 0 lalu memperbaruinya saat selesai", async () => {
    const id = await createImport({ filename: "izin.xlsx", totalRows: 10, importedBy: userId });
    const awal = await getImportById(id);
    expect([awal?.id, awal?.filename, awal?.total_rows, awal?.success_count, awal?.fail_count, awal?.imported_by]).toEqual(
      [id, "izin.xlsx", 10, 0, 0, userId]
    );
    expect(typeof awal?.imported_at).toBe("string");

    await finalizeImport(id, { successCount: 8, failCount: 2 });
    const akhir = await getImportById(id);
    expect([akhir?.success_count, akhir?.fail_count, akhir?.total_rows]).toEqual([8, 2, 10]);
  });

  it("getImportById mengembalikan null untuk id yang tidak ada", async () => {
    expect(await getImportById(999)).toBeNull();
  });

  it("menolak importedBy yang bukan pengguna (foreign key)", async () => {
    await expect(createImport({ filename: "x.csv", totalRows: 1, importedBy: 9999 })).rejects.toThrow();
  });
});

describe("listImports", () => {
  it("terbaru dulu dan batas dijepit ke 1..200", async () => {
    const a = await createImport({ filename: "a.csv", totalRows: 1, importedBy: userId });
    const b = await createImport({ filename: "b.csv", totalRows: 1, importedBy: userId });
    const c = await createImport({ filename: "c.csv", totalRows: 1, importedBy: userId });
    expect((await listImports(10)).map((r) => r.id)).toEqual([c, b, a]);
    expect((await listImports(2)).map((r) => r.id)).toEqual([c, b]);
    expect((await listImports(0)).map((r) => r.id)).toEqual([c]);
    expect((await listImports(-5)).length).toBe(1);
  });
});

describe("insertImportErrors dan listImportErrors", () => {
  it("menyimpan galat lalu membacanya berurutan menurut nomor baris", async () => {
    const id = await createImport({ filename: "x.csv", totalRows: 3, importedBy: userId });
    await insertImportErrors(id, [
      { rowNumber: 7, columnName: "tanggal_terbit", message: "Tanggal tidak valid", rawValue: "31/02/2026" },
      { rowNumber: 3, columnName: null, message: "Nomor izin kosong", rawValue: null },
    ]);
    const rows = await listImportErrors(id);
    expect(rows.map((r) => [r.row_number, r.column_name, r.error_message, r.raw_value])).toEqual([
      [3, null, "Nomor izin kosong", null],
      [7, "tanggal_terbit", "Tanggal tidak valid", "31/02/2026"],
    ]);
  });

  it("tanpa galat tidak menjalankan apa pun", async () => {
    const id = await createImport({ filename: "x.csv", totalRows: 1, importedBy: userId });
    await insertImportErrors(id, []);
    expect(await listImportErrors(id)).toEqual([]);
  });

  it("menyimpan banyak galat sekaligus (lebih dari satu chunk) tanpa kehilangan satu pun", async () => {
    const id = await createImport({ filename: "besar.csv", totalRows: 250, importedBy: userId });
    const errors = Array.from({ length: 250 }, (_, i) => ({
      rowNumber: i + 2,
      columnName: "kolom",
      message: `galat ${i}`,
      rawValue: `nilai ${i}`,
    }));
    await insertImportErrors(id, errors);
    const rows = await listImportErrors(id);
    expect(rows.length).toBe(250);
    expect(rows[0]?.row_number).toBe(2);
    expect(rows[249]?.error_message).toBe("galat 249");
  });

  it("memotong nilai mentah yang terlalu panjang", async () => {
    const id = await createImport({ filename: "x.csv", totalRows: 1, importedBy: userId });
    await insertImportErrors(id, [
      { rowNumber: 2, columnName: "k", message: "m", rawValue: "z".repeat(MAX_RAW_VALUE_LENGTH + 100) },
    ]);
    expect((await listImportErrors(id))[0]?.raw_value?.length).toBe(MAX_RAW_VALUE_LENGTH);
  });

  it("galat hanya muncul untuk batch-nya sendiri", async () => {
    const a = await createImport({ filename: "a.csv", totalRows: 1, importedBy: userId });
    const b = await createImport({ filename: "b.csv", totalRows: 1, importedBy: userId });
    await insertImportErrors(a, [{ rowNumber: 2, columnName: null, message: "milik a", rawValue: null }]);
    expect(await listImportErrors(b)).toEqual([]);
    expect((await listImportErrors(a)).length).toBe(1);
  });

  it("menolak galat untuk batch yang tidak ada (foreign key)", async () => {
    await expect(
      insertImportErrors(999, [{ rowNumber: 2, columnName: null, message: "m", rawValue: null }])
    ).rejects.toThrow();
  });
});

describe("pembatalan batch", () => {
  it("membatalkan hanya izin aktif milik batch itu; batch lain dan izin biasa tidak tersentuh", async () => {
    const a = await createImport({ filename: "a.csv", totalRows: 2, importedBy: userId });
    const b = await createImport({ filename: "b.csv", totalRows: 1, importedBy: userId });
    const a1 = await createRecord("A/1", importSourceTag(a));
    const a2 = await createRecord("A/2", importSourceTag(a));
    const b1 = await createRecord("B/1", importSourceTag(b));
    const manual = await createRecord("M/1");

    expect(await countActiveRecordsOfImport(a)).toBe(2);
    expect(await softDeleteRecordsOfImport(a, userId)).toBe(2);

    expect(await getPermitRecordById(a1)).toBeNull();
    expect(await getPermitRecordById(a2)).toBeNull();
    expect(await getPermitRecordById(b1)).not.toBeNull();
    expect(await getPermitRecordById(manual)).not.toBeNull();
    expect(await countActiveRecordsOfImport(a)).toBe(0);
    expect(await countActiveRecordsOfImport(b)).toBe(1);
  });

  it("id batch tidak tertukar dengan id yang berawalan sama (import:1 vs import:10)", async () => {
    const satu = await createRecord("S/1", "import:1");
    const sepuluh = await createRecord("S/10", "import:10");
    expect(await softDeleteRecordsOfImport(1, userId)).toBe(1);
    expect(await getPermitRecordById(satu)).toBeNull();
    expect(await getPermitRecordById(sepuluh)).not.toBeNull();
  });

  it("dijalankan dua kali: kedua kali hasilnya 0 dan waktu hapus pertama tidak berubah", async () => {
    const id = await createImport({ filename: "a.csv", totalRows: 1, importedBy: userId });
    const recordId = await createRecord("A/1", importSourceTag(id));
    expect(await softDeleteRecordsOfImport(id, userId)).toBe(1);
    const [pertama] = await db.select<{ deleted_at: string }[]>(
      "SELECT deleted_at FROM permit_records WHERE id = $1",
      [recordId]
    );
    expect(await softDeleteRecordsOfImport(id, userId)).toBe(0);
    const [kedua] = await db.select<{ deleted_at: string }[]>(
      "SELECT deleted_at FROM permit_records WHERE id = $1",
      [recordId]
    );
    expect(kedua?.deleted_at).toBe(pertama?.deleted_at);
  });

  it("izin yang sudah dihapus manual sebelum pembatalan tidak ikut dihitung", async () => {
    const id = await createImport({ filename: "a.csv", totalRows: 2, importedBy: userId });
    const x = await createRecord("A/1", importSourceTag(id));
    await createRecord("A/2", importSourceTag(id));
    await db.execute("UPDATE permit_records SET deleted_at = datetime('now') WHERE id = $1", [x]);
    expect(await countActiveRecordsOfImport(id)).toBe(1);
    expect(await softDeleteRecordsOfImport(id, userId)).toBe(1);
  });

  it("batch tanpa izin: hitungan dan pembatalan 0", async () => {
    const id = await createImport({ filename: "kosong.csv", totalRows: 0, importedBy: userId });
    expect(await countActiveRecordsOfImport(id)).toBe(0);
    expect(await softDeleteRecordsOfImport(id, userId)).toBe(0);
  });
});