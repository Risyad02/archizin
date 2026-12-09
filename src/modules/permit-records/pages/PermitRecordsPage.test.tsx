// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderWithProviders } from "../../../test/renderWithProviders";
import { useAuthStore } from "../../../store/authStore";

vi.mock("../service", () => ({
  getPermitRecordsPage: vi.fn(),
  deletePermitRecord: vi.fn(),
}));
vi.mock("../../permit-types/service", () => ({
  getAllPermitTypes: vi.fn().mockResolvedValue([]),
}));
vi.mock("../../permit-status/service", () => ({
  getStatusOptions: vi.fn().mockResolvedValue([]),
  getActiveStatusRules: vi.fn().mockResolvedValue([]),
}));
vi.mock("../../exports/service", () => ({
  exportPermitRecords: vi.fn(),
}));
vi.mock("@tauri-apps/plugin-dialog", () => ({
  confirm: vi.fn().mockResolvedValue(false),
  save: vi.fn().mockResolvedValue(null),
}));

import { getPermitRecordsPage } from "../service";
import { PermitRecordsPage } from "./PermitRecordsPage";

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.getState().setUser({
    id: 1,
    username: "admin",
    full_name: "Admin",
    role: "ADMIN",
  });
});

afterEach(() => {
  cleanup();
});

describe("PermitRecordsPage", () => {
  it("menampilkan keadaan kosong saat belum ada data izin", async () => {
    vi.mocked(getPermitRecordsPage).mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 25,
      totalPages: 1,
    });

    renderWithProviders(<PermitRecordsPage />);
    expect(await screen.findByText(/Belum ada data izin/i)).toBeInTheDocument();
  });

  it("menampilkan daftar data izin dan membaca filter awal dari URL", async () => {
    vi.mocked(getPermitRecordsPage).mockResolvedValue({
      items: [
        {
          id: 10,
          permit_type_id: 1,
          permit_type_name: "SIUP",
          permit_type_code: "SIUP",
          nomor_izin: "009/SIUP/2026",
          nama_pemohon: "CV Sentosa",
          nama_usaha: "Sentosa",
          tanggal_dokumen: null,
          tanggal_terbit: "2026-04-01",
          tanggal_mulai_berlaku: null,
          tanggal_berakhir: "2027-04-01",
          status_id: 3,
          status_code: "aktif",
          status_label: "Aktif",
          status_color: "#22c55e",
          tahun: 2026,
          bulan: 4,
          keterangan: null,
          sumber_data: null,
          lokasi_folder: null,
        },
      ],
      total: 1,
      page: 1,
      pageSize: 25,
      totalPages: 1,
    });

    renderWithProviders(<PermitRecordsPage />, {
      initialEntries: ["/permit-records?tahun=2026"],
    });

    expect((await screen.findAllByText("009/SIUP/2026")).length).toBeGreaterThan(0);
    expect(getPermitRecordsPage).toHaveBeenCalledWith(
      expect.objectContaining({ tahun: 2026 })
    );
  });
});
