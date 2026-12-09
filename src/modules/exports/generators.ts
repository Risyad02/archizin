import ExcelJS from "exceljs";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { PermitRecord } from "../permit-records/types";
import type { RekapTable } from "../rekap/crossTab";

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/**
 * Mencegah CSV/Excel Formula Injection dengan menambahkan tanda petik tunggal di depan
 * sel teks yang diawali karakter formula (=, +, -, @, tab, CR).
 */
export function sanitizeSpreadsheetCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str === "") return "";
  if (typeof value === "number") return str;
  return FORMULA_PREFIX.test(str) ? `'${str}` : str;
}

function escapeCsvField(raw: string): string {
  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

function rowsToCsvBytes(headers: string[], rows: (string | number | null | undefined)[][]): Uint8Array {
  const lines: string[] = [];
  lines.push(headers.map((h) => escapeCsvField(sanitizeSpreadsheetCell(h))).join(","));
  for (const row of rows) {
    lines.push(row.map((cell) => escapeCsvField(sanitizeSpreadsheetCell(cell))).join(","));
  }
  // UTF-8 BOM agar Excel Windows membuka karakter Indonesia dengan benar.
  const text = "\uFEFF" + lines.join("\r\n");
  return new TextEncoder().encode(text);
}

async function rowsToExcelBytes(
  sheetName: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  const sheet = wb.addWorksheet(sheetName);
  const headerRow = sheet.addRow(headers.map((h) => sanitizeSpreadsheetCell(h)));
  headerRow.font = { bold: true };

  for (const row of rows) {
    sheet.addRow(
      row.map((cell) => (typeof cell === "number" ? cell : sanitizeSpreadsheetCell(cell)))
    );
  }

  headers.forEach((h, idx) => {
    const col = sheet.getColumn(idx + 1);
    col.width = Math.min(40, Math.max(14, h.length + 4));
  });

  const buf = await wb.xlsx.writeBuffer();
  return new Uint8Array(buf);
}

function rowsToPdfBytes(
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
): Uint8Array {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  doc.setFontSize(13);
  doc.text(title, 14, 14);
  doc.setFontSize(9);
  doc.text(subtitle, 14, 20);

  autoTable(doc, {
    startY: 24,
    head: [headers],
    body: rows.map((row) => row.map((cell) => (cell === null || cell === undefined ? "" : String(cell)))),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [47, 93, 90] },
  });

  const buffer = doc.output("arraybuffer");
  return new Uint8Array(buffer);
}

const PERMIT_HEADERS = [
  "Nomor Izin",
  "Jenis Izin",
  "Nama Pemohon",
  "Nama Usaha",
  "Tanggal Terbit",
  "Tanggal Berakhir",
  "Status",
  "Keterangan",
];

function permitRowsMatrix(records: PermitRecord[]): (string | null)[][] {
  return records.map((r) => [
    r.nomor_izin ?? "",
    r.permit_type_name,
    r.nama_pemohon ?? "",
    r.nama_usaha ?? "",
    r.tanggal_terbit ?? "",
    r.tanggal_berakhir ?? "",
    r.status_label ?? "Tanpa status",
    r.keterangan ?? "",
  ]);
}

export function buildPermitRecordsCsv(records: PermitRecord[]): Uint8Array {
  return rowsToCsvBytes(PERMIT_HEADERS, permitRowsMatrix(records));
}

export function buildPermitRecordsExcel(records: PermitRecord[]): Promise<Uint8Array> {
  return rowsToExcelBytes("Data Perizinan", PERMIT_HEADERS, permitRowsMatrix(records));
}

export function buildPermitRecordsPdf(records: PermitRecord[], subtitle: string): Uint8Array {
  return rowsToPdfBytes("Laporan Data Perizinan — ArchIzin", subtitle, PERMIT_HEADERS, permitRowsMatrix(records));
}

function rekapMatrix(table: RekapTable, groupHeading: string): {
  headers: string[];
  rows: (string | number)[][];
} {
  const headers = [
    groupHeading,
    ...table.periods.map((p) => p.label),
    "Total",
    ...(table.noDateTotal > 0 ? ["Tanpa tanggal"] : []),
  ];

  const rows: (string | number)[][] = table.rows.map((r) => [
    r.label,
    ...r.cells,
    r.total,
    ...(table.noDateTotal > 0 ? [r.noDate] : []),
  ]);

  rows.push([
    "Total Keseluruhan",
    ...table.columnTotals,
    table.grandTotal,
    ...(table.noDateTotal > 0 ? [table.noDateTotal] : []),
  ]);

  return { headers, rows };
}

export function buildRekapCsv(table: RekapTable, groupHeading: string): Uint8Array {
  const { headers, rows } = rekapMatrix(table, groupHeading);
  return rowsToCsvBytes(headers, rows);
}

export function buildRekapExcel(table: RekapTable, groupHeading: string): Promise<Uint8Array> {
  const { headers, rows } = rekapMatrix(table, groupHeading);
  return rowsToExcelBytes(`Rekap ${table.year}`, headers, rows);
}

export function buildRekapPdf(
  table: RekapTable,
  groupHeading: string,
  title: string,
  subtitle: string
): Uint8Array {
  const { headers, rows } = rekapMatrix(table, groupHeading);
  return rowsToPdfBytes(title, subtitle, headers, rows);
}
