import { getDb } from "../../database/db";
import type { ExportFormat, ExportRecordRow } from "./types";

export async function recordExport(params: {
  exportType: ExportFormat;
  filterSnapshot: string | null;
  exportedBy: number;
  filePath: string;
}): Promise<number> {
  const db = await getDb();
  const result = await db.execute(
    `INSERT INTO exports (export_type, filter_snapshot, exported_by, exported_at, file_path)
     VALUES ($1, $2, $3, datetime('now'), $4)`,
    [params.exportType, params.filterSnapshot, params.exportedBy, params.filePath]
  );
  return result.lastInsertId as number;
}

export async function listRecentExports(limit = 20): Promise<ExportRecordRow[]> {
  const db = await getDb();
  const safeLimit = Math.min(100, Math.max(1, Math.trunc(limit)));
  return db.select<ExportRecordRow[]>(
    `SELECT id, export_type, filter_snapshot, exported_by, exported_at, file_path
     FROM exports ORDER BY id DESC LIMIT $1`,
    [safeLimit]
  );
}
