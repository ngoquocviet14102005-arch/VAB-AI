import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { AccountMenu, formatUserRole } from "./account-menu";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";

const mockReplace = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mockReplace,
    refresh: mockRefresh,
    push: vi.fn()
  })
}));

const mockUser: AuthenticatedUser = {
  id: "usr-01",
  email: "nam.tran@vab.com.vn",
  firstName: "Nam",
  lastName: "Trần",
  roles: ["ADMIN"],
  departmentIds: ["dep-1"],
  departmentCodes: ["IT"]
};

describe("AccountMenu Unit Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("formats Vietnamese role names accurately", () => {
    expect(formatUserRole(["ADMIN"])).toBe("Quản trị viên");
    expect(formatUserRole(["SYSTEM_ADMIN"])).toBe("Quản trị viên");
    expect(formatUserRole(["MANAGER"])).toBe("Quản lý");
    expect(formatUserRole(["EMPLOYEE"])).toBe("Nhân viên");
    expect(formatUserRole([])).toBe("Nhân viên");
  });

  it("renders user full name and role label from authenticated session", () => {
    render(
      <AccountMenu
        user={mockUser}
        isOpen={true}
        onClose={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    expect(screen.getByText("Nam Trần")).toBeInTheDocument();
    expect(screen.getByText(/Quản trị viên/)).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /Cài đặt/i })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /Đăng xuất/i })).toBeInTheDocument();
  });

  it("calls onOpenSettings and onClose when Cài đặt is clicked", () => {
    const onOpenSettings = vi.fn();
    const onClose = vi.fn();

    render(
      <AccountMenu
        user={mockUser}
        isOpen={true}
        onClose={onClose}
        onOpenSettings={onOpenSettings}
      />
    );

    fireEvent.click(screen.getByRole("menuitem", { name: /Cài đặt/i }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when Escape key is pressed", () => {
    const onClose = vi.fn();

    render(
      <AccountMenu
        user={mockUser}
        isOpen={true}
        onClose={onClose}
        onOpenSettings={vi.fn()}
      />
    );

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when clicking outside", () => {
    const onClose = vi.fn();

    render(
      <div>
        <div data-testid="outside">Outside area</div>
        <AccountMenu
          user={mockUser}
          isOpen={true}
          onClose={onClose}
          onOpenSettings={vi.fn()}
        />
      </div>
    );

    fireEvent.mouseDown(screen.getByTestId("outside"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("handles logout API failure gracefully without redirecting", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ error: "Lỗi thu hồi phiên." })
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AccountMenu
        user={mockUser}
        isOpen={true}
        onClose={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("menuitem", { name: /Đăng xuất/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Hệ thống gặp sự cố khi đăng xuất. Vui lòng thử lại.");
    });
  });

  it("handles successful logout by calling router.replace to /login", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      url: "http://localhost:3000/login",
      redirected: true
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AccountMenu
        user={mockUser}
        isOpen={true}
        onClose={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("menuitem", { name: /Đăng xuất/i }));

    await waitFor(
      () => {
        expect(mockReplace).toHaveBeenCalledWith("/login?transition=logout");
      },
      { timeout: 1500 }
    );
  });
});
