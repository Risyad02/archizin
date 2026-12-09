import { describe, it, expect } from "vitest";
import { normalizeImportDate, suggestColumnMapping, validateImportRows } from "./validator";
import type { CustomFieldDefinition, CustomFieldOption } from "../custom-fields/types";
import type { PermitStatus } from "../permit-status/types";
import type { PermitType } from "../permit-types/types";

const permitTypes: PermitType[] = [
  { id: 1, code: "SIUP", name: "Surat Izin Usaha", description: null, is_active: 1 },
];

const statuses: PermitStatus[] = [
  { id: 3, code: "aktif", label: "Aktif", color: "#22c55e", sort_order: 2 },
  { id: 1, code: "draft", label: "Draft", color: "#9ca3af", sort_order: 0 },
];

const customFields: CustomFieldDefinition[] = [
  { id: 10, permit_type_id: 1, field_key: "luas_lahan", label: "Luas Lahan", field_type: "decimal", is_required: 1, is_searchable: 0, sort_order: 0 },
  { id: 11, permit_type_id: 1, field_key: "skala", label: "Skala Usaha", field_type: "select", is_required: 0, is_searchable: 0, sort_order: 1 },
  { id: 12, permit_type_id: 1, field_key: "ramah", label: "Ramah Lingkungan", field_type: "boolean", is_required: 0, is_searchable: 0, sort_order: 2 },
];

const options: CustomFieldOption[] = [
  { id: 100, custom_field_definition_id: 11, value: "kecil", label: "Usaha Kecil", sort_order: 0, is_active: 1 },
];

describe("normalizeImportDate", () => {
  it("menerima YYYY-MM-DD dan DD/MM/YYYY serta menolak tanggal kalender palsu", () => {
    expect(normalizeImportDate("2026-10-05")).toBe("2026-10-05");
    expect(normalizeImportDate("05/10/2026")).toBe("2026-10-05");
    expect(normalizeImportDate("5-1-2026")).toBe("2026-01-05");
    expect(normalizeImportDate("")).toBeNull();
    expect(normalizeImportDate("2026-02-31")).toBeUndefined();
    expect(normalizeImportDate("ngawur")).toBeUndefined();
  });
});

describe("suggestColumnMapping", () => {
  it("memetakan header umum dan custom field secara otomatis", () => {
    const map = suggestColumnMapping(
      ["No Izin", "Nama Pemohon", "Tanggal Terbit", "Luas Lahan", "Kolom Asing"],
      customFields
    );
    expect(map).toEqual({
      "No Izin": "nomor_izin",
      "Nama Pemohon": "nama_pemohon",
      "Tanggal Terbit": "tanggal_terbit",
      "Luas Lahan": "cf:10",
      "Kolom Asing": "",
    });
  });
});

describe("validateImportRows", () => {
  const mapping = {
    Jenis: "permit_type" as const,
    Nomor: "nomor_izin" as const,
    Pemohon: "nama_pemohon" as const,
    Terbit: "tanggal_terbit" as const,
    Berakhir: "tanggal_berakhir" as const,
    Status: "status" as const,
    Luas: "cf:10" as const,
    Skala: "cf:11" as const,
    Ramah: "cf:12" as const,
  };

  const context = {
    mapping,
    permitTypes,
    statuses,
    customFieldsByPermitType: new Map([[1, customFields]]),
    optionsByFieldId: new Map([[11, options]]),
  };

  it("memvalidasi baris sah beserta custom field (decimal, select via label, boolean)", () => {
    const res = validateImportRows(
      [
        {
          rowNumber: 2,
          cells: {
            Jenis: "SIUP",
            Nomor: "001/2026",
            Pemohon: "PT Maju",
            Terbit: "01/05/2026",
            Berakhir: "2027-05-01",
            Status: "Aktif",
            Luas: "150,5",
            Skala: "Usaha Kecil",
            Ramah: "Ya",
          },
        },
      ],
      context
    );

    expect(res.errors).toEqual([]);
    expect(res.validRows).toHaveLength(1);
    expect(res.validRows[0]).toMatchObject({
      rowNumber: 2,
      permitTypeId: 1,
      nomorIzin: "001/2026",
      namaPemohon: "PT Maju",
      tanggalTerbit: "2026-05-01",
      tanggalBerakhir: "2027-05-01",
      statusId: 3,
    });
    expect(res.validRows[0]?.customValues).toEqual([
      { definitionId: 10, fieldType: "decimal", rawValue: "150.5" },
      { definitionId: 11, fieldType: "select", rawValue: "kecil" },
      { definitionId: 12, fieldType: "boolean", rawValue: true },
    ]);
  });

  it("menangkap galat per baris: tanggal berakhir < terbit, field wajib kosong, opsi tidak dikenal", () => {
    const res = validateImportRows(
      [
        {
          rowNumber: 2,
          cells: { Jenis: "SIUP", Nomor: "001", Pemohon: "A", Terbit: "2026-05-10", Berakhir: "2026-05-01", Status: "Aktif", Luas: "10", Skala: "", Ramah: "" },
        },
        {
          rowNumber: 3,
          cells: { Jenis: "SIUP", Nomor: "002", Pemohon: "B", Terbit: "2026-05-10", Berakhir: "", Status: "Aktif", Luas: "", Skala: "", Ramah: "" },
        },
        {
          rowNumber: 4,
          cells: { Jenis: "SIUP", Nomor: "003", Pemohon: "C", Terbit: "2026-05-10", Berakhir: "", Status: "Aktif", Luas: "10", Skala: "Raksasa", Ramah: "" },
        },
      ],
      context
    );

    expect(res.validRows).toHaveLength(0);
    expect(res.errors).toHaveLength(3);
    expect(res.errors.map((e) => e.rowNumber)).toEqual([2, 3, 4]);
    expect(res.errors[0]?.message).toMatch(/sebelum tanggal terbit/i);
    expect(res.errors[1]?.message).toMatch(/wajib/i);
    expect(res.errors[2]?.message).toMatch(/Opsi "Raksasa"/);
  });
});
