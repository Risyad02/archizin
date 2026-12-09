export type ExportFormat = "excel" | "csv" | "pdf";

export interface ExportRecordRow {
  id: number;
  export_type: ExportFormat;
  filter_snapshot: string | null;
  exported_by: number | null;
  exported_at: string;
  file_path: string | null;
}
