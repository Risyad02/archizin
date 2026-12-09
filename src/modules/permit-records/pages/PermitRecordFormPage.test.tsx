// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "../../../test/renderWithProviders";
import { useAuthStore } from "../../../store/authStore";

vi.mock("../service", () => ({
  getPermitRecordDetail: vi.fn(),
  createPermitRecord: vi.fn(),
  updatePermitRecord: vi.fn(),
  checkPermitRecordFolderRename: vi.fn(),
}));
vi.mock("../../permit-types/service", () => ({
  getActivePermitTypes: vi.fn(),
}));
vi.mock("../../custom-fields/service", () => ({
  getFieldsForPermitType: vi.fn(),
}));
vi.mock("../../permit-status/service", () => ({
  getStatusOptions: vi.fn(),
}));
vi.mock("@tauri-apps/plugin-dialog", () => ({
  confirm: vi.fn().mockResolvedValue(true),
}));

import { createPermitRecord } from "../service";
import { getActivePermitTypes } from "../../permit-types/service";
import { getFieldsForPermitType } from "../../custom-fields/service";
import { getStatusOptions } from "../../permit-status/service";
import { PermitRecordFormPage } from "./PermitRecordFormPage";

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.getState().setUser({
    id: 1,
    username: "admin",
    full_name: "Admin",
    role: "ADMIN",
  });
  vi.mocked(getActivePermitTypes).mockResolvedValue([
    { id: 1, code: "SIUP", name: "Surat Izin Usaha", description: null, is_active: 1 },
  ]);
  vi.mocked(getStatusOptions).mockResolvedValue([
    { id: 3, code: "aktif", label: "Aktif", color: "#22c55e", sort_order: 2 },
  ]);
  vi.mocked(getFieldsForPermitType).mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
});

describe("PermitRecordFormPage", () => {
  it("merender form tambah data dan memanggil createPermitRecord saat submit valid", async () => {
    vi.mocked(createPermitRecord).mockResolvedValue(42);
    renderWithProviders(<PermitRecordFormPage />);

    const jenisSelect = await screen.findByLabelText(/Jenis Izin/i);
    await waitFor(() => {
      expect(screen.getByRole("option", { name: /Surat Izin Usaha/i })).toBeInTheDocument();
    });

    fireEvent.change(jenisSelect, { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText(/Nomor Izin/i), { target: { value: "001/SIUP/2026" } });
    fireEvent.change(screen.getByLabelText(/Nama Pemohon/i), { target: { value: "PT Maju" } });
    fireEvent.change(screen.getByLabelText(/Status/i), { target: { value: "3" } });

    fireEvent.click(screen.getByRole("button", { name: /Simpan/i }));

    await waitFor(() => {
      expect(createPermitRecord).toHaveBeenCalledTimes(1);
    });
  });

  it("menampilkan error role='alert' jika service menolak input", async () => {
    vi.mocked(createPermitRecord).mockRejectedValue(new Error("Nomor izin wajib diisi"));
    renderWithProviders(<PermitRecordFormPage />);

    await screen.findByRole("option", { name: /Surat Izin Usaha/i });
    const form = screen.getByRole("button", { name: /Simpan/i }).closest("form");
    if (!form) throw new Error("Form tidak ditemukan");
    fireEvent.submit(form);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Nomor izin wajib diisi");
  });
});
