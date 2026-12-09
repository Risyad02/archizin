import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { confirm } from "@tauri-apps/plugin-dialog";
import {
  getImportHistory,
  getImportErrorReport,
  undoImport,
} from "../service";
import type { ImportRow, ImportErrorRow } from "../repository";
import type { AuthUser } from "../../auth/types";

interface ImportHistoryPanelProps {
  actor: AuthUser;
}

export function ImportHistoryPanel({ actor }: ImportHistoryPanelProps) {
  const queryClient = useQueryClient();
  const [selectedImport, setSelectedImport] = useState<ImportRow | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [undoingId, setUndoingId] = useState<number | null>(null);

  const historyQuery = useQuery({
    queryKey: ["import-history", actor.id],
    queryFn: () => getImportHistory(actor),
  });

  const errorsQuery = useQuery<ImportErrorRow[]>({
    queryKey: ["import-errors", selectedImport?.id],
    queryFn: () => getImportErrorReport(actor, selectedImport!.id),
    enabled: selectedImport !== null,
  });

  async function handleUndo(batch: ImportRow) {
    setActionError(null);
    setActionMessage(null);
    const ok = await confirm(
      `Batalkan batch impor "${batch.filename}"? Semua data izin aktif dari batch ini akan di-soft delete.`,
      { title: "Batalkan Batch Impor", kind: "warning" }
    );
    if (!ok) return;

    setUndoingId(batch.id);
    try {
      const cancelled = await undoImport(actor, batch.id);
      setActionMessage(`Batch #${batch.id} dibatalkan (${cancelled} data izin dihapus).`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["import-history"] }),
        queryClient.invalidateQueries({ queryKey: ["permit-records"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
        queryClient.invalidateQueries({ queryKey: ["rekap"] }),
      ]);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Gagal membatalkan batch impor");
    } finally {
      setUndoingId(null);
    }
  }

  return (
    <section className="panel space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="section-title mb-0">Riwayat Impor</h2>
        <button
          type="button"
          className="btn-secondary btn-sm"
          onClick={() => void historyQuery.refetch()}
        >
          Muat Ulang
        </button>
      </div>

      {actionError && (
        <p role="alert" className="text-sm text-danger">
          {actionError}
        </p>
      )}
      {actionMessage && (
        <p className="text-sm text-accent-strong">{actionMessage}</p>
      )}

      {historyQuery.isLoading ? (
        <p className="text-sm text-ink-muted">Memuat riwayat impor...</p>
      ) : historyQuery.isError ? (
        <p role="alert" className="text-sm text-danger">
          {historyQuery.error instanceof Error
            ? historyQuery.error.message
            : "Gagal memuat riwayat impor"}
        </p>
      ) : !historyQuery.data || historyQuery.data.length === 0 ? (
        <p className="text-sm text-ink-muted">Belum ada riwayat impor.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-ink-muted">
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Berkas</th>
                <th className="py-2 pr-3">Total</th>
                <th className="py-2 pr-3">Berhasil</th>
                <th className="py-2 pr-3">Gagal</th>
                <th className="py-2 pr-3">Waktu</th>
                <th className="py-2">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {historyQuery.data.map((batch) => {
                const incomplete = batch.success_count + batch.fail_count < batch.total_rows;
                return (
                  <tr key={batch.id} className="border-b border-line/60">
                    <td className="py-2 pr-3 data-code">#{batch.id}</td>
                    <td className="py-2 pr-3 font-medium">
                      {batch.filename}
                      {incomplete && (
                        <span className="ml-2 text-xs text-danger">(belum selesai)</span>
                      )}
                    </td>
                    <td className="py-2 pr-3">{batch.total_rows}</td>
                    <td className="py-2 pr-3">{batch.success_count}</td>
                    <td className="py-2 pr-3">{batch.fail_count}</td>
                    <td className="py-2 pr-3 text-ink-muted">{batch.imported_at}</td>
                    <td className="py-2">
                      <div className="flex flex-wrap gap-2">
                        {batch.fail_count > 0 && (
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            onClick={() =>
                              setSelectedImport((prev) => (prev?.id === batch.id ? null : batch))
                            }
                          >
                            {selectedImport?.id === batch.id ? "Tutup Galat" : "Lihat Galat"}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-danger btn-sm"
                          disabled={undoingId === batch.id}
                          onClick={() => void handleUndo(batch)}
                        >
                          {undoingId === batch.id ? "Membatalkan..." : "Batalkan Batch"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selectedImport && (
        <div className="rounded border border-line bg-paper p-3 space-y-2">
          <h3 className="text-sm font-semibold">
            Laporan Galat Batch #{selectedImport.id} ({selectedImport.filename})
          </h3>
          {errorsQuery.isLoading ? (
            <p className="text-xs text-ink-muted">Memuat detail galat...</p>
          ) : errorsQuery.isError ? (
            <p role="alert" className="text-xs text-danger">
              Gagal memuat detail galat.
            </p>
          ) : !errorsQuery.data || errorsQuery.data.length === 0 ? (
            <p className="text-xs text-ink-muted">Tidak ada rincian galat tersimpan.</p>
          ) : (
            <ul className="max-h-60 space-y-1 overflow-y-auto text-xs">
              {errorsQuery.data.map((err) => (
                <li key={err.id} className="border-b border-line/40 py-1">
                  <span className="font-medium">Baris {err.row_number}</span>
                  {err.column_name ? ` [${err.column_name}]` : ""}: {err.error_message}
                  {err.raw_value ? ` (nilai: "${err.raw_value}")` : ""}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
