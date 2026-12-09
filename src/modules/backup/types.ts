export type BackupType = "db_only" | "db_config" | "full";

export interface BackupRecordRow {
  id: number;
  backup_type: BackupType;
  file_path: string;
  size_bytes: number | null;
  created_at: string;
  created_by: number | null;
  checksum: string | null;
}

export interface BackupResult {
  file_path: string;
  size_bytes: number;
  checksum: string;
}

export interface BackupInspection {
  backup_type: string;
  created_at_unix: number | null;
  storage_root: string | null;
  has_db: boolean;
  archive_file_count: number;
  checksum: string;
  size_bytes: number;
}

export interface RestoreResult {
  auto_backup_path: string | null;
  restored_type: string;
  restored_archive_files: number;
}
