import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AppSidebar } from "./app-sidebar";
import type { AuthenticatedUser } from "@/modules/auth/domain/types";

const mockPush = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/app",
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh
  })
}));

const mockUser: AuthenticatedUser = {
  id: "usr-03",
  email: "staff@vab.com.vn",
  firstName: "Văn",
  lastName: "Bùi",
  roles: ["EMPLOYEE"],
  departmentIds: ["dep-3"],
  departmentCodes: ["OPS"]
};

describe("AppSidebar Unit Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders VabLogo, new chat button, and V-Line navigation items", () => {
    render(
      <AppSidebar
        roles={mockUser.roles}
        user={mockUser}
        collapsed={false}
        mobileOpen={false}
        onCollapse={vi.fn()}
        onMobileClose={vi.fn()}
      />
    );

    expect(screen.getByRole("img", { name: "VietABank" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cuộc hội thoại mới" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Hỏi trợ lý" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tình huống" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kho tri thức" })).toBeInTheDocument();
  });

  it("renders collapse toggle with appropriate accessible name based on collapsed state", () => {
    const onCollapse = vi.fn();

    const { rerender } = render(
      <AppSidebar
        roles={mockUser.roles}
        user={mockUser}
        collapsed={false}
        mobileOpen={false}
        onCollapse={onCollapse}
        onMobileClose={vi.fn()}
      />
    );

    const collapseBtn = screen.getByRole("button", { name: "Thu gọn thanh điều hướng" });
    expect(collapseBtn).toBeInTheDocument();
    fireEvent.click(collapseBtn);
    expect(onCollapse).toHaveBeenCalledTimes(1);

    rerender(
      <AppSidebar
        roles={mockUser.roles}
        user={mockUser}
        collapsed={true}
        mobileOpen={false}
        onCollapse={onCollapse}
        onMobileClose={vi.fn()}
      />
    );

    const expandBtn = screen.getByRole("button", { name: "Mở rộng thanh điều hướng" });
    expect(expandBtn).toBeInTheDocument();
  });

  it("renders mobile backdrop and closes mobile drawer on backdrop click or Escape", () => {
    const onMobileClose = vi.fn();

    render(
      <AppSidebar
        roles={mockUser.roles}
        user={mockUser}
        collapsed={false}
        mobileOpen={true}
        onCollapse={vi.fn()}
        onMobileClose={onMobileClose}
      />
    );

    const backdrop = screen.getByRole("button", { name: "Đóng menu điều hướng" });
    expect(backdrop).toBeInTheDocument();
    fireEvent.click(backdrop);
    expect(onMobileClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onMobileClose).toHaveBeenCalledTimes(2);
  });
});
