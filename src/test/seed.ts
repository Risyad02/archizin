import type { DbClient, ExecuteResult } from "./sqlClient";

/**
 * Pembantu data uji untuk test integrasi. Semua memakai SQL berparameter terhadap skema asli
 * (src/database/migrations). Nama kolom dan nilai seed dicek ke 0001_init.sql.
 */

function insertedId(result: ExecuteResult): number {
  if (result.lastInsertId === undefined) throw new Error("INSERT tidak mengembalikan id");
  return result.lastInsertId;
}

export async function seedUser(db: DbClient, username: string, roleName = "ADMIN"): Promise<number> {
  const roles = await db.select<{ id: number }[]>("SELECT id FROM roles WHERE name = $1", [roleName]);
  const roleId = roles[0]?.id;
  if (roleId === undefined) throw new Error(`Role ${roleName} tidak ada di seed`);
  return insertedId(
    await db.execute(
      "INSERT INTO users (username, password_hash, role_id, full_name) VALUES ($1, $2, $3, $4)",
      [username, "hash-uji", roleId, `Pengguna ${username}`]
    )
  );
}

export async function seedPermitType(db: DbClient, code: string, name: string): Promise<number> {
  return insertedId(await db.execute("INSERT INTO permit_types (code, name) VALUES ($1, $2)", [code, name]));
}

export async function statusIdByCode(db: DbClient, code: string): Promise<number> {
  const rows = await db.select<{ id: number }[]>("SELECT id FROM permit_status WHERE code = $1", [code]);
  const id = rows[0]?.id;
  if (id === undefined) throw new Error(`Status ${code} tidak ada di seed`);
  return id;
}

export async function seedCustomField(
  db: DbClient,
  params: {
    permitTypeId: number;
    fieldKey: string;
    label: string;
    fieldType: string;
    sortOrder?: number;
    isSearchable?: boolean;
  }
): Promise<number> {
  return insertedId(
    await db.execute(
      `INSERT INTO custom_field_definitions
         (permit_type_id, field_key, label, field_type, sort_order, is_searchable)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        params.permitTypeId,
        params.fieldKey,
        params.label,
        params.fieldType,
        params.sortOrder ?? 0,
        params.isSearchable ? 1 : 0,
      ]
    )
  );
}

export interface SeedRecordInput {
  permitTypeId: number;
  /** undefined = tanpa status (NULL), sama seperti izin hasil import yang belum berstatus. */
  statusId?: number | null;
  nomorIzin?: string;
  namaPemohon?: string;
  tanggalTerbit?: string | null;
  tanggalBerakhir?: string | null;
  tahun?: number | null;
  bulan?: number | null;
  lokasiFolder?: string | null;
  /** true = di-soft-delete (deleted_at terisi). */
  deleted?: boolean;
  createdBy?: number | null;
}

let recordCounter = 0;

/** Menyisipkan satu izin langsung lewat SQL (tanpa melewati repository/service). */
export async function seedPermitRecord(db: DbClient, input: SeedRecordInput): Promise<number> {
  recordCounter += 1;
  return insertedId(
    await db.execute(
      `INSERT INTO permit_records
         (permit_type_id, nomor_izin, nama_pemohon, status_id, tanggal_terbit, tanggal_berakhir,
          tahun, bulan, lokasi_folder, deleted_at, created_by, updated_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $11)`,
      [
        input.permitTypeId,
        input.nomorIzin ?? `SEED-${String(recordCounter).padStart(5, "0")}`,
        input.namaPemohon ?? "Pemohon Uji",
        input.statusId ?? null,
        input.tanggalTerbit ?? null,
        input.tanggalBerakhir ?? null,
        input.tahun ?? null,
        input.bulan ?? null,
        input.lokasiFolder ?? null,
        input.deleted ? "2026-01-01 00:00:00" : null,
        input.createdBy ?? null,
      ]
    )
  );
}

export async function seedDocument(
  db: DbClient,
  permitRecordId: number,
  status: "valid" | "not_found" | "unreachable" | "unchecked" | "needs_auth" = "unchecked"
): Promise<number> {
  return insertedId(
    await db.execute(
      "INSERT INTO document_links (permit_record_id, url, link_type, status) VALUES ($1, $2, 'local', $3)",
      [permitRecordId, `D:\\Arsip\\dokumen-${permitRecordId}-${status}.pdf`, status]
    )
  );
}

export async function seedAuditLog(
  db: DbClient,
  params: {
    userId: number | null;
    action: string;
    entity: string;
    recordId?: number | null;
    timestamp: string;
  }
): Promise<number> {
  return insertedId(
    await db.execute(
      "INSERT INTO audit_logs (user_id, action, entity, record_id, timestamp) VALUES ($1, $2, $3, $4, $5)",
      [params.userId, params.action, params.entity, params.recordId ?? null, params.timestamp]
    )
  );
}