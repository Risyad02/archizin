import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../database/db", () => ({ getDb: vi.fn() }));

import { getDb } from "../../database/db";
import { createTestDb } from "../../test/testDb";
import { seedUser, seedPermitType, seedCustomField, statusIdByCode } from "../../test/seed";
import type { DbClient } from "../../test/sqlClient";
import {
  createPermitRecordCore,
  replaceCustomFieldValues,
  searchPermitRecords,
  softDeletePermitRecord,
} from "./repository";
import type { PermitRecordQuery } from "./searchQuery";

// Test integrasi: SQL hasil buildPermitRecordWhere/buildOrderBy dijalankan terhadap SQLite
// sungguhan (skema dan seed dari migration asli). Test unit searchQuery.test.ts hanya memeriksa
// teks SQL; di sini yang diperiksa adalah baris yang benar-benar kembali.

let db: DbClient;
let userId: number;
let typeA: number; // "Izin Usaha"
let typeB: number; // "Izin Bangunan"
let aktif: number;
let dicabut: number;

// Data dasar (tanggal berurutan supaya urutan sort mudah dibaca):
//   r1  001/IUM/2024  PT Maju Jaya    A  aktif    terbit 2024-03-10  berakhir 2025-03-10  tahun 2024
//   r2  002/IUM/2025  CV Sentosa      A  dicabut  terbit 2025-06-01  berakhir 2026-06-01  tahun 2025
//   r3  003/IMB/2025  Budi Santoso    B  aktif    terbit 2025-09-15  berakhir NULL        tahun 2025
//   r4  004/IMB/2026  PT Karya        B  NULL     terbit ''          berakhir NULL        tahun NULL
//   rx  999/DEL       PT Maju Jaya    A  aktif    (soft delete, cocok dengan hampir semua filter)
let r1: number;
let r2: number;
let r3: number;
let r4: number;
let rx: number;

type CoreParams = Parameters<typeof createPermitRecordCore>[0];

function core(overrides: Partial<CoreParams>): CoreParams {
  return {
    permitTypeId: typeA,
    nomorIzin: "NOMOR",
    namaPemohon: "Pemohon",
    namaUsaha: null,
    tanggalDokumen: null,
    tanggalTerbit: null,
    tanggalMulaiBerlaku: null,
    tanggalBerakhir: null,
    statusId: aktif,
    tahun: null,
    bulan: null,
    keterangan: null,
    createdBy: userId,
    ...overrides,
  };
}

async function ids(query: PermitRecordQuery): Promise<number[]> {
  const page = await searchPermitRecords({ pageSize: 100, sortBy: "nomor_izin", sortDir: "asc", ...query });
  return page.items.map((item) => item.id);
}

beforeEach(async () => {
  db = await createTestDb();
  vi.mocked(getDb).mockResolvedValue(db as never);
  userId = await seedUser(db, "operator1", "OPERATOR");
  typeA = await seedPermitType(db, "UJI_A", "Izin Usaha");
  typeB = await seedPermitType(db, "UJI_B", "Izin Bangunan");
  aktif = await statusIdByCode(db, "aktif");
  dicabut = await statusIdByCode(db, "dicabut");

  r1 = await createPermitRecordCore(
    core({
      nomorIzin: "001/IUM/2024",
      namaPemohon: "PT Maju Jaya",
      namaUsaha: "Toko Maju",
      permitTypeId: typeA,
      statusId: aktif,
      tanggalTerbit: "2024-03-10",
      tanggalBerakhir: "2025-03-10",
      tahun: 2024,
      keterangan: "perpanjangan tahunan",
    })
  );
  r2 = await createPermitRecordCore(
    core({
      nomorIzin: "002/IUM/2025",
      namaPemohon: "CV Sentosa",
      namaUsaha: "Warung Sentosa",
      permitTypeId: typeA,
      statusId: dicabut,
      tanggalTerbit: "2025-06-01",
      tanggalBerakhir: "2026-06-01",
      tahun: 2025,
    })
  );
  r3 = await createPermitRecordCore(
    core({
      nomorIzin: "003/IMB/2025",
      namaPemohon: "Budi Santoso",
      permitTypeId: typeB,
      statusId: aktif,
      tanggalTerbit: "2025-09-15",
      tanggalBerakhir: null,
      tahun: 2025,
    })
  );
  r4 = await createPermitRecordCore(
    core({ nomorIzin: "004/IMB/2026", namaPemohon: "PT Karya", permitTypeId: typeB, statusId: aktif })
  );
  await db.execute("UPDATE permit_records SET status_id = NULL, tanggal_terbit = '', tahun = NULL WHERE id = $1", [r4]);
  rx = await createPermitRecordCore(
    core({
      nomorIzin: "999/DEL",
      namaPemohon: "PT Maju Jaya",
      namaUsaha: "Toko Maju",
      permitTypeId: typeA,
      statusId: aktif,
      tanggalTerbit: "2025-02-02",
      tanggalBerakhir: "2025-12-31",
      tahun: 2025,
      keterangan: "perpanjangan tahunan",
    })
  );
  await softDeletePermitRecord(rx);
});

describe("searchPermitRecords: tanpa filter", () => {
  it("mengembalikan semua izin yang tidak terhapus, lengkap dengan data JOIN; izin tanpa status tetap muncul", async () => {
    const page = await searchPermitRecords({ pageSize: 100, sortBy: "nomor_izin", sortDir: "asc" });
    expect(page.total).toBe(4);
    expect(page.items.map((i) => i.id)).toEqual([r1, r2, r3, r4]);
    expect(page.items[0]?.permit_type_name).toBe("Izin Usaha");
    expect(page.items[0]?.status_code).toBe("aktif");
    expect(page.items[3]?.status_code).toBeNull();
    expect(page.items[3]?.status_label).toBeNull();
  });

  it("izin yang di-soft-delete tidak pernah muncul, juga tidak lewat pencarian atau filter", async () => {
    expect(await ids({ search: "DEL" })).toEqual([]);
    expect(await ids({ permitTypeId: typeA, tahun: 2025, statusId: aktif })).toEqual([]);
    expect(await ids({ tanggalBerakhirFrom: "2025-12-31", tanggalBerakhirTo: "2025-12-31" })).toEqual([]);
  });
});

describe("searchPermitRecords: pencarian teks", () => {
  it("mencari di nomor izin, nama pemohon, nama usaha, nama jenis izin, dan keterangan", async () => {
    expect(await ids({ search: "IMB" })).toEqual([r3, r4]); // nomor izin
    expect(await ids({ search: "Santoso" })).toEqual([r3]); // nama pemohon
    expect(await ids({ search: "Warung" })).toEqual([r2]); // nama usaha
    expect(await ids({ search: "Bangunan" })).toEqual([r3, r4]); // nama jenis izin
    expect(await ids({ search: "perpanjangan" })).toEqual([r1]); // keterangan
  });

  it("tidak membedakan huruf besar-kecil dan mengabaikan spasi di tepi", async () => {
    expect(await ids({ search: "  maju JAYA " })).toEqual([r1]);
  });

  it("tanpa hasil: total 0, daftar kosong, totalPages tetap 1", async () => {
    const page = await searchPermitRecords({ search: "tidak-ada-yang-cocok" });
    expect(page.total).toBe(0);
    expect(page.items).toEqual([]);
    expect(page.totalPages).toBe(1);
  });

  it("kata kunci berisi tanda kutip tidak merusak query (parameter, bukan teks SQL)", async () => {
    expect(await ids({ search: "O'Brien'; DROP TABLE permit_records; --" })).toEqual([]);
    expect((await searchPermitRecords({})).total).toBe(4);
  });
});

describe("searchPermitRecords: pencarian custom field", () => {
  it("hanya field is_searchable yang ikut dicari: teks, angka, desimal, dan tanggal", async () => {
    const teks = await seedCustomField(db, { permitTypeId: typeA, fieldKey: "lokasi", label: "Lokasi", fieldType: "text", isSearchable: true });
    const angka = await seedCustomField(db, { permitTypeId: typeA, fieldKey: "unit", label: "Unit", fieldType: "integer", isSearchable: true });
    const desimal = await seedCustomField(db, { permitTypeId: typeA, fieldKey: "luas", label: "Luas", fieldType: "decimal", isSearchable: true });
    const tanggal = await seedCustomField(db, { permitTypeId: typeA, fieldKey: "survei", label: "Survei", fieldType: "date", isSearchable: true });
    const rahasia = await seedCustomField(db, { permitTypeId: typeA, fieldKey: "rahasia", label: "Rahasia", fieldType: "text", isSearchable: false });

    await replaceCustomFieldValues(r2, [
      { definitionId: teks, fieldType: "text", rawValue: "Pasar Baru Blok Z" },
      { definitionId: angka, fieldType: "integer", rawValue: "987654" },
      { definitionId: desimal, fieldType: "decimal", rawValue: "12.75" },
      { definitionId: tanggal, fieldType: "date", rawValue: "2031-07-08" },
    ]);
    await replaceCustomFieldValues(r1, [{ definitionId: rahasia, fieldType: "text", rawValue: "KodeRahasiaXYZ" }]);

    expect(await ids({ search: "Blok Z" })).toEqual([r2]);
    expect(await ids({ search: "8765" })).toEqual([r2]);
    expect(await ids({ search: "12.75" })).toEqual([r2]);
    expect(await ids({ search: "2031-07" })).toEqual([r2]);
    expect(await ids({ search: "KodeRahasiaXYZ" })).toEqual([]);
  });

  it("nilai custom field milik izin yang sudah dihapus tidak membuat izin itu muncul", async () => {
    const teks = await seedCustomField(db, { permitTypeId: typeA, fieldKey: "lokasi", label: "Lokasi", fieldType: "text", isSearchable: true });
    await replaceCustomFieldValues(rx, [{ definitionId: teks, fieldType: "text", rawValue: "Kata Unik Terhapus" }]);
    expect(await ids({ search: "Kata Unik Terhapus" })).toEqual([]);
  });

  it("izin dengan beberapa field yang cocok tidak muncul ganda (total dan daftar konsisten)", async () => {
    const f1 = await seedCustomField(db, { permitTypeId: typeA, fieldKey: "a", label: "A", fieldType: "text", isSearchable: true });
    const f2 = await seedCustomField(db, { permitTypeId: typeA, fieldKey: "b", label: "B", fieldType: "text", isSearchable: true });
    await replaceCustomFieldValues(r1, [
      { definitionId: f1, fieldType: "text", rawValue: "kembar" },
      { definitionId: f2, fieldType: "text", rawValue: "kembar lagi" },
    ]);
    const page = await searchPermitRecords({ search: "kembar" });
    expect(page.total).toBe(1);
    expect(page.items.map((i) => i.id)).toEqual([r1]);
  });
});

describe("searchPermitRecords: filter", () => {
  it("jenis izin, status, dan tahun", async () => {
    expect(await ids({ permitTypeId: typeA })).toEqual([r1, r2]);
    expect(await ids({ statusId: aktif })).toEqual([r1, r3]);
    expect(await ids({ statusId: dicabut })).toEqual([r2]);
    expect(await ids({ tahun: 2025 })).toEqual([r2, r3]);
  });

  it("rentang tanggal berakhir: batas inklusif, izin tanpa tanggal berakhir tidak lolos", async () => {
    expect(await ids({ tanggalBerakhirFrom: "2025-03-10", tanggalBerakhirTo: "2025-03-10" })).toEqual([r1]);
    expect(await ids({ tanggalBerakhirFrom: "2025-01-01" })).toEqual([r1, r2]);
    expect(await ids({ tanggalBerakhirTo: "2030-01-01" })).toEqual([r1, r2]);
  });

  it("rentang tanggal terbit: izin dengan terbit kosong ('') tidak lolos", async () => {
    expect(await ids({ tanggalTerbitFrom: "2025-01-01", tanggalTerbitTo: "2025-12-31" })).toEqual([r2, r3]);
    expect(await ids({ tanggalTerbitFrom: "1900-01-01" })).toEqual([r1, r2, r3]);
  });

  it("[catatan] batas atas saja meloloskan terbit '' (teks kosong lebih kecil dari tanggal apa pun), tetapi tidak NULL", async () => {
    // Mencatat perilaku SAAT INI. Rekap memakai NULLIF(kolom, '') sehingga '' dianggap "tanpa tanggal";
    // filter batas atas di daftar tidak. Aman bagi sel rekap (selalu memakai batas bawah dan atas),
    // tetapi filter manual "terbit sampai X" ikut memuat izin bertanggal ''. Bila diperbaiki
    // (mis. NULLIF(kolom, '') <= $n), ubah test ini menjadi [r1, r2, r3].
    expect(await ids({ tanggalTerbitTo: "2099-12-31" })).toEqual([r1, r2, r3, r4]);
    await db.execute("UPDATE permit_records SET tanggal_terbit = NULL WHERE id = $1", [r4]);
    expect(await ids({ tanggalTerbitTo: "2099-12-31" })).toEqual([r1, r2, r3]);
  });

  it("tanpaStatus hanya izin dengan status NULL", async () => {
    expect(await ids({ tanpaStatus: true })).toEqual([r4]);
  });

  it("tanpaTanggal: terbit mencakup '' dan NULL, berakhir mencakup NULL", async () => {
    expect(await ids({ tanpaTanggal: "terbit" })).toEqual([r4]);
    expect(await ids({ tanpaTanggal: "berakhir" })).toEqual([r3, r4]);
  });

  it("beberapa filter dan pencarian digabung dengan AND", async () => {
    expect(await ids({ permitTypeId: typeB, tahun: 2025 })).toEqual([r3]);
    expect(await ids({ search: "PT", permitTypeId: typeA })).toEqual([r1]);
    expect(await ids({ search: "PT", statusId: dicabut })).toEqual([]);
  });
});

describe("searchPermitRecords: urutan", () => {
  it("nama_pemohon menaik", async () => {
    expect(await ids({ sortBy: "nama_pemohon", sortDir: "asc" })).toEqual([r3, r2, r4, r1]);
  });

  it("tanggal_berakhir: yang kosong selalu di akhir, baik menaik maupun menurun", async () => {
    const asc = await ids({ sortBy: "tanggal_berakhir", sortDir: "asc" });
    expect(asc.slice(0, 2)).toEqual([r1, r2]);
    expect(asc.slice(2).sort((a, b) => a - b)).toEqual([r3, r4]);

    const desc = await ids({ sortBy: "tanggal_berakhir", sortDir: "desc" });
    expect(desc.slice(0, 2)).toEqual([r2, r1]);
    expect(desc.slice(2).sort((a, b) => a - b)).toEqual([r3, r4]);
  });

  it("tanpa pilihan sort: terbaru dulu (created_at menurun)", async () => {
    for (const [id, waktu] of [
      [r1, "2026-01-01 10:00:00"],
      [r2, "2026-01-04 10:00:00"],
      [r3, "2026-01-02 10:00:00"],
      [r4, "2026-01-03 10:00:00"],
    ] as const) {
      await db.execute("UPDATE permit_records SET created_at = $1 WHERE id = $2", [waktu, id]);
    }
    const page = await searchPermitRecords({});
    expect(page.items.map((i) => i.id)).toEqual([r2, r4, r3, r1]);
  });
});

describe("searchPermitRecords: paginasi", () => {
  async function tambahIzin(jumlah: number): Promise<void> {
    for (let i = 1; i <= jumlah; i++) {
      await createPermitRecordCore(core({ nomorIzin: `X-${String(i).padStart(3, "0")}`, namaPemohon: `Pemohon ${i}` }));
    }
  }

  it("total menghitung seluruh hasil filter, bukan hanya satu halaman; halaman terakhir lebih pendek", async () => {
    await tambahIzin(25); // 4 izin dasar + 25 = 29
    const query = { pageSize: 10, sortBy: "nomor_izin" as const, sortDir: "asc" as const };

    const p1 = await searchPermitRecords({ ...query, page: 1 });
    const p3 = await searchPermitRecords({ ...query, page: 3 });
    expect(p1.total).toBe(29);
    expect(p1.totalPages).toBe(3);
    expect(p1.items.length).toBe(10);
    expect(p3.items.length).toBe(9);
  });

  it("halaman-halaman tidak tumpang tindih dan bersama-sama memuat semua izin", async () => {
    await tambahIzin(25);
    const semua: number[] = [];
    for (const page of [1, 2, 3]) {
      const hasil = await searchPermitRecords({ pageSize: 10, page, sortBy: "nomor_izin", sortDir: "asc" });
      semua.push(...hasil.items.map((i) => i.id));
    }
    expect(semua.length).toBe(29);
    expect(new Set(semua).size).toBe(29);
  });

  it("halaman di luar jangkauan mengembalikan daftar kosong dengan total tetap benar", async () => {
    await tambahIzin(25);
    const hasil = await searchPermitRecords({ pageSize: 10, page: 9 });
    expect(hasil.items).toEqual([]);
    expect(hasil.total).toBe(29);
    expect(hasil.page).toBe(9);
  });

  it("page dan pageSize di luar batas dirapikan (page minimal 1, pageSize 10 sampai 100)", async () => {
    await tambahIzin(25);
    const kecil = await searchPermitRecords({ pageSize: 3, page: 0 });
    expect(kecil.page).toBe(1);
    expect(kecil.pageSize).toBe(10);
    expect(kecil.items.length).toBe(10);
    const besar = await searchPermitRecords({ pageSize: 5000 });
    expect(besar.pageSize).toBe(100);
    expect(besar.items.length).toBe(29);
  });
});