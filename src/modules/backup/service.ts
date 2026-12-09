import { invoke } from "@tauri-apps/api/core";
import { assertCan } from "../../lib/permissions";
import { logAudit } from "../../lib/audit";
import { getStorageSettings } from "../storage-settings/service";
import type { AuthUser } from "../auth/types";
import * as repo from "./repository";
import type {
  BackupInspection,
  BackupRecordRow,
  BackupResult,
  BackupType,
  RestoreResult,
} from "./types";

export async function getBackupHistory(actor: AuthUser): Promise<BackupRecordRow[]> {
  assertCan(actor.role, "backup:manage");
  return repo.listBackupRecords();
}

export async function createBackup(
  actor: AuthUser,
  backupType: BackupType,
  outputPath: string
): Promise<BackupResult> {
  assertCan(actor.role, "backup:manage");
  if (!outputPath.trim()) throw new Error("Lokasi file backup wajib dipilih.");

  const settings = await getStorageSettings();
  if (backupType === "full" && !settings?.storageRoot) {
    throw new Error("Lokasi penyimpanan arsip belum diset untuk backup penuh.");
  }

  await repo.flushDatabaseForBackup();

  const result = await invoke<BackupResult>("create_backup_archive", {
    backupType,
    storageRoot: settings?.storageRoot ?? null,
    outputPath,
  });

  const recordId = await repo.insertBackupRecord({
    backupType,
    filePath: result.file_path,
    sizeBytes: result.size_bytes,
    createdBy: actor.id,
    checksum: result.checksum,
  });

  await logAudit({
    userId: actor.id,
    action: "BACKUP",
    entity: "backup_records",
    recordId,
    oldValue: null,
    newValue: {
      backupType,
      filePath: result.file_path,
      sizeBytes: result.size_bytes,
      checksum: result.checksum,
    },
  });

  return result;
}

export async function inspectBackupFile(
  actor: AuthUser,
  backupPath: string
): Promise<BackupInspection> {
  assertCan(actor.role, "backup:manage");
  if (!backupPath.trim()) throw new Error("File backup wajib dipilih.");
  return invoke<BackupInspection>("inspect_backup_archive", { backupPath });
}

export async function restoreFromBackup(
  actor: AuthUser,
  backupPath: string
): Promise<RestoreResult> {
  assertCan(actor.role, "backup:manage");
  if (!backupPath.trim()) throw new Error("File backup wajib dipilih.");

  const settings = await getStorageSettings();
  await repo.closeDatabaseForRestore();

  const result = await invoke<RestoreResult>("restore_backup_archive", {
    backupPath,
    storageRoot: settings?.storageRoot ?? null,
    autoBackupDir: settings?.backupRoot ?? null,
  });

  // Catat audit ke database hasil restore (bila koneksi masih aktif) sebagai jejak tambahan.
  try {
    await logAudit({
      userId: actor.id,
      action: "RESTORE",
      entity: "backup_records",
      recordId: null,
      oldValue: { autoBackupPath: result.auto_backup_path },
      newValue: {
        restoredFrom: backupPath,
        restoredType: result.restored_type,
        restoredArchiveFiles: result.restored_archive_files,
      },
    });
  } catch {
    // Jika file DB baru menggantikan handle aktif, audit restore tetap tercatat di ringkasan UI.
  }

  return result;
}
