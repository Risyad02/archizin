import Papa from "papaparse";
import ExcelJS from "exceljs";

export const MAX_IMPORT_ROWS = 10_000;

export interface ParsedRow {
  /** Nomor baris 1-based di berkas asli (header = 1, baris data pertama = 2). */
  rowNumber: number;
  cells: Record<string, string>;
}

export interface ParsedSheet {
  headers: string[];
  rows: ParsedRow[];
  totalRows: number;
}

function normalizeHeaders(rawHeaders: string[]): string[] {
  const seen = new Map<string, number>();
  return rawHeaders.map((raw, index) => {
    const base = raw.trim() || `Kolom_${index + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base} (${count + 1})`;
  });
}

function buildRowsFromMatrix(
  headers: string[],
  rawRows: { rowNumber: number; values: string[] }[]
): ParsedSheet {
  if (rawRows.length > MAX_IMPORT_ROWS) {
    throw new Error(
      `Jumlah baris data (${rawRows.length}) melebihi batas maksimal ${MAX_IMPORT_ROWS} baris per impor.`
    );
  }

  const rows: ParsedRow[] = rawRows.map(({ rowNumber, values }) => {
    const cells: Record<string, string> = {};
    headers.forEach((header, idx) => {
      cells[header] = (values[idx] ?? "").trim();
    });
    return { rowNumber, cells };
  });

  return { headers, rows, totalRows: rows.length };
}

export function parseCsvText(csvText: string): ParsedSheet {
  const cleaned = csvText.replace(/^\uFEFF/, "");
  if (!cleaned.trim()) {
    throw new Error("Berkas CSV kosong.");
  }

  const parsed = Papa.parse<string[]>(cleaned, {
    header: false,
    skipEmptyLines: "greedy",
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error(`Berkas CSV tidak dapat dibaca: ${parsed.errors[0]?.message ?? "format rusak"}`);
  }

  const [headerRow, ...dataRows] = parsed.data;
  if (!headerRow || headerRow.every((cell) => cell.trim() === "")) {
    throw new Error("Baris header CSV kosong.");
  }

  const headers = normalizeHeaders(headerRow.map((cell) => String(cell ?? "")));
  const rawRows: { rowNumber: number; values: string[] }[] = [];

  dataRows.forEach((row, index) => {
    const values = row.map((cell) => String(cell ?? ""));
    if (values.every((v) => v.trim() === "")) return;
    rawRows.push({ rowNumber: index + 2, values });
  });

  return buildRowsFromMatrix(headers, rawRows);
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatExcelDateUtc(date: Date): string {
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

export function cellValueToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return formatExcelDateUtc(value);
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);

  if (typeof value === "object") {
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text).join("").trim();
    }
    if ("result" in value) {
      return cellValueToString(value.result as ExcelJS.CellValue);
    }
    if ("text" in value && typeof value.text === "string") {
      return value.text.trim();
    }
    if ("hyperlink" in value && typeof value.hyperlink === "string") {
      return value.hyperlink.trim();
    }
  }
  return "";
}

export async function parseXlsxBuffer(buffer: ArrayBuffer | Uint8Array): Promise<ParsedSheet> {
  const workbook = new ExcelJS.Workbook();
  let loaded = false;
  try {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    await workbook.xlsx.load(bytes as unknown as ExcelJS.Buffer);
    loaded = true;
  } catch {
    // ditangani di bawah agar pesan error konsisten tanpa bergantung ES2022 Error.cause
  }
  if (!loaded) {
    throw new Error("Berkas Excel (.xlsx) rusak atau tidak dapat dibaca.");
  }

  const sheet = workbook.worksheets[0];
  if (!sheet || sheet.rowCount === 0) {
    throw new Error("Sheet pertama pada berkas Excel kosong.");
  }

  const headerRowObj = sheet.getRow(1);
  const maxCol = Math.max(headerRowObj.cellCount, sheet.columnCount);
  if (maxCol === 0) {
    throw new Error("Baris header Excel kosong.");
  }

  const rawHeaders: string[] = [];
  for (let col = 1; col <= maxCol; col++) {
    rawHeaders.push(cellValueToString(headerRowObj.getCell(col).value));
  }
  if (rawHeaders.every((h) => h === "")) {
    throw new Error("Baris header Excel kosong.");
  }

  const headers = normalizeHeaders(rawHeaders);
  const rawRows: { rowNumber: number; values: string[] }[] = [];

  for (let r = 2; r <= sheet.rowCount; r++) {
    const rowObj = sheet.getRow(r);
    const values: string[] = [];
    for (let col = 1; col <= headers.length; col++) {
      values.push(cellValueToString(rowObj.getCell(col).value));
    }
    if (values.every((v) => v === "")) continue;
    rawRows.push({ rowNumber: r, values });
  }

  return buildRowsFromMatrix(headers, rawRows);
}

export async function parseImportFile(
  fileName: string,
  content: string | ArrayBuffer | Uint8Array
): Promise<ParsedSheet> {
  const ext = fileName.trim().toLowerCase().split(".").pop() ?? "";
  if (ext === "csv") {
    if (typeof content !== "string") {
      const text = new TextDecoder("utf-8").decode(content);
      return parseCsvText(text);
    }
    return parseCsvText(content);
  }
  if (ext === "xlsx") {
    if (typeof content === "string") {
      throw new Error("Berkas Excel (.xlsx) harus dibaca sebagai biner.");
    }
    return parseXlsxBuffer(content);
  }
  throw new Error(`Format berkas ".${ext || "?"}" tidak didukung. Gunakan .xlsx atau .csv.`);
}
