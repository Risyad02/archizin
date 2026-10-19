import * as repo from "./repository";
import { assertCan } from "../../lib/permissions";
import { logAudit } from "../../lib/audit";
import type { AuthUser } from "../auth/types";

/**
 * Siklus batch impor, tanpa transaksi database (utang #12; pool plugin tidak andal):
 *   startImport  -> baris di `imports` (hitungan 0) + audit IMPORT
 *   ... izin dibuat satu per satu dengan sumber_data = importSourceTag(id) ...
 *   finishImport -> galat per baris, hitungan akhir, audit IMPORT
 *   undoImport   -> soft delete semua izin batch (bila salah impor)
 * Batch yang tidak pernah selesai (aplikasi tertutup di tengah) terlihat di riwayat sebagai
 * success_count + fail_count < total_rows, dan tetap bisa dibatalkan.
 *
 * Semua aksi memakai izin `import:run` (ADMIN dan OPERATOR); VIEWER ditolak.
 */

export const MAX_FILENAME_LENGTH = 255;
export const DEFAULT_HISTORY_LIMIT = 50;

export interface ImportOutcome {
  successCount: number;
  failCount: number;
  errors: repo.ImportErrorInput[];
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

/** Hanya nama file (tanpa folder) yang disimpan, supaya path lengkap pengguna tidak masuk database. */
export function toStoredFilename(filename: string): string {
  const base = filename.split(/[\\/]/).pop() ?? "";
  return base.trim().slice(0, MAX_FILENAME_LENGTH);
}

export async function startImport(
  actor: AuthUser,
  params: { filename: string; totalRows: number }
): Promise<number> {
  assertCan(actor.role, "import:run");
  const filename = toStoredFilename(params.filename);
  if (filename === "") throw new Error("Nama file impor tidak boleh kosong");
  if (!isCount(params.totalRows)) throw new Error("Jumlah baris impor tidak valid");

  const importId = await repo.createImport({
    filename,
    totalRows: params.totalRows,
    importedBy: actor.id,
  });
  await logAudit({
    userId: actor.id,
    action: "IMPORT",
    entity: "imports",
    recordId: importId,
    oldValue: null,
    newValue: { tahap: "mulai", filename, totalRows: params.totalRows },
  });
  return importId;
}

export async function finishImport(
  actor: AuthUser,
  importId: number,
  outcome: ImportOutcome
): Promise<void> {
  assertCan(actor.role, "import:run");
  if (!isCount(outcome.successCount) || !isCount(outcome.failCount)) {
    throw new Error("Hitungan hasil impor tidak valid");
  }
  const batch = await repo.getImportById(importId);
  if (!batch) throw new Error("Batch impor tidak ditemukan");
  if (outcome.successCount + outcome.failCount > batch.total_rows) {
    throw new Error("Jumlah berhasil dan gagal melebihi jumlah baris impor");
  }

  // Galat ditulis lebih dulu, hitungan akhir terakhir: bila langkah galat gagal, batch tetap
  // terlihat belum selesai (hitungan 0) dan galat yang sempat tersimpan tidak menyesatkan.
  await repo.insertImportErrors(importId, outcome.errors);
  await repo.finalizeImport(importId, {
    successCount: outcome.successCount,
    failCount: outcome.failCount,
  });
  await logAudit({
    userId: actor.id,
    action: "IMPORT",
    entity: "imports",
    recordId: importId,
    oldValue: null,
    newValue: {
      tahap: "selesai",
      filename: batch.filename,
      totalRows: batch.total_rows,
      successCount: outcome.successCount,
      failCount: outcome.failCount,
    },
  });
}

/** Membatalkan batch (soft delete izin aktifnya). Mengembalikan jumlah izin yang dibatalkan. */
export async function undoImport(actor: AuthUser, importId: number): Promise<number> {
  assertCan(actor.role, "import:run");
  const batch = await repo.getImportById(importId);
  if (!batch) throw new Error("Batch impor tidak ditemukan");

  const active = await repo.countActiveRecordsOfImport(importId);
  const cancelled = await repo.softDeleteRecordsOfImport(importId, actor.id);
  await logAudit({
    userId: actor.id,
    action: "DELETE",
    entity: "imports",
    recordId: importId,
    oldValue: { filename: batch.filename, izinAktif: active },
    newValue: { dibatalkan: cancelled },
  });
  return cancelled;
}

export async function getImportHistory(
  actor: AuthUser,
  limit: number = DEFAULT_HISTORY_LIMIT
): Promise<repo.ImportRow[]> {
  assertCan(actor.role, "import:run");
  return repo.listImports(limit);
}

export async function getImportErrorReport(
  actor: AuthUser,
  importId: number
): Promise<repo.ImportErrorRow[]> {
  assertCan(actor.role, "import:run");
  return repo.listImportErrors(importId);
}