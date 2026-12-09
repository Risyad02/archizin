// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "../../../test/renderWithProviders";
import { useAuthStore } from "../../../store/authStore";

vi.mock("../service", () => ({
  login: vi.fn(),
}));

const mockNavigate = vi.fn();
vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return { ...actual, useNavigate: () => mockNavigate };
});

import { login } from "../service";
import { LoginPage } from "./LoginPage";

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.getState().setUser(null);
});

afterEach(() => {
  cleanup();
});

describe("LoginPage", () => {
  it("menampilkan pesan error role='alert' saat login gagal", async () => {
    vi.mocked(login).mockRejectedValue(new Error("Username atau password salah"));
    renderWithProviders(<LoginPage />);

    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "admin" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "salah123" } });
    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Username atau password salah");
    expect(useAuthStore.getState().currentUser).toBeNull();
  });

  it("menyimpan user ke authStore dan redirect ke '/' saat login berhasil", async () => {
    vi.mocked(login).mockResolvedValue({
      id: 1,
      username: "admin",
      full_name: "Administrator",
      role: "ADMIN",
    });
    renderWithProviders(<LoginPage />);

    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "admin" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "rahasia123" } });
    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));

    await waitFor(() => {
      expect(useAuthStore.getState().currentUser?.username).toBe("admin");
      expect(mockNavigate).toHaveBeenCalledWith("/", { replace: true });
    });
  });
});
