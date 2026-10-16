/**
 * Adapter database untuk test (ADR 9.1).
 *
 * Kode produksi memanggil `getDb()` dari plugin Tauri, yang tidak ada di Vitest. Test integrasi
 * mengganti `getDb` dengan klien ini, yang bicara ke SQLite sungguhan lewat sebuah "mesin"
 * (`SqlEngine`; saat ini sql.js, lihat `sqlJsEngine.ts`). Berkas ini sengaja murni dan tidak
 * mengimpor apa pun supaya perilakunya mudah diuji dan mesinnya mudah diganti.
 *
 * Kontrak yang ditiru dari `@tauri-apps/plugin-sql`:
 * - `select<T>(sql, params?)` mengembalikan baris sebagai objek (nama kolom -> nilai).
 * - `execute(sql, params?)` mengembalikan `{ rowsAffected, lastInsertId }`.
 * - Placeholder `$1, $2, ...` berarti "argumen ke-N", terlepas dari urutan kemunculannya di SQL.
 */

export interface ExecuteResult {
  rowsAffected: number;
  lastInsertId?: number;
}

export type EngineParam = string | number | null;

export interface SqlEngine {
  all(sql: string, params: EngineParam[]): Record<string, unknown>[];
  run(sql: string, params: EngineParam[]): { changes: number; lastInsertRowid: number };
}

export interface DbClient {
  select<T = Record<string, unknown>[]>(sql: string, params?: unknown[]): Promise<T>;
  execute(sql: string, params?: unknown[]): Promise<ExecuteResult>;
}

/** Potongan teks di dalam kutip tunggal (termasuk '' sebagai kutip yang di-escape). */
const SINGLE_QUOTED = /'(?:[^']|'')*'/g;
const DOLLAR_PLACEHOLDER = /\$(\d+)/g;

export interface TranslatedSql {
  sql: string;
  /** Nomor placeholder terbesar yang dipakai; 0 bila tidak ada. */
  maxIndex: number;
}

/**
 * Mengubah `$N` menjadi `?N` di luar string literal. `?N` di SQLite terikat tepat ke argumen
 * ke-N, jadi `$13` yang muncul dua kali atau placeholder yang urutannya melompat tetap benar.
 */
export function toNumberedPlaceholders(sql: string): TranslatedSql {
  let maxIndex = 0;
  let result = "";
  let last = 0;
  for (const match of sql.matchAll(SINGLE_QUOTED)) {
    const start = match.index ?? 0;
    result += replaceOutsideQuotes(sql.slice(last, start), (n) => {
      maxIndex = Math.max(maxIndex, n);
    });
    result += match[0];
    last = start + match[0].length;
  }
  result += replaceOutsideQuotes(sql.slice(last), (n) => {
    maxIndex = Math.max(maxIndex, n);
  });
  return { sql: result, maxIndex };
}

function replaceOutsideQuotes(segment: string, seen: (n: number) => void): string {
  return segment.replace(DOLLAR_PLACEHOLDER, (_whole, digits: string) => {
    const n = Number(digits);
    if (n < 1) throw new Error(`Placeholder $${digits} tidak sah: nomor harus mulai dari 1`);
    seen(n);
    return `?${n}`;
  });
}

/** Menyamakan tipe argumen dengan yang diterima plugin sungguhan; menolak yang meragukan. */
export function normalizeParam(value: unknown): EngineParam {
  if (value === null || value === undefined) return null;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new TypeError(`Parameter angka tidak sah: ${String(value)}`);
    }
    return value;
  }
  if (typeof value === "string") return value;
  throw new TypeError(`Tipe parameter tidak didukung: ${typeof value}`);
}

/**
 * Perintah kendali transaksi di awal pernyataan. Plugin SQL Tauri memakai POOL koneksi: hasil probe
 * 2026-10-15 menunjukkan panggilan bersamaan dilayani koneksi berbeda dan BEGIN/INSERT/ROLLBACK
 * berurutan tidak membatalkan INSERT. sql.js hanya punya satu koneksi sehingga transaksi akan
 * "berhasil" di test tetapi gagal di aplikasi; karena itu adaptor menolaknya (utang #12).
 */
const TRANSACTION_CONTROL = /^\s*(BEGIN|COMMIT|END|ROLLBACK|SAVEPOINT|RELEASE)\b/i;

export function assertNoTransactionControl(sql: string): void {
  if (TRANSACTION_CONTROL.test(sql)) {
    throw new Error(
      "Perintah transaksi (BEGIN/COMMIT/ROLLBACK/SAVEPOINT) tidak boleh dipakai: plugin SQL Tauri " +
        "memakai pool koneksi sehingga transaksi lintas panggilan tidak andal (utang #12)"
    );
  }
}

function prepare(sql: string, params: unknown[] | undefined): { sql: string; params: EngineParam[] } {
  assertNoTransactionControl(sql);
  const translated = toNumberedPlaceholders(sql);
  const args = (params ?? []).map(normalizeParam);
  if (translated.maxIndex !== args.length) {
    throw new Error(
      `Jumlah parameter tidak cocok: SQL memakai sampai $${translated.maxIndex}, ` +
        `argumen yang diberikan ${args.length}`
    );
  }
  return { sql: translated.sql, params: args };
}

export function createDbClient(engine: SqlEngine): DbClient {
  return {
    async select<T = Record<string, unknown>[]>(sql: string, params?: unknown[]): Promise<T> {
      const q = prepare(sql, params);
      return engine.all(q.sql, q.params) as unknown as T;
    },
    async execute(sql: string, params?: unknown[]): Promise<ExecuteResult> {
      const q = prepare(sql, params);
      const result = engine.run(q.sql, q.params);
      return { rowsAffected: result.changes, lastInsertId: result.lastInsertRowid };
    },
  };
}