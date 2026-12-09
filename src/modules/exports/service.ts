import { writeFile } from "@tauri-apps/plugin-fs";
import { assertCan } from "../../lib/permissions";
import { logAudit } from "../../lib/audit";
import { grantFileScope } from "../../lib/filesystem";
import type { AuthUser } from "../auth/types";
import { listAllFilteredPermitRecords } from "../permit-records/repository";
import type { PermitRecordQuery } from "../permit-records/searchQuery";
import type { RekapTable } from "../rekap/crossTab";
import * as repo from "./repository";
import {
  buildPermitRecordsCsv,
  buildPermitRecordsExcel,
  buildPermitRecordsPdf,
  buildRekapCsv,
  buildRekapExcel,
  buildRekapPdf,
} from "./generators";
import type { ExportFormat } from "./types";

async function writeExportBytes(targetPath: string, bytes: Uint8Array): Promise<void> {
  await grantFileScope(targetPath);
  await writeFile(targetPath, bytes);
}

export async function exportPermitRecords(
  actor: AuthUser,
  format: ExportFormat,
  query: Omit<PermitRecordQuery, "page" | "pageSize">,
  targetPath: string
): Promise<number> {
  assertCan(actor.role, "record:export");
  if (!targetPath.trim()) throw new Error("Lokasi file tujuan wajib dipilih.");

  const records = await listAllFilteredPermitRecords(query);
  const subtitle = `Total ${records.length} data izin · Diekspor oleh ${actor.full_name ?? actor.username}`;

  let bytes: Uint8Array;
  if (format === "csv") {
    bytes = buildPermitRecordsCsv(records);
  } else if (format === "excel") {
    bytes = await buildPermitRecordsExcel(records);
  } else {
    bytes = buildPermitRecordsPdf(records, subtitle);
  }

  await writeExportBytes(targetPath, bytes);

  const exportId = await repo.recordExport({
    exportType: format,
    filterSnapshot: JSON.stringify({ scope: "permit_records", ...query }),
    exportedBy: actor.id,
    filePath: targetPath,
  });

  await logAudit({
    userId: actor.id,
    action: "EXPORT",
    entity: "exports",
    recordId: exportId,
    oldValue: null,
    newValue: { scope: "permit_records", format, rowCount: records.length },
  });

  return records.length;
}

export async function exportRekapTable(
  actor: AuthUser,
  format: ExportFormat,
  params: {
    table: RekapTable;
    groupHeading: string;
    title: string;
    subtitle: string;
    targetPath: string;
  }
): Promise<void> {
  assertCan(actor.role, "record:export");
  if (!params.targetPath.trim()) throw new Error("Lokasi file tujuan wajib dipilih.");

  let bytes: Uint8Array;
  if (format === "csv") {
    bytes = buildRekapCsv(params.table, params.groupHeading);
  } else if (format === "excel") {
    bytes = await buildRekapExcel(params.table, params.groupHeading);
  } else {
    bytes = buildRekapPdf(params.table, params.groupHeading, params.title, params.subtitle);
  }

  await writeExportBytes(params.targetPath, bytes);

  const exportId = await repo.recordExport({
    exportType: format,
    filterSnapshot: JSON.stringify({
      scope: "rekap",
      year: params.table.year,
      kind: params.table.kind,
    }),
    exportedBy: actor.id,
    filePath: params.targetPath,
  });

  await logAudit({
    userId: actor.id,
    action: "EXPORT",
    entity: "exports",
    recordId: exportId,
    oldValue: null,
    newValue: {
      scope: "rekap",
      format,
      year: params.table.year,
      grandTotal: params.table.grandTotal,
    },
  });
}
