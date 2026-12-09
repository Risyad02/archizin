import { describe, it, expect, vi, beforeEach } from "vitest";
import { createTestDb } from "../../test/testDb";
import { seedUser, seedPermitType } from "../../test/seed";
import type { DbClient } from "../../test/sqlClient";
import type { AuthUser } from "../auth/types";

vi.mock("../../database/db", () => ({ getDb: vi.fn() }));
import { getDb } from "../../database/db";
import { executeImportBatch, undoImport, getImportErrorReport } from "./service";

let db: DbClient;
let operator: AuthUser;
let permitTypeId: number;

beforeEach(async () => {
  db = await createTestDb();
  vi.mocked(getDb).mockResolvedValue(db as never);
  const userId = await seedUser(db, "op1", "OPERATOR");
  operator = { id: userId, username: "op1", full_name: "Operator", role: "OPERATOR" };
  permitTypeId = await seedPermitType(db, "SIUP", "SIUP");
});

describe("executeImportBatch integration", () => {
  it("menyimpan baris valid, mencatat error validasi, dan bisa dibatalkan via undoImport", async () => {
    const summary = await executeImportBatch(operator, {
      filename: "C:\\Users\\Admin\\impor_oktober.xlsx",
      totalRows: 2,
      validRows: [
        {
          rowNumber: 2,
          permitTypeId,
          nomorIzin: "001/IMP",
          namaPemohon: "PT Impor",
          namaUsaha: null,
          tanggalDokumen: null,
          tanggalTerbit: "2026-10-01",
          tanggalMulaiBerlaku: null,
          tanggalBerakhir: "2027-10-01",
          statusId: 3,
          keterangan: null,
          customValues: [],
        },
      ],
      validationErrors: [
        { rowNumber: 3, columnName: "nomor_izin", message: "Nomor izin wajib diisi", rawValue: null },
      ],
    });

    expect(summary.successCount).toBe(1);
    expect(summary.failCount).toBe(1);

    const saved = await db.select<{ nomor_izin: string; sumber_data: string }[]>(
      "SELECT nomor_izin, sumber_data FROM permit_records WHERE deleted_at IS NULL"
    );
    expect(saved).toEqual([{ nomor_izin: "001/IMP", sumber_data: `import:${summary.importId}` }]);

    const errs = await getImportErrorReport(operator, summary.importId);
    expect(errs).toHaveLength(1);
    expect(errs[0]?.row_number).toBe(3);

    const cancelled = await undoImport(operator, summary.importId);
    expect(cancelled).toBe(1);

    const remaining = await db.select<{ id: number }[]>(
      "SELECT id FROM permit_records WHERE deleted_at IS NULL"
    );
    expect(remaining).toHaveLength(0);
  });
});
