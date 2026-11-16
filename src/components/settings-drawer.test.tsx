import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SettingsDrawer } from "./settings-drawer";
import { ThemeProvider } from "./theme-provider";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";

const mockUser: AuthenticatedUser = {
  id: "usr-02",
  email: "linh.le@vab.com.vn",
  firstName: "Linh",
  lastName: "Lê",
  roles: ["MANAGER"],
  departmentIds: ["dep-2"],
  departmentCodes: ["RISK"]
};

describe("SettingsDrawer Unit Tests", () => {
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    vi.clearAllMocks();
    originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn()
    }));
  });

  afterEach(() => {
    if (typeof window !== "undefined") {
      window.matchMedia = originalMatchMedia;
    }
  });

  it("renders settings drawer dialog with accessible title and user details", () => {
    render(
      <ThemeProvider initialTheme="light">
        <SettingsDrawer
          open={true}
          onClose={vi.fn()}
          user={mockUser}
        />
      </ThemeProvider>
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-labelledby", "settings-drawer-title");

    expect(screen.getByText("Linh Lê")).toBeInTheDocument();
    expect(screen.getByText(/Quản lý/)).toBeInTheDocument();
    expect(screen.getByLabelText("Chế độ màu")).toBeInTheDocument();
    expect(screen.getByLabelText(/Giảm chuyển động/i)).toBeInTheDocument();
  });

  it("calls onClose when close button is clicked", () => {
    const onClose = vi.fn();

    render(
      <ThemeProvider initialTheme="light">
        <SettingsDrawer
          open={true}
          onClose={onClose}
          user={mockUser}
        />
      </ThemeProvider>
    );

    const closeBtn = screen.getByRole("button", { name: "Đóng cài đặt" });
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when Escape key is pressed", () => {
    const onClose = vi.fn();

    render(
      <ThemeProvider initialTheme="light">
        <SettingsDrawer
          open={true}
          onClose={onClose}
          user={mockUser}
        />
      </ThemeProvider>
    );

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("updates theme preference when selecting a different color mode", () => {
    render(
      <ThemeProvider initialTheme="light">
        <SettingsDrawer
          open={true}
          onClose={vi.fn()}
          user={mockUser}
        />
      </ThemeProvider>
    );

    const themeSelect = screen.getByLabelText("Chế độ màu") as HTMLSelectElement;
    expect(themeSelect.value).toBe("light");

    fireEvent.change(themeSelect, { target: { value: "dark" } });
    expect(themeSelect.value).toBe("dark");
  });

  it("toggles reduced motion checkbox safely", () => {
    render(
      <ThemeProvider initialTheme="light">
        <SettingsDrawer
          open={true}
          onClose={vi.fn()}
          user={mockUser}
        />
      </ThemeProvider>
    );

    const motionCheckbox = screen.getByLabelText(/Giảm chuyển động/i) as HTMLInputElement;
    const initialChecked = motionCheckbox.checked;

    fireEvent.click(motionCheckbox);
    expect(motionCheckbox.checked).toBe(!initialChecked);
  });
});
