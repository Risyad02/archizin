import { describe, it, expect } from "vitest";
import ExcelJS from "exceljs";
import { parseCsvText, parseXlsxBuffer, parseImportFile } from "./parser";

async function buildXlsxBytes(build: (sheet: ExcelJS.Worksheet) => void): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  const sheet = wb.addWorksheet("Data");
  build(sheet);
  const buf = await wb.xlsx.writeBuffer();
  return new Uint8Array(buf);
}

describe("parseCsvText", () => {
  it("mem-parse CSV dengan BOM, koma dalam kutip, dan melewati baris kosong", () => {
    const csv = '\uFEFF"Nomor Izin","Nama Pemohon","Tanggal Terbit"\n"001/SIUP","PT Maju, Jaya","2026-05-10"\n\n"002/SIUP","CV Budi","2026-06-01"\n';
    const result = parseCsvText(csv);
    expect(result.headers).toEqual(["Nomor Izin", "Nama Pemohon", "Tanggal Terbit"]);
    expect(result.totalRows).toBe(2);
    expect(result.rows[0]).toEqual({
      rowNumber: 2,
      cells: {
        "Nomor Izin": "001/SIUP",
        "Nama Pemohon": "PT Maju, Jaya",
        "Tanggal Terbit": "2026-05-10",
      },
    });
    expect(result.rows[1]?.rowNumber).toBe(3);
  });

  it("menolak CSV kosong", () => {
    expect(() => parseCsvText("   \n  ")).toThrow(/kosong/i);
  });

  it("memberi akhiran unik jika ada nama header duplikat", () => {
    const result = parseCsvText("Kode,Kode,\nA,B,C\n");
    expect(result.headers).toEqual(["Kode", "Kode (2)", "Kolom_3"]);
  });
});

describe("parseXlsxBuffer", () => {
  it("mem-parse sheet pertama termasuk sel tanggal UTC, angka, dan richText", async () => {
    const bytes = await buildXlsxBytes((sheet) => {
      sheet.addRow(["Nomor Izin", "Nama Pemohon", "Tanggal Terbit", "Luas"]);
      sheet.addRow([
        "010/PBG",
        { richText: [{ text: "PT " }, { text: "Sejahtera" }] },
        new Date(Date.UTC(2026, 9, 15)),
        125.5,
      ]);
    });

    const result = await parseXlsxBuffer(bytes);
    expect(result.headers).toEqual(["Nomor Izin", "Nama Pemohon", "Tanggal Terbit", "Luas"]);
    expect(result.totalRows).toBe(1);
    expect(result.rows[0]).toEqual({
      rowNumber: 2,
      cells: {
        "Nomor Izin": "010/PBG",
        "Nama Pemohon": "PT Sejahtera",
        "Tanggal Terbit": "2026-10-15",
        Luas: "125.5",
      },
    });
  });

  it("menolak berkas Excel yang rusak", async () => {
    const corrupt = new Uint8Array([1, 2, 3, 4, 5]);
    await expect(parseXlsxBuffer(corrupt)).rejects.toThrow(/rusak/i);
  });
});

describe("parseImportFile", () => {
  it("menolak ekstensi yang tidak didukung", async () => {
    await expect(parseImportFile("data.pdf", "abc")).rejects.toThrow(/tidak didukung/i);
  });
});
