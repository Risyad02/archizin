import Database from "@tauri-apps/plugin-sql";
import { runMigrations } from "./migrate";

let dbPromise: Promise<Database> | null = null;

export function getDb(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await Database.load("sqlite:archizin.db");
      await runMigrations(db);
      return db;
    })();
  }
  return dbPromise;
}

export async function closeDb(): Promise<void> {
  if (!dbPromise) return;
  const db = await dbPromise;
  dbPromise = null;
  if (typeof (db as { close?: () => Promise<boolean> }).close === "function") {
    await db.close();
  }
}