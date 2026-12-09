import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

import { invoke } from "@tauri-apps/api/core";
import { sanitizeLogMessage, logSystemError, logSystemWarn, openSystemLogFolder } from "./logger";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("sanitizeLogMessage", () => {
  it("menghapus newline dan menyensor password/token/secret", () => {
    const out = sanitizeLogMessage("Gagal login\npassword=rahasia123 token: abc_xyz");
    expect(out).toBe("Gagal login password=[REDACTED] token=[REDACTED]");
  });

  it("membaca pesan dari instance Error", () => {
    expect(sanitizeLogMessage(new Error("Izin ditolak"))).toBe("Izin ditolak");
  });
});

describe("logSystemError & logSystemWarn", () => {
  it("mengirim log ke command Rust append_system_log", async () => {
    vi.mocked(invoke).mockResolvedValue(undefined);
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    await logSystemError("folderSync", new Error("Disk penuh"));
    await logSystemWarn("folderSync", "Storage belum diset");

    expect(invoke).toHaveBeenCalledWith("append_system_log", {
      level: "ERROR",
      source: "folderSync",
      message: "Disk penuh",
    });
    expect(invoke).toHaveBeenCalledWith("append_system_log", {
      level: "WARN",
      source: "folderSync",
      message: "Storage belum diset",
    });

    errSpy.mockRestore();
    warnSpy.mockRestore();
  });

  it("tidak melempar error bila IPC gagal (mis. di browser/test)", async () => {
    vi.mocked(invoke).mockRejectedValue(new Error("Tauri tidak tersedia"));
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(logSystemError("app", "tes")).resolves.toBeUndefined();
    errSpy.mockRestore();
  });

  it("memanggil open_system_log_dir saat membuka folder log", async () => {
    vi.mocked(invoke).mockResolvedValue(undefined);
    await openSystemLogFolder();
    expect(invoke).toHaveBeenCalledWith("open_system_log_dir");
  });
});
