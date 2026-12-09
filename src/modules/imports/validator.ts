import type { CustomFieldDefinition, CustomFieldOption } from "../custom-fields/types";
import type { PermitStatus } from "../permit-status/types";
import type { PermitType } from "../permit-types/types";
import type { ImportErrorInput } from "./repository";
import type { ParsedRow } from "./parser";

export type CoreImportField =
  | "permit_type"
  | "nomor_izin"
  | "nama_pemohon"
  | "nama_usaha"
  | "tanggal_dokumen"
  | "tanggal_terbit"
  | "tanggal_mulai_berlaku"
  | "tanggal_berakhir"
  | "status"
  | "keterangan";

export type ImportTargetKey = CoreImportField | `cf:${number}` | "";

export interface ValidatedCustomFieldValue {
  definitionId: number;
  fieldType: CustomFieldDefinition["field_type"];
  rawValue: string | boolean | null;
}

export interface ValidatedImportRow {
  rowNumber: number;
  permitTypeId: number;
  nomorIzin: string;
  namaPemohon: string;
  namaUsaha: string | null;
  tanggalDokumen: string | null;
  tanggalTerbit: string | null;
  tanggalMulaiBerlaku: string | null;
  tanggalBerakhir: string | null;
  statusId: number;
  keterangan: string | null;
  customValues: ValidatedCustomFieldValue[];
}

export interface ValidateImportContext {
  /** Peta header kolom di file -> target field (atau "" jika diabaikan). */
  mapping: Record<string, ImportTargetKey>;
  permitTypes: PermitType[];
  statuses: PermitStatus[];
  defaultPermitTypeId?: number | null;
  defaultStatusId?: number | null;
  customFieldsByPermitType: Map<number, CustomFieldDefinition[]>;
  optionsByFieldId: Map<number, CustomFieldOption[]>;
}

export interface ValidateImportResult {
  validRows: ValidatedImportRow[];
  errors: ImportErrorInput[];
}

const CORE_ALIASES: Record<CoreImportField, string[]> = {
  permit_type: ["jenisizin", "kodejenisizin", "jenisperizinan", "permittype"],
  nomor_izin: ["nomorizin", "noizin", "nomorsurat"],
  nama_pemohon: ["namapemohon", "pemohon", "namainstansi", "instansi"],
  nama_usaha: ["namausaha", "usaha", "perusahaan"],
  tanggal_dokumen: ["tanggaldokumen", "tgldokumen"],
  tanggal_terbit: ["tanggalterbit", "tglterbit"],
  tanggal_mulai_berlaku: ["tanggalmulaiberlaku", "tglmulaiberlaku", "mulaiberlaku"],
  tanggal_berakhir: ["tanggalberakhir", "tglberakhir", "masaberlaku"],
  status: ["status", "statusizin", "kodestatus"],
  keterangan: ["keterangan", "catatan", "notes"],
};

function normalizeKey(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function suggestColumnMapping(
  headers: string[],
  customFields: CustomFieldDefinition[] = []
): Record<string, ImportTargetKey> {
  const result: Record<string, ImportTargetKey> = {};
  const usedTargets = new Set<string>();

  for (const header of headers) {
    const norm = normalizeKey(header);
    let matched: ImportTargetKey = "";

    for (const [field, aliases] of Object.entries(CORE_ALIASES) as [CoreImportField, string[]][]) {
      if (aliases.includes(norm) && !usedTargets.has(field)) {
        matched = field;
        break;
      }
    }

    if (!matched) {
      const cf = customFields.find(
        (def) =>
          (normalizeKey(def.field_key) === norm || normalizeKey(def.label) === norm) &&
          !usedTargets.has(`cf:${def.id}`)
      );
      if (cf) matched = `cf:${cf.id}`;
    }

    if (matched) usedTargets.add(matched);
    result[header] = matched;
  }

  return result;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DMY_DATE = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/;

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Menormalkan string tanggal ke YYYY-MM-DD (menerima YYYY-MM-DD dan DD/MM/YYYY atau DD-MM-YYYY).
 * Mengembalikan undefined bila format/kalender tidak sah, dan null bila kosong.
 */
export function normalizeImportDate(raw: string): string | null | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const iso = ISO_DATE.exec(trimmed);
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]);
    const d = Number(iso[3]);
    return isValidCalendarDate(y, m, d) ? `${y}-${pad2(m)}-${pad2(d)}` : undefined;
  }

  const dmy = DMY_DATE.exec(trimmed);
  if (dmy) {
    const d = Number(dmy[1]);
    const m = Number(dmy[2]);
    const y = Number(dmy[3]);
    return isValidCalendarDate(y, m, d) ? `${y}-${pad2(m)}-${pad2(d)}` : undefined;
  }

  return undefined;
}

function parseBooleanCell(raw: string): boolean | undefined {
  const norm = raw.trim().toLowerCase();
  if (["ya", "yes", "true", "1", "benar"].includes(norm)) return true;
  if (["tidak", "no", "false", "0", "salah"].includes(norm)) return false;
  return undefined;
}

export function validateImportRows(
  rows: ParsedRow[],
  context: ValidateImportContext
): ValidateImportResult {
  const validRows: ValidatedImportRow[] = [];
  const errors: ImportErrorInput[] = [];

  // Balik peta: targetKey -> header kolom sumber pertama
  const targetToHeader = new Map<string, string>();
  for (const [header, target] of Object.entries(context.mapping)) {
    if (target && !targetToHeader.has(target)) {
      targetToHeader.set(target, header);
    }
  }

  const readField = (row: ParsedRow, target: string): string => {
    const header = targetToHeader.get(target);
    return header ? (row.cells[header] ?? "").trim() : "";
  };

  for (const row of rows) {
    const pushError = (target: string, message: string, rawValue: string | null) => {
      errors.push({
        rowNumber: row.rowNumber,
        columnName: targetToHeader.get(target) ?? target,
        message,
        rawValue,
      });
    };

    // 1. Jenis Izin
    const rawPermitType = readField(row, "permit_type");
    let permitTypeId: number | null = context.defaultPermitTypeId ?? null;
    if (rawPermitType) {
      const lower = rawPermitType.toLowerCase();
      const found = context.permitTypes.find(
        (pt) => pt.code.toLowerCase() === lower || pt.name.toLowerCase() === lower
      );
      if (!found) {
        pushError("permit_type", `Jenis izin "${rawPermitType}" tidak ditemukan`, rawPermitType);
        continue;
      }
      permitTypeId = found.id;
    }
    if (!permitTypeId) {
      pushError("permit_type", "Jenis izin wajib diisi atau dipilih default-nya", rawPermitType || null);
      continue;
    }

    // 2. Nomor Izin & Nama Pemohon
    const nomorIzin = readField(row, "nomor_izin");
    if (!nomorIzin) {
      pushError("nomor_izin", "Nomor izin wajib diisi", null);
      continue;
    }
    const namaPemohon = readField(row, "nama_pemohon");
    if (!namaPemohon) {
      pushError("nama_pemohon", "Nama pemohon/instansi wajib diisi", null);
      continue;
    }

    // 3. Status
    const rawStatus = readField(row, "status");
    let statusId: number | null = context.defaultStatusId ?? null;
    if (rawStatus) {
      const lower = rawStatus.toLowerCase();
      const found = context.statuses.find(
        (s) => s.code.toLowerCase() === lower || s.label.toLowerCase() === lower
      );
      if (!found) {
        pushError("status", `Status "${rawStatus}" tidak dikenal`, rawStatus);
        continue;
      }
      statusId = found.id;
    }
    if (!statusId) {
      pushError("status", "Status izin wajib diisi atau dipilih default-nya", rawStatus || null);
      continue;
    }

    // 4. Tanggal-tanggal inti
    const dateTargets: CoreImportField[] = [
      "tanggal_dokumen",
      "tanggal_terbit",
      "tanggal_mulai_berlaku",
      "tanggal_berakhir",
    ];
    const parsedDates: Partial<Record<CoreImportField, string | null>> = {};
    let dateInvalid = false;

    for (const dt of dateTargets) {
      const raw = readField(row, dt);
      const normalized = normalizeImportDate(raw);
      if (normalized === undefined) {
        pushError(dt, `Format tanggal "${raw}" tidak valid (gunakan YYYY-MM-DD atau DD/MM/YYYY)`, raw);
        dateInvalid = true;
        break;
      }
      parsedDates[dt] = normalized;
    }
    if (dateInvalid) continue;

    if (
      parsedDates.tanggal_terbit &&
      parsedDates.tanggal_berakhir &&
      parsedDates.tanggal_berakhir < parsedDates.tanggal_terbit
    ) {
      pushError("tanggal_berakhir", "Tanggal berakhir tidak boleh sebelum tanggal terbit", readField(row, "tanggal_berakhir"));
      continue;
    }

    // 5. Custom Fields sesuai jenis izin
    const defs = context.customFieldsByPermitType.get(permitTypeId) ?? [];
    const customValues: ValidatedCustomFieldValue[] = [];
    let customInvalid = false;

    for (const def of defs) {
      const targetKey = `cf:${def.id}`;
      const raw = readField(row, targetKey);
      if (def.is_required && !raw) {
        pushError(targetKey, `Field wajib "${def.label}" kosong`, null);
        customInvalid = true;
        break;
      }
      if (!raw) continue;

      if (def.field_type === "integer") {
        const num = Number(raw);
        if (!Number.isInteger(num)) {
          pushError(targetKey, `"${def.label}" harus berupa angka bulat`, raw);
          customInvalid = true;
          break;
        }
        customValues.push({ definitionId: def.id, fieldType: def.field_type, rawValue: String(num) });
      } else if (def.field_type === "decimal") {
        const num = Number(raw.replace(",", "."));
        if (Number.isNaN(num)) {
          pushError(targetKey, `"${def.label}" harus berupa angka`, raw);
          customInvalid = true;
          break;
        }
        customValues.push({ definitionId: def.id, fieldType: def.field_type, rawValue: String(num) });
      } else if (def.field_type === "date") {
        const normDate = normalizeImportDate(raw);
        if (!normDate) {
          pushError(targetKey, `"${def.label}" harus berupa tanggal valid`, raw);
          customInvalid = true;
          break;
        }
        customValues.push({ definitionId: def.id, fieldType: def.field_type, rawValue: normDate });
      } else if (def.field_type === "boolean") {
        const boolVal = parseBooleanCell(raw);
        if (boolVal === undefined) {
          pushError(targetKey, `"${def.label}" harus bernilai Ya/Tidak atau 1/0`, raw);
          customInvalid = true;
          break;
        }
        customValues.push({ definitionId: def.id, fieldType: def.field_type, rawValue: boolVal });
      } else if (def.field_type === "select") {
        const opts = context.optionsByFieldId.get(def.id) ?? [];
        const found = opts.find(
          (o) => o.value.toLowerCase() === raw.toLowerCase() || o.label.toLowerCase() === raw.toLowerCase()
        );
        if (opts.length > 0 && !found) {
          pushError(targetKey, `Opsi "${raw}" tidak tersedia pada "${def.label}"`, raw);
          customInvalid = true;
          break;
        }
        customValues.push({
          definitionId: def.id,
          fieldType: def.field_type,
          rawValue: found ? found.value : raw,
        });
      } else if (def.field_type === "multiselect") {
        const opts = context.optionsByFieldId.get(def.id) ?? [];
        const parts = raw.split(/[;,]/).map((s) => s.trim()).filter(Boolean);
        const mapped: string[] = [];
        let optError = false;
        for (const part of parts) {
          const found = opts.find(
            (o) => o.value.toLowerCase() === part.toLowerCase() || o.label.toLowerCase() === part.toLowerCase()
          );
          if (opts.length > 0 && !found) {
            pushError(targetKey, `Opsi "${part}" tidak tersedia pada "${def.label}"`, raw);
            optError = true;
            break;
          }
          mapped.push(found ? found.value : part);
        }
        if (optError) {
          customInvalid = true;
          break;
        }
        customValues.push({
          definitionId: def.id,
          fieldType: def.field_type,
          rawValue: JSON.stringify(mapped),
        });
      } else {
        customValues.push({ definitionId: def.id, fieldType: def.field_type, rawValue: raw });
      }
    }

    if (customInvalid) continue;

    validRows.push({
      rowNumber: row.rowNumber,
      permitTypeId,
      nomorIzin,
      namaPemohon,
      namaUsaha: readField(row, "nama_usaha") || null,
      tanggalDokumen: parsedDates.tanggal_dokumen ?? null,
      tanggalTerbit: parsedDates.tanggal_terbit ?? null,
      tanggalMulaiBerlaku: parsedDates.tanggal_mulai_berlaku ?? null,
      tanggalBerakhir: parsedDates.tanggal_berakhir ?? null,
      statusId,
      keterangan: readField(row, "keterangan") || null,
      customValues,
    });
  }

  return { validRows, errors };
}
