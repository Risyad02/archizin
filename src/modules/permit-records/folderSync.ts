import { getStorageSettings, getActiveFolderTemplate } from "../storage-settings/service";
import {
  resolveFolderPattern,
  buildFolderPath,
  ensureFolderExists,
  renameFolder,
  type FolderPatternData,
} from "../../lib/filesystem";
import { logSystemError, logSystemWarn } from "../../lib/logger";

export interface PermitFolderIdentity {
  permitTypeCode: string;
  nomorIzin: string;
  namaPemohon: string;
  tanggalTerbit: string | null;
}

/** Tahun berjalan dipakai sbg fallback kalau tanggalTerbit kosong (keputusan yang sudah dikonfirmasi). */
function resolveTahun(tanggalTerbit: string | null): number {
  if (tanggalTerbit) {
    const year = Number(tanggalTerbit.slice(0, 4));
    if (!Number.isNaN(year)) return year;
  }
  return new Date().getFullYear();
}

async function resolveTargetPathOrThrow(identity: PermitFolderIdentity): Promise<string> {
  const settings = await getStorageSettings();
  if (!settings?.storageRoot) {
    throw new Error("Lokasi penyimpanan arsip belum diset. Selesaikan wizard Setup Lokasi Penyimpanan dulu.");
  }

  const template = await getActiveFolderTemplate();
  if (!template) {
    throw new Error("Template folder belum tersedia. Hubungi admin untuk memeriksa pengaturan folder.");
  }

  const data: FolderPatternData = {
    kodeJenisIzin: identity.permitTypeCode,
    tahun: resolveTahun(identity.tanggalTerbit),
    nomorIzin: identity.nomorIzin,
    namaPemohon: identity.namaPemohon,
  };

  const segments = resolveFolderPattern(template.pattern, data);
  return buildFolderPath(settings.storageRoot, segments);
}

async function resolveTargetPath(identity: PermitFolderIdentity): Promise<string | null> {
  try {
    return await resolveTargetPathOrThrow(identity);
  } catch (err) {
    // Perbaikan U-09 + Tahap 2.1: error non-blocking dicatat ke console dan system log file.
    void logSystemWarn(
      "folderSync",
      `Folder belum bisa ditentukan: ${err instanceof Error ? err.message : String(err)}`
    );
    return null;
  }
}

/**
 * Dipanggil setelah createPermitRecordCore sukses. Membuat folder fisik.
 * Mengembalikan null (BUKAN melempar error) kalau storage/template belum siap
 * atau operasi filesystem gagal — supaya pembuatan data izin tidak pernah gagal
 * gara-gara masalah folder (lihat catatan di awal jawaban ini).
 */
export async function ensurePermitFolder(
  identity: PermitFolderIdentity
): Promise<string | null> {
  try {
    const folderPath = await resolveTargetPath(identity);
    if (!folderPath) return null;

    await ensureFolderExists(folderPath);
    return folderPath;
  } catch (err) {
    void logSystemError("folderSync", `Gagal membuat folder izin: ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}

export interface FolderRenamePlan {
  oldFolderPath: string;
  newFolderPath: string;
}

/**
 * Membandingkan folder LAMA (currentFolderPath, dari kolom lokasi_folder) vs folder
 * yang SEHARUSNYA berdasarkan data baru. TIDAK melakukan rename — hanya menyiapkan
 * data untuk dialog konfirmasi di UI. Return null kalau sudah sinkron ATAU kalau
 * belum pernah ada folder lama (lihat catatan keterbatasan di awal jawaban).
 */
export async function checkFolderRenameNeeded(
  currentFolderPath: string | null,
  newIdentity: PermitFolderIdentity
): Promise<FolderRenamePlan | null> {
  if (!currentFolderPath) return null;

  const newFolderPath = await resolveTargetPath(newIdentity);
  if (!newFolderPath || newFolderPath === currentFolderPath) return null;

  return { oldFolderPath: currentFolderPath, newFolderPath };
}

/** Eksekusi rename fisik SETELAH user konfirmasi lewat dialog UI. */
export async function applyFolderRename(plan: FolderRenamePlan): Promise<void> {
  await renameFolder(plan.oldFolderPath, plan.newFolderPath);
}

export async function createFolderNow(identity: PermitFolderIdentity): Promise<string> {
  const folderPath = await resolveTargetPathOrThrow(identity);
  await ensureFolderExists(folderPath);
  return folderPath;
}