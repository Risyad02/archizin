import { getDb } from "../../database/db";
import type { PermitRecord, CustomFieldValueRow } from "./types";
import {
  buildPermitRecordWhere,
  buildOrderBy,
  clampPage,
  clampPageSize,
  type PermitRecordQuery,
  type PermitRecordPage,
} from "./searchQuery";

const SELECT_PERMIT_RECORD = `
  SELECT
    pr.id, pr.permit_type_id, pt.name as permit_type_name, pt.code as permit_type_code,
    pr.nomor_izin, pr.nama_pemohon, pr.nama_usaha,
    pr.tanggal_dokumen, pr.tanggal_terbit, pr.tanggal_mulai_berlaku, pr.tanggal_berakhir,
    pr.status_id, ps.code as status_code, ps.label as status_label, ps.color as status_color,
    pr.tahun, pr.bulan, pr.keterangan, pr.sumber_data, pr.lokasi_folder
  FROM permit_records pr
  JOIN permit_types pt ON pt.id = pr.permit_type_id
  LEFT JOIN permit_status ps ON ps.id = pr.status_id
`;

export async function listPermitRecords(): Promise<PermitRecord[]> {
  const db = await getDb();
  return db.select<PermitRecord[]>(
    `${SELECT_PERMIT_RECORD} WHERE pr.deleted_at IS NULL ORDER BY pr.created_at DESC`
  );
}

export async function getPermitRecordById(id: number): Promise<PermitRecord | null> {
  const db = await getDb();
  const rows = await db.select<PermitRecord[]>(
    `${SELECT_PERMIT_RECORD} WHERE pr.id = $1 AND pr.deleted_at IS NULL`,
    [id]
  );
  return rows[0] ?? null;
}

export async function getCustomFieldValues(recordId: number): Promise<CustomFieldValueRow[]> {
  const db = await getDb();
  return db.select<CustomFieldValueRow[]>(
    `SELECT
       cfv.custom_field_definition_id, cfd.field_key, cfd.label, cfd.field_type,
       cfv.value_text, cfv.value_integer, cfv.value_decimal, cfv.value_date, cfv.value_boolean
     FROM custom_field_values cfv
     JOIN custom_field_definitions cfd ON cfd.id = cfv.custom_field_definition_id
     WHERE cfv.permit_record_id = $1
     ORDER BY cfd.sort_order`,
    [recordId]
  );
}

export async function createPermitRecordCore(params: {
  permitTypeId: number;
  nomorIzin: string;
  namaPemohon: string;
  namaUsaha: string | null;
  tanggalDokumen: string | null;
  tanggalTerbit: string | null;
  tanggalMulaiBerlaku: string | null;
  tanggalBerakhir: string | null;
  statusId: number;
  tahun: number | null;
  bulan: number | null;
  keterangan: string | null;
  createdBy: number;
  /** Penanda asal data, mis. "import:12" untuk izin hasil impor (lihat modules/imports). */
  sumberData?: string | null;
}): Promise<number> {
  const db = await getDb();
  const result = await db.execute(
    `INSERT INTO permit_records
       (permit_type_id, nomor_izin, nama_pemohon, nama_usaha, tanggal_dokumen, tanggal_terbit,
        tanggal_mulai_berlaku, tanggal_berakhir, status_id, tahun, bulan, keterangan,
        created_at, updated_at, created_by, updated_by, sumber_data)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
             datetime('now'), datetime('now'), $13, $13, $14)`,
    [
      params.permitTypeId, params.nomorIzin, params.namaPemohon, params.namaUsaha,
      params.tanggalDokumen, params.tanggalTerbit, params.tanggalMulaiBerlaku, params.tanggalBerakhir,
      params.statusId, params.tahun, params.bulan, params.keterangan, params.createdBy,
      params.sumberData ?? null,
    ]
  );
  return result.lastInsertId as number;
}

export async function updatePermitRecordCore(
  id: number,
  params: {
    nomorIzin: string;
    namaPemohon: string;
    namaUsaha: string | null;
    tanggalDokumen: string | null;
    tanggalTerbit: string | null;
    tanggalMulaiBerlaku: string | null;
    tanggalBerakhir: string | null;
    statusId: number;
    tahun: number | null;
    bulan: number | null;
    keterangan: string | null;
    updatedBy: number;
  }
): Promise<void> {
  const db = await getDb();
  await db.execute(
    `UPDATE permit_records SET
       nomor_izin = $1, nama_pemohon = $2, nama_usaha = $3, tanggal_dokumen = $4,
       tanggal_terbit = $5, tanggal_mulai_berlaku = $6, tanggal_berakhir = $7, status_id = $8,
       tahun = $9, bulan = $10, keterangan = $11, updated_at = datetime('now'), updated_by = $12
     WHERE id = $13`,
    [
      params.nomorIzin, params.namaPemohon, params.namaUsaha, params.tanggalDokumen,
      params.tanggalTerbit, params.tanggalMulaiBerlaku, params.tanggalBerakhir, params.statusId,
      params.tahun, params.bulan, params.keterangan, params.updatedBy, id,
    ]
  );
}

// BARU
export async function updatePermitRecordFolder(id: number, folderPath: string): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE permit_records SET lokasi_folder = $1 WHERE id = $2", [folderPath, id]);
}

export async function softDeletePermitRecord(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE permit_records SET deleted_at = datetime('now') WHERE id = $1", [id]);
}

interface CustomValueInput {
  definitionId: number;
  fieldType: string;
  rawValue: string | boolean | null;
}

/** Nilai satu field dipetakan ke kolom bertipe yang sesuai; kolom lain NULL. */
function toTypedColumns(v: CustomValueInput) {
  let valueText: string | null = null;
  let valueInteger: number | null = null;
  let valueDecimal: number | null = null;
  let valueDate: string | null = null;
  let valueBoolean: number | null = null;

  switch (v.fieldType) {
    case "integer":
      valueInteger = Number(v.rawValue);
      break;
    case "decimal":
      valueDecimal = Number(v.rawValue);
      break;
    case "date":
    case "datetime":
      valueDate = String(v.rawValue);
      break;
    case "boolean":
      valueBoolean = v.rawValue ? 1 : 0;
      break;
    default:
      valueText = String(v.rawValue);
  }
  return { definitionId: v.definitionId, valueText, valueInteger, valueDecimal, valueDate, valueBoolean };
}

/**
 * Mengganti seluruh nilai custom field sebuah izin dengan `values` (nilai null/"" berarti kosong).
 *
 * Tanpa transaksi (plugin SQL memakai pool koneksi, BEGIN/COMMIT lintas panggilan tidak andal;
 * lihat CLAUDE.md §13 Fase 9), jadi urutannya dibuat supaya kegagalan di tengah tidak pernah
 * menghilangkan data:
 * 1. SATU pernyataan INSERT ... ON CONFLICT DO UPDATE untuk semua nilai baru. Satu pernyataan di
 *    SQLite atomik: seluruh nilai baru masuk, atau tidak ada yang berubah (nilai lama utuh).
 * 2. Baru setelah itu nilai yang tidak lagi diisi dihapus. Bila langkah ini gagal, yang tersisa
 *    hanya nilai usang yang tidak berbahaya; ia terhapus pada penyimpanan berikutnya.
 */
export async function replaceCustomFieldValues(
  recordId: number,
  values: CustomValueInput[]
): Promise<void> {
  const db = await getDb();
  const rows = values
    .filter((v) => v.rawValue !== null && v.rawValue !== "")
    .map(toTypedColumns);

  if (rows.length === 0) {
    await db.execute("DELETE FROM custom_field_values WHERE permit_record_id = $1", [recordId]);
    return;
  }

  const params: unknown[] = [recordId];
  const tuples = rows.map((row) => {
    const first = params.length + 1;
    params.push(
      row.definitionId,
      row.valueText,
      row.valueInteger,
      row.valueDecimal,
      row.valueDate,
      row.valueBoolean
    );
    const placeholders = [0, 1, 2, 3, 4, 5].map((offset) => `$${first + offset}`).join(", ");
    return `($1, ${placeholders})`;
  });

  await db.execute(
    `INSERT INTO custom_field_values
       (permit_record_id, custom_field_definition_id, value_text, value_integer, value_decimal, value_date, value_boolean)
     VALUES ${tuples.join(", ")}
     ON CONFLICT (permit_record_id, custom_field_definition_id) DO UPDATE SET
       value_text = excluded.value_text,
       value_integer = excluded.value_integer,
       value_decimal = excluded.value_decimal,
       value_date = excluded.value_date,
       value_boolean = excluded.value_boolean`,
    params
  );

  const keptIds = [...new Set(rows.map((row) => row.definitionId))];
  const keptPlaceholders = keptIds.map((_, index) => `$${index + 2}`).join(", ");
  await db.execute(
    `DELETE FROM custom_field_values
     WHERE permit_record_id = $1 AND custom_field_definition_id NOT IN (${keptPlaceholders})`,
    [recordId, ...keptIds]
  );
}

export async function searchPermitRecords(
  query: PermitRecordQuery
): Promise<PermitRecordPage<PermitRecord>> {
  const db = await getDb();
  const { whereSql, params } = buildPermitRecordWhere(query);
  const orderBySql = buildOrderBy(query.sortBy, query.sortDir);
  const pageSize = clampPageSize(query.pageSize);
  const page = clampPage(query.page);
  const offset = (page - 1) * pageSize;

  const countRows = await db.select<{ total: number }[]>(
    `SELECT COUNT(*) as total
     FROM permit_records pr
     JOIN permit_types pt ON pt.id = pr.permit_type_id
     ${whereSql}`,
    params
  );
  const total = countRows[0]?.total ?? 0;

  const items = await db.select<PermitRecord[]>(
    `${SELECT_PERMIT_RECORD} ${whereSql} ${orderBySql} LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, pageSize, offset]
  );

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

const MAX_EXPORT_ROWS = 50_000;

export async function listAllFilteredPermitRecords(
  query: Omit<PermitRecordQuery, "page" | "pageSize">
): Promise<PermitRecord[]> {
  const db = await getDb();
  const { whereSql, params } = buildPermitRecordWhere({ ...query, page: 1, pageSize: MAX_EXPORT_ROWS });
  const orderBySql = buildOrderBy(query.sortBy, query.sortDir);

  return db.select<PermitRecord[]>(
    `${SELECT_PERMIT_RECORD} ${whereSql} ${orderBySql} LIMIT $${params.length + 1}`,
    [...params, MAX_EXPORT_ROWS]
  );
}