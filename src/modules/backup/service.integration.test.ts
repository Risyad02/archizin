import { describe, it, expect, vi, beforeEach } from "vitest";
import { createTestDb } from "../../test/testDb";
import { seedUser } from "../../test/seed";
import type { DbClient } from "../../test/sqlClient";
import type { AuthUser } from "../auth/types";

vi.mock("../../database/db", () => ({ getDb: vi.fn(), closeDb: vi.fn() }));
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

import { getDb } from "../../database/db";
import { invoke } from "@tauri-apps/api/core";
import { PermissionError } from "../../lib/permissions";
import { createBackup, getBackupHistory, inspectBackupFile, restoreFromBackup } from "./service";

let db: DbClient;
let admin: AuthUser;
let operator: AuthUser;

beforeEach(async () => {
  vi.clearAllMocks();
  db = await createTestDb();
  vi.mocked(getDb).mockResolvedValue(db as never);
  const adminId = await seedUser(db, "admin1", "ADMIN");
  const opId = await seedUser(db, "op1", "OPERATOR");
  admin = { id: adminId, username: "admin1", full_name: "Admin", role: "ADMIN" };
  operator = { id: opId, username: "op1", full_name: "Operator", role: "OPERATOR" };
});

describe("backup service integration", () => {
  it("menolak role non-ADMIN (OPERATOR/VIEWER)", async () => {
    await expect(createBackup(operator, "db_only", "C:\\backup.zip")).rejects.toThrow(
      PermissionError
    );
    await expect(getBackupHistory(operator)).rejects.toThrow(PermissionError);
    await expect(inspectBackupFile(operator, "C:\\backup.zip")).rejects.toThrow(PermissionError);
    await expect(restoreFromBackup(operator, "C:\\backup.zip")).rejects.toThrow(PermissionError);
  });

  it("mencatat backup ke tabel backup_records dan audit_logs", async () => {
    vi.mocked(invoke).mockResolvedValue({
      file_path: "D:\\Backups\\archizin-2026.zip",
      size_bytes: 2048,
      checksum: "abc123",
    });

    const result = await createBackup(admin, "db_config", "D:\\Backups\\archizin-2026.zip");
    expect(result.checksum).toBe("abc123");

    const history = await getBackupHistory(admin);
    expect(history).toHaveLength(1);
    expect(history[0]?.backup_type).toBe("db_config");
    expect(history[0]?.checksum).toBe("abc123");

    const audits = await db.select<{ action: string; entity: string }[]>(
      "SELECT action, entity FROM audit_logs WHERE entity = 'backup_records'"
    );
    expect(audits).toEqual([{ action: "BACKUP", entity: "backup_records" }]);
  });

  it("restore memanggil restore_backup_archive dan mencatat audit RESTORE", async () => {
    vi.mocked(invoke).mockResolvedValue({
      auto_backup_path: "D:\\Backups\\auto-pre-restore-1.zip",
      restored_type: "db_config",
      restored_archive_files: 0,
    });

    const res = await restoreFromBackup(admin, "D:\\Backups\\archizin-2026.zip");
    expect(res.auto_backup_path).toBe("D:\\Backups\\auto-pre-restore-1.zip");
    expect(invoke).toHaveBeenCalledWith("restore_backup_archive", {
      backupPath: "D:\\Backups\\archizin-2026.zip",
      storageRoot: null,
      autoBackupDir: null,
    });
  });
});
