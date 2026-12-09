import { describe, it, expect, vi, beforeEach } from "vitest";
import { createTestDb } from "../../test/testDb";
import { seedUser, seedPermitType, seedPermitRecord } from "../../test/seed";
import type { DbClient } from "../../test/sqlClient";
import type { AuthUser } from "../auth/types";

vi.mock("../../database/db", () => ({ getDb: vi.fn() }));
vi.mock("@tauri-apps/plugin-fs", () => ({ writeFile: vi.fn().mockResolvedValue(undefined) }));
vi.mock("../../lib/filesystem", () => ({ grantFileScope: vi.fn().mockResolvedValue(undefined) }));

import { getDb } from "../../database/db";
import { writeFile } from "@tauri-apps/plugin-fs";
import { exportPermitRecords } from "./service";
import { listRecentExports } from "./repository";

let db: DbClient;
let viewer: AuthUser;

beforeEach(async () => {
  vi.clearAllMocks();
  db = await createTestDb();
  vi.mocked(getDb).mockResolvedValue(db as never);
  const userId = await seedUser(db, "viewer1", "VIEWER");
  viewer = { id: userId, username: "viewer1", full_name: "Viewer", role: "VIEWER" };
  const ptId = await seedPermitType(db, "SIUP", "SIUP");
  await seedPermitRecord(db, {
    permitTypeId: ptId,
    nomorIzin: "001/EXP",
    namaPemohon: "PT Ekspor",
    statusId: 3,
    tanggalTerbit: "2026-08-01",
  });
});

describe("exportPermitRecords integration", () => {
  it("menulis file hasil export, mencatat ke tabel exports, dan menulis audit log", async () => {
    const count = await exportPermitRecords(
      viewer,
      "csv",
      { sortBy: "created_at", sortDir: "desc" },
      "C:\\Users\\Viewer\\Desktop\\ekspor.csv"
    );

    expect(count).toBe(1);
    expect(writeFile).toHaveBeenCalledTimes(1);

    const history = await listRecentExports(10);
    expect(history).toHaveLength(1);
    expect(history[0]?.export_type).toBe("csv");
    expect(history[0]?.file_path).toBe("C:\\Users\\Viewer\\Desktop\\ekspor.csv");

    const audits = await db.select<{ action: string; entity: string }[]>(
      "SELECT action, entity FROM audit_logs WHERE entity = 'exports'"
    );
    expect(audits).toEqual([{ action: "EXPORT", entity: "exports" }]);
  });
});
