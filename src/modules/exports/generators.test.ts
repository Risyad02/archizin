import { describe, it, expect } from "vitest";
import ExcelJS from "exceljs";
import {
  sanitizeSpreadsheetCell,
  buildPermitRecordsCsv,
  buildPermitRecordsExcel,
  buildPermitRecordsPdf,
  buildRekapCsv,
  buildRekapPdf,
} from "./generators";
import type { PermitRecord } from "../permit-records/types";
import type { RekapTable } from "../rekap/crossTab";

const sampleRecord: PermitRecord = {
  id: 1,
  permit_type_id: 1,
  permit_type_name: "SIUP",
  permit_type_code: "SIUP",
  nomor_izin: "001/SIUP/2026",
  nama_pemohon: "=SUM(A1:A2)",
  nama_usaha: "PT Maju, Jaya",
  tanggal_dokumen: null,
  tanggal_terbit: "2026-05-01",
  tanggal_mulai_berlaku: null,
  tanggal_berakhir: "2027-05-01",
  status_id: 3,
  status_code: "aktif",
  status_label: "Aktif",
  status_color: "#22c55e",
  tahun: 2026,
  bulan: 5,
  keterangan: "Catatan",
  sumber_data: null,
  lokasi_folder: null,
};

describe("sanitizeSpreadsheetCell", () => {
  it("menambahkan tanda petik tunggal di depan sel yang diawali karakter formula", () => {
    expect(sanitizeSpreadsheetCell("=1+1")).toBe("'=1+1");
    expect(sanitizeSpreadsheetCell("+cmd")).toBe("'+cmd");
    expect(sanitizeSpreadsheetCell("-10")).toBe("'-10");
    expect(sanitizeSpreadsheetCell("@SUM")).toBe("'@SUM");
    expect(sanitizeSpreadsheetCell("Normal")).toBe("Normal");
    expect(sanitizeSpreadsheetCell(42)).toBe("42");
  });
});

describe("buildPermitRecords exports", () => {
  it("menghasilkan CSV UTF-8 BOM dengan formula injection ter-escape", () => {
    const bytes = buildPermitRecordsCsv([sampleRecord]);
    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    const text = new TextDecoder("utf-8").decode(bytes);
    expect(text).toContain("'=SUM(A1:A2)");
    expect(text).toContain('"PT Maju, Jaya"');
  });

  it("menghasilkan file Excel .xlsx valid yang bisa dibaca kembali oleh ExcelJS", async () => {
    const bytes = await buildPermitRecordsExcel([sampleRecord]);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes as unknown as ExcelJS.Buffer);
    const sheet = wb.worksheets[0];
    expect(sheet?.getRow(1).getCell(1).value).toBe("Nomor Izin");
    expect(sheet?.getRow(2).getCell(1).value).toBe("001/SIUP/2026");
    expect(sheet?.getRow(2).getCell(3).value).toBe("'=SUM(A1:A2)");
  });

  it("menghasilkan PDF valid dengan header %PDF-", () => {
    const bytes = buildPermitRecordsPdf([sampleRecord], "Test");
    const header = new TextDecoder("ascii").decode(bytes.slice(0, 5));
    expect(header).toBe("%PDF-");
  });
});

describe("buildRekap exports", () => {
  const table: RekapTable = {
    year: 2026,
    kind: "quarter",
    periods: [
      { key: "Q1", label: "TW 1", from: "2026-01-01", to: "2026-03-31" },
      { key: "Q2", label: "TW 2", from: "2026-04-01", to: "2026-06-30" },
    ],
    rows: [{ groupId: 1, label: "SIUP", cells: [3, 2], noDate: 1, total: 5 }],
    columnTotals: [3, 2],
    noDateTotal: 1,
    grandTotal: 5,
  };

  it("menghasilkan CSV dan PDF rekap dengan kolom Tanpa tanggal", () => {
    const csv = new TextDecoder("utf-8").decode(buildRekapCsv(table, "Jenis izin"));
    expect(csv).toContain("Jenis izin,TW 1,TW 2,Total,Tanpa tanggal");
    expect(csv).toContain("SIUP,3,2,5,1");

    const pdf = buildRekapPdf(table, "Jenis izin", "Rekap 2026", "Triwulan");
    expect(new TextDecoder("ascii").decode(pdf.slice(0, 5))).toBe("%PDF-");
  });
});
