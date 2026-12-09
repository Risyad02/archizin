import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { confirm, open, save } from "@tauri-apps/plugin-dialog";
import { useAuthStore } from "../../../store/authStore";
import {
  createBackup,
  getBackupHistory,
  inspectBackupFile,
  restoreFromBackup,
} from "../service";
import type { BackupInspection, BackupType, RestoreResult } from "../types";

const BACKUP_TYPE_LABELS: Record<BackupType, { title: string; desc: string }> = {
  db_only: {
    title: "Database Saja",
    desc: "Hanya file archizin.db (cepat, ukuran kecil).",
  },
  db_config: {
    title: "Database + Konfigurasi",
    desc: "archizin.db beserta manifest metadata & konfigurasi penyimpanan.",
  },
  full: {
    title: "Backup Penuh (Database + Arsip Dokumen)",
    desc: "archizin.db, konfigurasi, dan seluruh folder arsip dokumen fisik.",
  },
};

function formatBytes(bytes: number | null): string {
  if (bytes === null) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function BackupPage() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const queryClient = useQueryClient();

  const [backupType, setBackupType] = useState<BackupType>("db_config");
  const [creating, setCreating] = useState(false);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);

  const [restorePath, setRestorePath] = useState<string>("");
  const [inspection, setInspection] = useState<BackupInspection | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreResult, setRestoreResult] = useState<RestoreResult | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const historyQuery = useQuery({
    queryKey: ["backup-history", currentUser?.id],
    queryFn: () => getBackupHistory(currentUser!),
    enabled: Boolean(currentUser),
  });

  if (!currentUser) return null;

  async function handleCreateBackup() {
    if (!currentUser) return;
    setBackupError(null);
    setBackupMessage(null);
    const stamp = new Date().toISOString().slice(0, 10);
    const targetPath = await save({
      defaultPath: `archizin-backup-${backupType}-${stamp}.zip`,
      filters: [{ name: "Arsip Backup ArchIzin", extensions: ["zip"] }],
    });
    if (!targetPath) return;

    setCreating(true);
    try {
      const res = await createBackup(currentUser, backupType, targetPath);
      setBackupMessage(
        `Backup tersimpan ke ${res.file_path} (${formatBytes(res.size_bytes)}, SHA-256: ${res.checksum.slice(0, 12)}...).`
      );
      await queryClient.invalidateQueries({ queryKey: ["backup-history"] });
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : "Gagal membuat backup");
    } finally {
      setCreating(false);
    }
  }

  async function handleChooseRestoreFile() {
    if (!currentUser) return;
    setRestoreError(null);
    setRestoreResult(null);
    setInspection(null);

    const selected = await open({
      multiple: false,
      filters: [{ name: "Arsip Backup ArchIzin", extensions: ["zip"] }],
    });
    if (!selected || typeof selected !== "string") return;

    setRestorePath(selected);
    setInspecting(true);
    try {
      const info = await inspectBackupFile(currentUser, selected);
      setInspection(info);
    } catch (err) {
      setRestoreError(err instanceof Error ? err.message : "File backup tidak valid");
    } finally {
      setInspecting(false);
    }
  }

  async function handleRestore() {
    if (!currentUser || !restorePath || !inspection) return;
    setRestoreError(null);
    const ok = await confirm(
      `Pulihkan data dari "${restorePath}"? Sistem akan membuat auto-backup kondisi saat ini terlebih dahulu sebelum menimpa database.`,
      { title: "Konfirmasi Restore Backup", kind: "warning" }
    );
    if (!ok) return;

    setRestoring(true);
    try {
      const res = await restoreFromBackup(currentUser, restorePath);
      setRestoreResult(res);
    } catch (err) {
      setRestoreError(err instanceof Error ? err.message : "Gagal memulihkan backup");
    } finally {
      setRestoring(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Backup & Restore</h1>
        <p className="text-sm text-ink-muted">
          Cadangkan database dan arsip dokumen secara berkala. Restore selalu membuat cadangan otomatis sebelum menimpa data.
        </p>
      </header>

      <section className="panel space-y-4">
        <h2 className="section-title mb-0">Buat Backup Baru</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {(Object.keys(BACKUP_TYPE_LABELS) as BackupType[]).map((type) => (
            <label
              key={type}
              className={`cursor-pointer rounded border p-3 ${
                backupType === type ? "border-accent bg-accent-soft" : "border-line bg-paper"
              }`}
            >
              <div className="flex items-center gap-2">
                <input
                  type="radio"
                  name="backupType"
                  checked={backupType === type}
                  onChange={() => setBackupType(type)}
                />
                <span className="text-sm font-medium">{BACKUP_TYPE_LABELS[type].title}</span>
              </div>
              <p className="mt-1 text-xs text-ink-muted">{BACKUP_TYPE_LABELS[type].desc}</p>
            </label>
          ))}
        </div>

        <button
          type="button"
          className="btn-primary"
          disabled={creating}
          onClick={() => void handleCreateBackup()}
        >
          {creating ? "Membuat Backup..." : "Buat Backup Sekarang"}
        </button>

        {backupMessage && <p className="text-sm text-accent-strong">{backupMessage}</p>}
        {backupError && (
          <p role="alert" className="text-sm text-danger">
            {backupError}
          </p>
        )}
      </section>

      <section className="panel space-y-4">
        <h2 className="section-title mb-0">Restore dari File Backup</h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn-secondary"
            disabled={inspecting || restoring}
            onClick={() => void handleChooseRestoreFile()}
          >
            {inspecting ? "Memeriksa File..." : "Pilih File Backup (.zip)"}
          </button>
          {restorePath && <span className="data-code text-xs text-ink-muted">{restorePath}</span>}
        </div>

        {inspection && (
          <div className="rounded border border-line bg-paper p-4 text-sm space-y-2">
            <p className="font-medium">File Backup Terverifikasi</p>
            <p className="text-xs text-ink-muted">
              Tipe: {inspection.backup_type} · Ukuran: {formatBytes(inspection.size_bytes)} · File
              arsip: {inspection.archive_file_count} · SHA-256:{" "}
              <span className="data-code">{inspection.checksum.slice(0, 16)}...</span>
            </p>
            <button
              type="button"
              className="btn-danger"
              disabled={restoring}
              onClick={() => void handleRestore()}
            >
              {restoring ? "Memulihkan..." : "Pulihkan Data Sekarang"}
            </button>
          </div>
        )}

        {restoreError && (
          <p role="alert" className="text-sm text-danger">
            {restoreError}
          </p>
        )}

        {restoreResult && (
          <div className="rounded border border-accent bg-accent-soft p-4 text-sm space-y-1">
            <p className="font-semibold text-accent-strong">Restore Berhasil</p>
            <p>
              Tipe: {restoreResult.restored_type} · File arsip dipulihkan:{" "}
              {restoreResult.restored_archive_files}
            </p>
            {restoreResult.auto_backup_path && (
              <p className="text-xs text-ink-muted">
                Auto-backup sebelum restore: <span className="data-code">{restoreResult.auto_backup_path}</span>
              </p>
            )}
            <p className="font-medium text-danger">
              Penting: Tutup dan buka kembali aplikasi ArchIzin agar koneksi database memuat ulang seluruh data hasil restore.
            </p>
          </div>
        )}
      </section>

      <section className="panel space-y-3">
        <h2 className="section-title mb-0">Riwayat Backup</h2>
        {historyQuery.isLoading ? (
          <p className="text-sm text-ink-muted">Memuat riwayat backup...</p>
        ) : historyQuery.isError ? (
          <p role="alert" className="text-sm text-danger">
            Gagal memuat riwayat backup.
          </p>
        ) : !historyQuery.data || historyQuery.data.length === 0 ? (
          <p className="text-sm text-ink-muted">Belum ada backup tercatat.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-ink-muted">
                  <th className="py-2 pr-3">Waktu</th>
                  <th className="py-2 pr-3">Tipe</th>
                  <th className="py-2 pr-3">Ukuran</th>
                  <th className="py-2 pr-3">Checksum</th>
                  <th className="py-2">Lokasi File</th>
                </tr>
              </thead>
              <tbody>
                {historyQuery.data.map((row) => (
                  <tr key={row.id} className="border-b border-line/60">
                    <td className="py-2 pr-3 text-ink-muted">{row.created_at}</td>
                    <td className="py-2 pr-3 font-medium">{row.backup_type}</td>
                    <td className="py-2 pr-3">{formatBytes(row.size_bytes)}</td>
                    <td className="py-2 pr-3 data-code text-xs">
                      {row.checksum ? `${row.checksum.slice(0, 12)}...` : "-"}
                    </td>
                    <td className="py-2 data-code text-xs">{row.file_path}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
