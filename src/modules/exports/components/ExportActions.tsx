import { useState } from "react";
import { save } from "@tauri-apps/plugin-dialog";
import type { ExportFormat } from "../types";

interface ExportActionsProps {
  defaultBaseName: string;
  disabled?: boolean;
  onExport: (format: ExportFormat, targetPath: string) => Promise<void>;
}

const FORMAT_META: Record<
  ExportFormat,
  { label: string; ext: string; filterName: string }
> = {
  excel: { label: "Export Excel", ext: "xlsx", filterName: "Excel Workbook" },
  csv: { label: "Export CSV", ext: "csv", filterName: "CSV (Comma-Separated)" },
  pdf: { label: "Export PDF", ext: "pdf", filterName: "PDF Document" },
};

export function ExportActions({ defaultBaseName, disabled, onExport }: ExportActionsProps) {
  const [busyFormat, setBusyFormat] = useState<ExportFormat | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleClick(format: ExportFormat) {
    setError(null);
    setMessage(null);
    const meta = FORMAT_META[format];
    const targetPath = await save({
      defaultPath: `${defaultBaseName}.${meta.ext}`,
      filters: [{ name: meta.filterName, extensions: [meta.ext] }],
    });
    if (!targetPath) return;

    setBusyFormat(format);
    try {
      await onExport(format, targetPath);
      setMessage(`Berhasil disimpan ke ${targetPath}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengekspor data");
    } finally {
      setBusyFormat(null);
    }
  }

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap gap-2">
        {(["excel", "csv", "pdf"] as ExportFormat[]).map((fmt) => (
          <button
            key={fmt}
            type="button"
            className="btn-secondary btn-sm"
            disabled={disabled || busyFormat !== null}
            onClick={() => void handleClick(fmt)}
          >
            {busyFormat === fmt ? "Menyimpan..." : FORMAT_META[fmt].label}
          </button>
        ))}
      </div>
      {message && <p className="text-xs text-accent-strong">{message}</p>}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
