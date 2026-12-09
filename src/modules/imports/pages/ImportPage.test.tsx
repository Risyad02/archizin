// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { renderWithProviders } from "../../../test/renderWithProviders";
import { useAuthStore } from "../../../store/authStore";

vi.mock("../../permit-types/service", () => ({
  getActivePermitTypes: vi.fn(),
}));
vi.mock("../../permit-status/service", () => ({
  getStatusOptions: vi.fn(),
}));
vi.mock("../../custom-fields/service", () => ({
  getFieldsForPermitType: vi.fn().mockResolvedValue([]),
  getAllOptionsForDefinitions: vi.fn().mockResolvedValue([]),
}));
vi.mock("../service", () => ({
  executeImportBatch: vi.fn(),
  getImportHistory: vi.fn().mockResolvedValue([]),
  getImportErrorReport: vi.fn().mockResolvedValue([]),
  undoImport: vi.fn(),
}));
vi.mock("@tauri-apps/plugin-dialog", () => ({
  confirm: vi.fn().mockResolvedValue(false),
}));

import { getActivePermitTypes } from "../../permit-types/service";
import { getStatusOptions } from "../../permit-status/service";
import { ImportPage } from "./ImportPage";

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.getState().setUser({
    id: 1,
    username: "admin",
    full_name: "Admin",
    role: "ADMIN",
  });
  vi.mocked(getActivePermitTypes).mockResolvedValue([
    { id: 1, code: "SIUP", name: "SIUP", description: null, is_active: 1 },
  ]);
  vi.mocked(getStatusOptions).mockResolvedValue([
    { id: 3, code: "aktif", label: "Aktif", color: "#22c55e", sort_order: 2 },
  ]);
});

afterEach(() => {
  cleanup();
});

describe("ImportPage", () => {
  it("merender halaman impor, membaca berkas CSV, dan menampilkan pratinjau serta hasil validasi", async () => {
    renderWithProviders(<ImportPage />);

    const fileInput = await screen.findByLabelText(/1\. Pilih Berkas/i);
    const csvContent = "Nomor Izin,Nama Pemohon,Jenis Izin,Status\n001/IMP,PT Maju,SIUP,Aktif\n";
    const file = new File([csvContent], "data.csv", { type: "text/csv" });
    Object.defineProperty(file, "text", {
      value: () => Promise.resolve(csvContent),
    });

    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(await screen.findByText(/2\. Pemetaan Kolom \(1 baris data\)/i)).toBeInTheDocument();
    expect(screen.getByText(/1 baris siap diimpor/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Mulai Impor \(1 baris\)/i })).toBeEnabled();
  });
});
