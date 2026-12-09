import { getDb, closeDb } from "../../database/db";
import type { BackupRecordRow, BackupType } from "./types";

export async function flushDatabaseForBackup(): Promise<void> {
  const db = await getDb();
  // Memastikan halaman WAL tertulis ke archizin.db sebelum file disalin ke arsip backup.
  await db.select("PRAGMA wal_checkpoint(TRUNCATE)");
}

export async function closeDatabaseForRestore(): Promise<void> {
  await flushDatabaseForBackup();
  // Menutup connection pool sqlx agar file archizin.db tidak terkunci di Windows saat ditimpa.
  await closeDb();
}

export async function insertBackupRecord(params: {
  backupType: BackupType;
  filePath: string;
  sizeBytes: number;
  createdBy: number;
  checksum: string;
}): Promise<number> {
  const db = await getDb();
  const result = await db.execute(
    `INSERT INTO backup_records (backup_type, file_path, size_bytes, created_at, created_by, checksum)
     VALUES ($1, $2, $3, datetime('now'), $4, $5)`,
    [params.backupType, params.filePath, params.sizeBytes, params.createdBy, params.checksum]
  );
  return result.lastInsertId as number;
}

export async function listBackupRecords(limit = 50): Promise<BackupRecordRow[]> {
  const db = await getDb();
  const safeLimit = Math.min(200, Math.max(1, Math.trunc(limit)));
  return db.select<BackupRecordRow[]>(
    `SELECT id, backup_type, file_path, size_bytes, created_at, created_by, checksum
     FROM backup_records ORDER BY id DESC LIMIT $1`,
    [safeLimit]
  );
}
