import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../database/db", () => ({ getDb: vi.fn() }));

import { getDb } from "../../database/db";
import { createTestDb } from "../../test/testDb";
import { seedUser, seedPermitType, statusIdByCode } from "../../test/seed";
import type { DbClient } from "../../test/sqlClient";
import type { AuthUser } from "../auth/types";
import { createPermitRecordCore, getPermitRecordById } from "../permit-records/repository";
import { importSourceTag } from "./repository";
import {
  MAX_FILENAME_LENGTH,
  finishImport,
  getImportErrorReport,
  getImportHistory,
  startImport,
  toStoredFilename,
  undoImport,
} from "./service";

// Service dijalankan terhadap SQLite sungguhan dengan permissions dan audit asli.

let db: DbClient;
let userId: number;
let typeId: number;
let aktifId: number;

function actorOf(role: string, id = userId): AuthUser {
  return { id, username: "uji", full_name: "Pengguna Uji", role } as unknown as AuthUser;
}

async function createRecord(nomor: string, importId: number): Promise<number> {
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
    sumberData: importSourceTag(importId),
  });
}

async function count(table: string): Promise<number> {
  const rows = await db.select<{ n: number }[]>(`SELECT COUNT(*) AS n FROM ${table}`);
  return rows[0]?.n ?? 0;
}

async function auditRows() {
  return db.select<{ user_id: number; action: string; entity: string; record_id: number | null; old_value: string | null; new_value: string | null }[]>(
    "SELECT user_id, action, entity, record_id, old_value, new_value FROM audit_logs ORDER BY id"
  );
}

beforeEach(async () => {
  db = await createTestDb();
  vi.mocked(getDb).mockResolvedValue(db as never);
  userId = await seedUser(db, "operator1", "OPERATOR");
  typeId = await seedPermitType(db, "UJI_A", "Izin Contoh");
  aktifId = await statusIdByCode(db, "aktif");
});

describe("toStoredFilename", () => {
  it("membuang folder (Windows dan Unix), merapikan spasi, dan memotong yang terlalu panjang", () => {
    expect(toStoredFilename("C:\\Users\\budi\\Dokumen\\izin 2026.xlsx")).toBe("izin 2026.xlsx");
    expect(toStoredFilename("/home/budi/izin.csv")).toBe("izin.csv");
    expect(toStoredFilename("  izin.csv  ")).toBe("izin.csv");
    expect(toStoredFilename("a".repeat(MAX_FILENAME_LENGTH + 40)).length).toBe(MAX_FILENAME_LENGTH);
    expect(toStoredFilename("C:\\folder\\")).toBe("");
  });
});

describe("penjagaan role (import:run)", () => {
  for (const role of ["ADMIN", "OPERATOR"]) {
    it(`${role} boleh memulai, menyelesaikan, membatalkan, dan melihat riwayat`, async () => {
      const actor = actorOf(role);
      const id = await startImport(actor, { filename: "a.csv", totalRows: 1 });
      await finishImport(actor, id, { successCount: 1, failCount: 0, errors: [] });
      await undoImport(actor, id);
      expect((await getImportHistory(actor)).length).toBe(1);
      expect(await getImportErrorReport(actor, id)).toEqual([]);
    });
  }

  it("VIEWER ditolak di semua fungsi dan tidak ada yang tertulis", async () => {
    const viewer = actorOf("VIEWER");
    await expect(startImport(viewer, { filename: "a.csv", totalRows: 1 })).rejects.toThrow();
    await expect(finishImport(viewer, 1, { successCount: 0, failCount: 0, errors: [] })).rejects.toThrow();
    await expect(undoImport(viewer, 1)).rejects.toThrow();
    await expect(getImportHistory(viewer)).rejects.toThrow();
    await expect(getImportErrorReport(viewer, 1)).rejects.toThrow();
    expect(await count("imports")).toBe(0);
    expect(await count("audit_logs")).toBe(0);
  });
});

describe("startImport", () => {
  it("membuat batch atas nama pengguna dan mencatat audit IMPORT tahap mulai", async () => {
    const id = await startImport(actorOf("OPERATOR"), { filename: "C:\\data\\izin.xlsx", totalRows: 40 });
    const [row] = await db.select<{ filename: string; total_rows: number; imported_by: number }[]>(
      "SELECT filename, total_rows, imported_by FROM imports WHERE id = $1",
      [id]
    );
    expect([row?.filename, row?.total_rows, row?.imported_by]).toEqual(["izin.xlsx", 40, userId]);

    const audit = await auditRows();
    expect(audit.length).toBe(1);
    expect([audit[0]?.user_id, audit[0]?.action, audit[0]?.entity, audit[0]?.record_id]).toEqual([
      userId,
      "IMPORT",
      "imports",
      id,
    ]);
    expect(JSON.parse(audit[0]?.new_value ?? "null")).toEqual({ tahap: "mulai", filename: "izin.xlsx", totalRows: 40 });
  });

  it("menolak nama file kosong dan jumlah baris tidak valid tanpa menulis apa pun", async () => {
    const actor = actorOf("OPERATOR");
    await expect(startImport(actor, { filename: "   ", totalRows: 1 })).rejects.toThrow(/Nama file/);
    await expect(startImport(actor, { filename: "C:\\folder\\", totalRows: 1 })).rejects.toThrow(/Nama file/);
    for (const totalRows of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      await expect(startImport(actor, { filename: "a.csv", totalRows })).rejects.toThrow(/Jumlah baris/);
    }
    expect(await count("imports")).toBe(0);
    expect(await count("audit_logs")).toBe(0);
  });
});

describe("finishImport", () => {
  it("menyimpan galat, memperbarui hitungan, dan mencatat audit tahap selesai", async () => {
    const actor = actorOf("OPERATOR");
    const id = await startImport(actor, { filename: "a.csv", totalRows: 3 });
    await finishImport(actor, id, {
      successCount: 2,
      failCount: 1,
      errors: [{ rowNumber: 4, columnName: "tanggal_terbit", message: "Tanggal tidak valid", rawValue: "31/02/2026" }],
    });

    const report = await getImportErrorReport(actor, id);
    expect(report.map((r) => [r.row_number, r.column_name, r.error_message, r.raw_value])).toEqual([
      [4, "tanggal_terbit", "Tanggal tidak valid", "31/02/2026"],
    ]);
    const history = await getImportHistory(actor);
    expect([history[0]?.success_count, history[0]?.fail_count, history[0]?.total_rows]).toEqual([2, 1, 3]);

    const audit = await auditRows();
    expect(audit.map((a) => a.action)).toEqual(["IMPORT", "IMPORT"]);
    expect(JSON.parse(audit[1]?.new_value ?? "null")).toEqual({
      tahap: "selesai",
      filename: "a.csv",
      totalRows: 3,
      successCount: 2,
      failCount: 1,
    });
  });

  it("menolak batch yang tidak ada, hitungan tidak valid, dan jumlah melebihi total, tanpa mengubah apa pun", async () => {
    const actor = actorOf("OPERATOR");
    const id = await startImport(actor, { filename: "a.csv", totalRows: 2 });
    const auditSebelum = await count("audit_logs");

    await expect(finishImport(actor, 999, { successCount: 0, failCount: 0, errors: [] })).rejects.toThrow(/tidak ditemukan/);
    await expect(finishImport(actor, id, { successCount: -1, failCount: 0, errors: [] })).rejects.toThrow(/tidak valid/);
    await expect(finishImport(actor, id, { successCount: 1.5, failCount: 0, errors: [] })).rejects.toThrow(/tidak valid/);
    await expect(finishImport(actor, id, { successCount: 2, failCount: 1, errors: [] })).rejects.toThrow(/melebihi/);

    expect(await count("import_errors")).toBe(0);
    expect(await count("audit_logs")).toBe(auditSebelum);
    const [row] = await db.select<{ success_count: number; fail_count: number }[]>(
      "SELECT success_count, fail_count FROM imports WHERE id = $1",
      [id]
    );
    expect([row?.success_count, row?.fail_count]).toEqual([0, 0]);
  });

  it("bila penyimpanan galat gagal, hitungan akhir dan audit selesai tidak tercatat (batch tampak belum selesai)", async () => {
    const actor = actorOf("OPERATOR");
    const id = await startImport(actor, { filename: "a.csv", totalRows: 2 });
    await expect(
      finishImport(actor, id, {
        successCount: 1,
        failCount: 1,
        // Pesan null melanggar NOT NULL pada import_errors.error_message.
        errors: [{ rowNumber: 3, columnName: null, message: null as unknown as string, rawValue: null }],
      })
    ).rejects.toThrow();

    const history = await getImportHistory(actor);
    expect([history[0]?.success_count, history[0]?.fail_count]).toEqual([0, 0]);
    expect((await auditRows()).length).toBe(1);
  });
});

describe("undoImport", () => {
  it("membatalkan izin batch, mencatat audit DELETE, dan tidak menyentuh izin lain", async () => {
    const actor = actorOf("OPERATOR");
    const a = await startImport(actor, { filename: "a.csv", totalRows: 2 });
    const b = await startImport(actor, { filename: "b.csv", totalRows: 1 });
    const a1 = await createRecord("A/1", a);
    const a2 = await createRecord("A/2", a);
    const b1 = await createRecord("B/1", b);

    expect(await undoImport(actor, a)).toBe(2);
    expect(await getPermitRecordById(a1)).toBeNull();
    expect(await getPermitRecordById(a2)).toBeNull();
    expect(await getPermitRecordById(b1)).not.toBeNull();

    const audit = (await auditRows()).filter((x) => x.action === "DELETE");
    expect(audit.length).toBe(1);
    expect([audit[0]?.entity, audit[0]?.record_id]).toEqual(["imports", a]);
    expect(JSON.parse(audit[0]?.old_value ?? "null")).toEqual({ filename: "a.csv", izinAktif: 2 });
    expect(JSON.parse(audit[0]?.new_value ?? "null")).toEqual({ dibatalkan: 2 });
  });

  it("pembatalan kedua mengembalikan 0 dan batch yang tidak ada ditolak", async () => {
    const actor = actorOf("OPERATOR");
    const id = await startImport(actor, { filename: "a.csv", totalRows: 1 });
    await createRecord("A/1", id);
    expect(await undoImport(actor, id)).toBe(1);
    expect(await undoImport(actor, id)).toBe(0);
    await expect(undoImport(actor, 999)).rejects.toThrow(/tidak ditemukan/);
  });

  it("batch yang tidak pernah selesai tetap bisa dibatalkan", async () => {
    const actor = actorOf("OPERATOR");
    const id = await startImport(actor, { filename: "a.csv", totalRows: 5 });
    await createRecord("A/1", id);
    await createRecord("A/2", id);
    expect(await undoImport(actor, id)).toBe(2);
  });
});

describe("getImportHistory", () => {
  it("terbaru dulu dan menghormati batas", async () => {
    const actor = actorOf("ADMIN");
    const a = await startImport(actor, { filename: "a.csv", totalRows: 1 });
    const b = await startImport(actor, { filename: "b.csv", totalRows: 1 });
    expect((await getImportHistory(actor)).map((r) => r.id)).toEqual([b, a]);
    expect((await getImportHistory(actor, 1)).map((r) => r.id)).toEqual([b]);
  });
});