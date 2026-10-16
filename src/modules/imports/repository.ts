import { getDb } from "../../database/db";

/**
 * Batch impor (utang #12): plugin SQL memakai pool koneksi sehingga transaksi lintas panggilan
 * tidak andal. Sebagai gantinya tiap impor punya satu baris di `imports`, setiap izin hasil impor
 * ditandai `sumber_data = 'import:<id>'`, dan galat per baris disimpan di `import_errors`.
 * Impor yang gagal atau salah bisa dibatalkan per batch lewat soft delete.
 */

export const IMPORT_SOURCE_PREFIX = "import:";

/** Penanda `sumber_data` untuk izin milik batch impor tertentu. */
export function importSourceTag(importId: number): string {
  return `${IMPORT_SOURCE_PREFIX}${importId}`;
}

/** Nilai mentah di galat dipotong supaya satu sel raksasa tidak membengkakkan database. */
export const MAX_RAW_VALUE_LENGTH = 500;

/** Baris galat per chunk: 4 parameter per baris + 1, jauh di bawah batas variabel SQLite. */
const ERROR_CHUNK_SIZE = 100;

export interface ImportRow {
  id: number;
  filename: string;
  total_rows: number;
  success_count: number;
  fail_count: number;
  imported_by: number | null;
  imported_at: string;
}

export interface ImportErrorInput {
  rowNumber: number;
  columnName: string | null;
  message: string;
  rawValue: string | null;
}

export interface ImportErrorRow {
  id: number;
  import_id: number;
  row_number: number;
  column_name: string | null;
  error_message: string;
  raw_value: string | null;
}

export function truncateRawValue(value: string | null): string | null {
  if (value === null) return null;
  return value.length > MAX_RAW_VALUE_LENGTH ? value.slice(0, MAX_RAW_VALUE_LENGTH) : value;
}

export async function createImport(params: {
  filename: string;
  totalRows: number;
  importedBy: number;
}): Promise<number> {
  const db = await getDb();
  const result = await db.execute(
    `INSERT INTO imports (filename, total_rows, imported_by, imported_at)
     VALUES ($1, $2, $3, datetime('now'))`,
    [params.filename, params.totalRows, params.importedBy]
  );
  return result.lastInsertId as number;
}

/** Menyimpan galat per baris. Dipecah per chunk; setiap chunk satu pernyataan (atomik). */
export async function insertImportErrors(importId: number, errors: ImportErrorInput[]): Promise<void> {
  if (errors.length === 0) return;
  const db = await getDb();
  for (let start = 0; start < errors.length; start += ERROR_CHUNK_SIZE) {
    const chunk = errors.slice(start, start + ERROR_CHUNK_SIZE);
    const params: unknown[] = [importId];
    const tuples = chunk.map((error) => {
      const first = params.length + 1;
      params.push(error.rowNumber, error.columnName, error.message, truncateRawValue(error.rawValue));
      return `($1, $${first}, $${first + 1}, $${first + 2}, $${first + 3})`;
    });
    await db.execute(
      `INSERT INTO import_errors (import_id, row_number, column_name, error_message, raw_value)
       VALUES ${tuples.join(", ")}`,
      params
    );
  }
}

export async function finalizeImport(
  importId: number,
  counts: { successCount: number; failCount: number }
): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE imports SET success_count = $1, fail_count = $2 WHERE id = $3", [
    counts.successCount,
    counts.failCount,
    importId,
  ]);
}

export async function getImportById(importId: number): Promise<ImportRow | null> {
  const db = await getDb();
  const rows = await db.select<ImportRow[]>(
    `SELECT id, filename, total_rows, success_count, fail_count, imported_by, imported_at
     FROM imports WHERE id = $1`,
    [importId]
  );
  return rows[0] ?? null;
}

/** Riwayat impor, terbaru dulu. */
export async function listImports(limit: number): Promise<ImportRow[]> {
  const db = await getDb();
  const safeLimit = Math.min(200, Math.max(1, Math.trunc(limit)));
  return db.select<ImportRow[]>(
    `SELECT id, filename, total_rows, success_count, fail_count, imported_by, imported_at
     FROM imports ORDER BY id DESC LIMIT $1`,
    [safeLimit]
  );
}

export async function listImportErrors(importId: number): Promise<ImportErrorRow[]> {
  const db = await getDb();
  return db.select<ImportErrorRow[]>(
    `SELECT id, import_id, row_number, column_name, error_message, raw_value
     FROM import_errors WHERE import_id = $1 ORDER BY row_number, id`,
    [importId]
  );
}

/** Jumlah izin batch ini yang masih aktif (belum dibatalkan). */
export async function countActiveRecordsOfImport(importId: number): Promise<number> {
  const db = await getDb();
  const rows = await db.select<{ total: number }[]>(
    "SELECT COUNT(*) AS total FROM permit_records WHERE sumber_data = $1 AND deleted_at IS NULL",
    [importSourceTag(importId)]
  );
  return rows[0]?.total ?? 0;
}

/**
 * Membatalkan batch: soft delete semua izin yang masih aktif milik batch ini. Satu pernyataan,
 * jadi atomik. Mengembalikan jumlah izin yang dibatalkan. Aman dijalankan ulang (hasil 0).
 */
export async function softDeleteRecordsOfImport(importId: number, updatedBy: number): Promise<number> {
  const db = await getDb();
  const result = await db.execute(
    `UPDATE permit_records
     SET deleted_at = datetime('now'), updated_at = datetime('now'), updated_by = $2
     WHERE sumber_data = $1 AND deleted_at IS NULL`,
    [importSourceTag(importId), updatedBy]
  );
  return result.rowsAffected;
}