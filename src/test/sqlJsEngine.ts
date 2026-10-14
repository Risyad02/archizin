import initSqlJs from "sql.js";
import type { SqlEngine } from "./sqlClient";

type SqlJsStatic = Awaited<ReturnType<typeof initSqlJs>>;

// Memuat WebAssembly cukup sekali per berkas test; setiap panggilan createSqlJsEngine()
// tetap mendapat database dalam memori yang baru dan terpisah.
let sqlJs: Promise<SqlJsStatic> | null = null;

export async function createSqlJsEngine(): Promise<SqlEngine> {
  sqlJs ??= initSqlJs();
  const SQL = await sqlJs;
  const db = new SQL.Database();

  return {
    all(sql, params) {
      const statement = db.prepare(sql);
      try {
        statement.bind(params);
        const rows: Record<string, unknown>[] = [];
        while (statement.step()) rows.push(statement.getAsObject());
        return rows;
      } finally {
        statement.free();
      }
    },
    run(sql, params) {
      db.run(sql, params);
      const changes = db.getRowsModified();
      const idResult = db.exec("SELECT last_insert_rowid() AS id");
      const lastInsertRowid = Number(idResult[0]?.values[0]?.[0] ?? 0);
      return { changes, lastInsertRowid };
    },
  };
}