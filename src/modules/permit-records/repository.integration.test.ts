import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../database/db", () => ({ getDb: vi.fn() }));

import { getDb } from "../../database/db";
import { createTestDb } from "../../test/testDb";
import { seedUser, seedPermitType, seedCustomField, statusIdByCode } from "../../test/seed";
import type { DbClient } from "../../test/sqlClient";
import {
  createPermitRecordCore,
  getPermitRecordById,
  listPermitRecords,
  updatePermitRecordCore,
  updatePermitRecordFolder,
  softDeletePermitRecord,
  replaceCustomFieldValues,
  getCustomFieldValues,
} from "./repository";

// Test integrasi: repository dijalankan terhadap SQLite sungguhan dengan skema dan seed dari
// migration asli (lihat src/test/testDb.ts). Tidak ada mock pada lapisan SQL.

let db: DbClient;
let userId: number;
let typeId: number;
let aktifId: number;

type CoreParams = Parameters<typeof createPermitRecordCore>[0];

function coreParams(overrides: Partial<CoreParams> = {}): CoreParams {
  return {
    permitTypeId: typeId,
    nomorIzin: "001/UJI/2026",
    namaPemohon: "PT Contoh",
    namaUsaha: null,
    tanggalDokumen: null,
    tanggalTerbit: "2026-01-05",
    tanggalMulaiBerlaku: null,
    tanggalBerakhir: "2027-01-05",
    statusId: aktifId,
    tahun: 2026,
    bulan: 1,
    keterangan: null,
    createdBy: userId,
    ...overrides,
  };
}

async function selectAll<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  return db.select<T[]>(sql, params);
}

beforeEach(async () => {
  db = await createTestDb();
  vi.mocked(getDb).mockResolvedValue(db as never);
  userId = await seedUser(db, "operator1", "OPERATOR");
  typeId = await seedPermitType(db, "UJI_A", "Izin Contoh");
  aktifId = await statusIdByCode(db, "aktif");
});

describe("createPermitRecordCore dan getPermitRecordById", () => {
  it("menyimpan semua kolom inti dan membacanya kembali lengkap dengan data jenis izin dan status", async () => {
    const id = await createPermitRecordCore(
      coreParams({
        nomorIzin: "123/IZIN/2026",
        namaPemohon: "PT Maju",
        namaUsaha: "Toko Maju",
        tanggalDokumen: "2026-01-02",
        tanggalTerbit: "2026-01-05",
        tanggalMulaiBerlaku: "2026-01-06",
        tanggalBerakhir: "2027-01-05",
        keterangan: "catatan uji",
      })
    );
    expect(await getPermitRecordById(id)).toEqual({
      id,
      permit_type_id: typeId,
      permit_type_name: "Izin Contoh",
      permit_type_code: "UJI_A",
      nomor_izin: "123/IZIN/2026",
      nama_pemohon: "PT Maju",
      nama_usaha: "Toko Maju",
      tanggal_dokumen: "2026-01-02",
      tanggal_terbit: "2026-01-05",
      tanggal_mulai_berlaku: "2026-01-06",
      tanggal_berakhir: "2027-01-05",
      status_id: aktifId,
      status_code: "aktif",
      status_label: "Aktif",
      status_color: "#22c55e",
      tahun: 2026,
      bulan: 1,
      keterangan: "catatan uji",
      sumber_data: null,
      lokasi_folder: null,
    });
  });

  it("mengisi created_by, updated_by, created_at dan updated_at; deleted_at tetap kosong", async () => {
    const id = await createPermitRecordCore(coreParams());
    const rows = await selectAll<{
      created_by: number;
      updated_by: number;
      created_at: string;
      updated_at: string;
      deleted_at: string | null;
    }>("SELECT created_by, updated_by, created_at, updated_at, deleted_at FROM permit_records WHERE id = $1", [id]);
    const row = rows[0];
    expect(row?.created_by).toBe(userId);
    expect(row?.updated_by).toBe(userId);
    expect(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(row?.created_at ?? "")).toBe(true);
    expect(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(row?.updated_at ?? "")).toBe(true);
    expect(row?.deleted_at).toBeNull();
  });

  it("menolak jenis izin, status, atau pembuat yang tidak ada (foreign key aktif)", async () => {
    await expect(createPermitRecordCore(coreParams({ permitTypeId: 99999 }))).rejects.toThrow();
    await expect(createPermitRecordCore(coreParams({ statusId: 99999 }))).rejects.toThrow();
    await expect(createPermitRecordCore(coreParams({ createdBy: 99999 }))).rejects.toThrow();
    expect(await listPermitRecords()).toEqual([]);
  });

  it("getPermitRecordById mengembalikan null untuk id yang tidak ada", async () => {
    expect(await getPermitRecordById(424242)).toBeNull();
  });
});

describe("listPermitRecords dan soft delete", () => {
  it("mengurutkan yang terbaru dulu berdasarkan created_at", async () => {
    const a = await createPermitRecordCore(coreParams({ nomorIzin: "A" }));
    const b = await createPermitRecordCore(coreParams({ nomorIzin: "B" }));
    const c = await createPermitRecordCore(coreParams({ nomorIzin: "C" }));
    for (const [id, waktu] of [
      [a, "2026-01-01 10:00:00"],
      [b, "2026-01-03 10:00:00"],
      [c, "2026-01-02 10:00:00"],
    ] as const) {
      await db.execute("UPDATE permit_records SET created_at = $1 WHERE id = $2", [waktu, id]);
    }
    const list = await listPermitRecords();
    expect(list.map((r) => r.id)).toEqual([b, c, a]);
  });

  it("soft delete: baris tetap ada di tabel tetapi hilang dari daftar dan dari getPermitRecordById", async () => {
    const id = await createPermitRecordCore(coreParams());
    await softDeletePermitRecord(id);

    const raw = await selectAll<{ deleted_at: string | null }>(
      "SELECT deleted_at FROM permit_records WHERE id = $1",
      [id]
    );
    expect(raw.length).toBe(1);
    expect(raw[0]?.deleted_at).not.toBeNull();
    expect(await getPermitRecordById(id)).toBeNull();
    expect(await listPermitRecords()).toEqual([]);
  });

  it("soft delete hanya mengubah izin yang dituju", async () => {
    const a = await createPermitRecordCore(coreParams({ nomorIzin: "A" }));
    const b = await createPermitRecordCore(coreParams({ nomorIzin: "B" }));
    await softDeletePermitRecord(a);
    const list = await listPermitRecords();
    expect(list.map((r) => r.id)).toEqual([b]);
  });
});

describe("updatePermitRecordCore dan updatePermitRecordFolder", () => {
  it("mengubah kolom inti dan updated_by; created_by dan jenis izin tidak berubah", async () => {
    const id = await createPermitRecordCore(coreParams());
    const editorId = await seedUser(db, "admin2", "ADMIN");
    const tidakAktifId = await statusIdByCode(db, "tidak_aktif");

    await updatePermitRecordCore(id, {
      nomorIzin: "BARU/2026",
      namaPemohon: "PT Baru",
      namaUsaha: "Usaha Baru",
      tanggalDokumen: "2026-02-01",
      tanggalTerbit: "2026-02-02",
      tanggalMulaiBerlaku: "2026-02-03",
      tanggalBerakhir: "2028-02-02",
      statusId: tidakAktifId,
      tahun: 2026,
      bulan: 2,
      keterangan: "diubah",
      updatedBy: editorId,
    });

    const record = await getPermitRecordById(id);
    expect(record?.nomor_izin).toBe("BARU/2026");
    expect(record?.nama_pemohon).toBe("PT Baru");
    expect(record?.tanggal_berakhir).toBe("2028-02-02");
    expect(record?.status_code).toBe("tidak_aktif");
    expect(record?.bulan).toBe(2);
    expect(record?.permit_type_id).toBe(typeId);

    const audit = await selectAll<{ created_by: number; updated_by: number }>(
      "SELECT created_by, updated_by FROM permit_records WHERE id = $1",
      [id]
    );
    expect(audit[0]?.created_by).toBe(userId);
    expect(audit[0]?.updated_by).toBe(editorId);
  });

  it("updatePermitRecordFolder mengisi lokasi_folder", async () => {
    const id = await createPermitRecordCore(coreParams());
    await updatePermitRecordFolder(id, "D:\\Arsip\\UJI_A\\2026\\001_PT Contoh");
    expect((await getPermitRecordById(id))?.lokasi_folder).toBe("D:\\Arsip\\UJI_A\\2026\\001_PT Contoh");
  });
});

describe("replaceCustomFieldValues dan getCustomFieldValues", () => {
  async function seedFields() {
    return {
      text: await seedCustomField(db, { permitTypeId: typeId, fieldKey: "catatan", label: "Catatan", fieldType: "text", sortOrder: 2 }),
      integer: await seedCustomField(db, { permitTypeId: typeId, fieldKey: "jumlah", label: "Jumlah", fieldType: "integer", sortOrder: 1 }),
      decimal: await seedCustomField(db, { permitTypeId: typeId, fieldKey: "luas", label: "Luas", fieldType: "decimal", sortOrder: 3 }),
      date: await seedCustomField(db, { permitTypeId: typeId, fieldKey: "survei", label: "Tanggal Survei", fieldType: "date", sortOrder: 4 }),
      boolean: await seedCustomField(db, { permitTypeId: typeId, fieldKey: "lengkap", label: "Lengkap", fieldType: "boolean", sortOrder: 5 }),
    };
  }

  it("menaruh nilai di kolom bertipe yang sesuai dan mengembalikannya urut sort_order", async () => {
    const f = await seedFields();
    const recordId = await createPermitRecordCore(coreParams());
    await replaceCustomFieldValues(recordId, [
      { definitionId: f.text, fieldType: "text", rawValue: "abc" },
      { definitionId: f.integer, fieldType: "integer", rawValue: "42" },
      { definitionId: f.decimal, fieldType: "decimal", rawValue: "3.5" },
      { definitionId: f.date, fieldType: "date", rawValue: "2026-02-03" },
      { definitionId: f.boolean, fieldType: "boolean", rawValue: true },
    ]);

    const values = await getCustomFieldValues(recordId);
    expect(values.map((v) => v.field_key)).toEqual(["jumlah", "catatan", "luas", "survei", "lengkap"]);
    const byKey = Object.fromEntries(values.map((v) => [v.field_key, v]));
    expect(byKey["jumlah"]).toEqual({
      custom_field_definition_id: f.integer,
      field_key: "jumlah",
      label: "Jumlah",
      field_type: "integer",
      value_text: null,
      value_integer: 42,
      value_decimal: null,
      value_date: null,
      value_boolean: null,
    });
    expect(byKey["catatan"]?.value_text).toBe("abc");
    expect(byKey["luas"]?.value_decimal).toBe(3.5);
    expect(byKey["survei"]?.value_date).toBe("2026-02-03");
    expect(byKey["lengkap"]?.value_boolean).toBe(1);
  });

  it("nilai null dan teks kosong tidak membuat baris", async () => {
    const f = await seedFields();
    const recordId = await createPermitRecordCore(coreParams());
    await replaceCustomFieldValues(recordId, [
      { definitionId: f.text, fieldType: "text", rawValue: "" },
      { definitionId: f.integer, fieldType: "integer", rawValue: null },
      { definitionId: f.date, fieldType: "date", rawValue: "2026-02-03" },
    ]);
    const values = await getCustomFieldValues(recordId);
    expect(values.map((v) => v.field_key)).toEqual(["survei"]);
  });

  it("boolean false tetap tersimpan sebagai 0 (berbeda dari kosong)", async () => {
    const f = await seedFields();
    const recordId = await createPermitRecordCore(coreParams());
    await replaceCustomFieldValues(recordId, [{ definitionId: f.boolean, fieldType: "boolean", rawValue: false }]);
    const values = await getCustomFieldValues(recordId);
    expect(values.length).toBe(1);
    expect(values[0]?.value_boolean).toBe(0);
  });

  it("memanggil ulang mengganti seluruh nilai lama, bukan menambah", async () => {
    const f = await seedFields();
    const recordId = await createPermitRecordCore(coreParams());
    await replaceCustomFieldValues(recordId, [
      { definitionId: f.text, fieldType: "text", rawValue: "lama" },
      { definitionId: f.integer, fieldType: "integer", rawValue: "1" },
    ]);
    await replaceCustomFieldValues(recordId, [{ definitionId: f.text, fieldType: "text", rawValue: "baru" }]);

    const values = await getCustomFieldValues(recordId);
    expect(values.map((v) => [v.field_key, v.value_text])).toEqual([["catatan", "baru"]]);
  });

  it("tidak menyentuh nilai milik izin lain", async () => {
    const f = await seedFields();
    const a = await createPermitRecordCore(coreParams({ nomorIzin: "A" }));
    const b = await createPermitRecordCore(coreParams({ nomorIzin: "B" }));
    await replaceCustomFieldValues(a, [{ definitionId: f.text, fieldType: "text", rawValue: "milik A" }]);
    await replaceCustomFieldValues(b, [{ definitionId: f.text, fieldType: "text", rawValue: "milik B" }]);
    await replaceCustomFieldValues(a, []);

    expect(await getCustomFieldValues(a)).toEqual([]);
    expect((await getCustomFieldValues(b)).map((v) => v.value_text)).toEqual(["milik B"]);
  });

  it("definisi atau izin yang tidak ada ditolak (foreign key aktif)", async () => {
    const f = await seedFields();
    const recordId = await createPermitRecordCore(coreParams());
    await expect(
      replaceCustomFieldValues(recordId, [{ definitionId: 99999, fieldType: "text", rawValue: "x" }])
    ).rejects.toThrow();
    await expect(
      replaceCustomFieldValues(99999, [{ definitionId: f.text, fieldType: "text", rawValue: "x" }])
    ).rejects.toThrow();
  });

  it("kegagalan di tengah tidak menghilangkan nilai lama dan tidak menyisakan sebagian nilai baru (utang #12)", async () => {
    const f = await seedFields();
    const recordId = await createPermitRecordCore(coreParams());
    await replaceCustomFieldValues(recordId, [{ definitionId: f.integer, fieldType: "integer", rawValue: "7" }]);

    await expect(
      replaceCustomFieldValues(recordId, [
        { definitionId: f.text, fieldType: "text", rawValue: "tidak boleh tersimpan" },
        { definitionId: 99999, fieldType: "text", rawValue: "gagal" },
      ])
    ).rejects.toThrow();

    const values = await getCustomFieldValues(recordId);
    expect(values.map((v) => [v.field_key, v.value_integer])).toEqual([["jumlah", 7]]);
  });

  it("mengubah nilai yang sudah ada tanpa membuat baris ganda dan mempertahankan id barisnya", async () => {
    const f = await seedFields();
    const recordId = await createPermitRecordCore(coreParams());
    await replaceCustomFieldValues(recordId, [{ definitionId: f.text, fieldType: "text", rawValue: "awal" }]);
    const sebelum = await selectAll<{ id: number }>(
      "SELECT id FROM custom_field_values WHERE permit_record_id = $1",
      [recordId]
    );

    await replaceCustomFieldValues(recordId, [{ definitionId: f.text, fieldType: "text", rawValue: "akhir" }]);
    const sesudah = await selectAll<{ id: number; value_text: string }>(
      "SELECT id, value_text FROM custom_field_values WHERE permit_record_id = $1",
      [recordId]
    );
    expect(sesudah.length).toBe(1);
    expect(sesudah[0]?.id).toBe(sebelum[0]?.id);
    expect(sesudah[0]?.value_text).toBe("akhir");
  });

  it("jenis nilai yang berubah mengosongkan kolom bertipe sebelumnya", async () => {
    const f = await seedFields();
    const recordId = await createPermitRecordCore(coreParams());
    await replaceCustomFieldValues(recordId, [{ definitionId: f.text, fieldType: "integer", rawValue: "5" }]);
    await replaceCustomFieldValues(recordId, [{ definitionId: f.text, fieldType: "text", rawValue: "lima" }]);

    const values = await getCustomFieldValues(recordId);
    expect(values.length).toBe(1);
    expect(values[0]?.value_text).toBe("lima");
    expect(values[0]?.value_integer).toBeNull();
  });

  it("definisi yang muncul dua kali dalam satu panggilan: nilai terakhir yang dipakai, tetap satu baris", async () => {
    const f = await seedFields();
    const recordId = await createPermitRecordCore(coreParams());
    await replaceCustomFieldValues(recordId, [
      { definitionId: f.text, fieldType: "text", rawValue: "pertama" },
      { definitionId: f.text, fieldType: "text", rawValue: "kedua" },
    ]);
    const values = await getCustomFieldValues(recordId);
    expect(values.map((v) => v.value_text)).toEqual(["kedua"]);
  });
});