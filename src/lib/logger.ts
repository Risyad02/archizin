import { invoke } from "@tauri-apps/api/core";

export type LogLevel = "INFO" | "WARN" | "ERROR";

const SENSITIVE_KEY_VALUE = /(password|password_hash|token|secret)\s*[:=]\s*("[^"]*"|'[^']*'|\S+)/gi;

/** Membersihkan newline & menyensor nilai sensitif sebelum ditulis ke system log. */
export function sanitizeLogMessage(raw: unknown): string {
  const text =
    raw instanceof Error
      ? raw.message
      : typeof raw === "string"
        ? raw
        : String(raw ?? "");
  return text
    .replace(/[\r\n]+/g, " ")
    .replace(SENSITIVE_KEY_VALUE, "$1=[REDACTED]")
    .trim()
    .slice(0, 2000);
}

async function writeSystemLog(level: LogLevel, source: string, message: unknown): Promise<void> {
  const cleanMessage = sanitizeLogMessage(message);
  if (!cleanMessage) return;

  try {
    await invoke("append_system_log", {
      level,
      source: source.trim() || "app",
      message: cleanMessage,
    });
  } catch {
    // Jangan pernah melempar error dari logger atau gagal di lingkungan test/browser non-Tauri.
  }
}

export async function logSystemInfo(source: string, message: unknown): Promise<void> {
  await writeSystemLog("INFO", source, message);
}

export async function logSystemWarn(source: string, message: unknown): Promise<void> {
  console.warn(`[${source}]`, message);
  await writeSystemLog("WARN", source, message);
}

export async function logSystemError(source: string, message: unknown): Promise<void> {
  console.error(`[${source}]`, message);
  await writeSystemLog("ERROR", source, message);
}

export async function getSystemLogDir(): Promise<string> {
  return invoke<string>("get_system_log_dir");
}

export async function openSystemLogFolder(): Promise<void> {
  await invoke("open_system_log_dir");
}
