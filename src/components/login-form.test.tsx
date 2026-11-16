import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LoginForm } from "./login-form";

const mockReplace = vi.fn();
const mockRefresh = vi.fn();
const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mockReplace,
    refresh: mockRefresh,
    push: mockPush
  })
}));

describe("LoginForm Component DOM Rendering", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders email input, password input, and submit button in DOM", () => {
    render(<LoginForm returnTo="/app" />);

    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Mật khẩu$/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Đăng nhập an toàn" })).toBeInTheDocument();
  });

  it("configures form with method=POST and action=/api/auth/login for secure native fallback without URL credentials leak", () => {
    const { container } = render(<LoginForm returnTo="/app/custom" />);

    const form = container.querySelector("form");
    expect(form).not.toBeNull();
    expect(form?.getAttribute("method")?.toUpperCase()).toBe("POST");
    expect(form?.getAttribute("action")).toBe("/api/auth/login");

    const hiddenReturnTo = container.querySelector('input[name="returnTo"]') as HTMLInputElement;
    expect(hiddenReturnTo).not.toBeNull();
    expect(hiddenReturnTo.type).toBe("hidden");
    expect(hiddenReturnTo.value).toBe("/app/custom");
  });

  it("displays translated initialError alert when provided from server redirect", () => {
    render(<LoginForm returnTo="/app" initialError="invalid_credentials" />);

    const alert = screen.getByRole("alert");
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveTextContent("Email hoặc mật khẩu không chính xác.");
  });

  it("renders show/hide password toggle button that changes password input type", () => {
    render(<LoginForm returnTo="/app" />);

    const passwordInput = screen.getByLabelText(/^Mật khẩu$/i) as HTMLInputElement;
    const toggleButton = screen.getByRole("button", { name: /Hiện mật khẩu/i });

    expect(passwordInput.type).toBe("password");
    fireEvent.click(toggleButton);
    expect(passwordInput.type).toBe("text");
    expect(screen.getByRole("button", { name: /Ẩn mật khẩu/i })).toBeInTheDocument();
  });

  it("shows CapsLock warning when CapsLock key is detected", () => {
    render(<LoginForm returnTo="/app" />);

    const passwordInput = screen.getByLabelText(/^Mật khẩu$/i);
    fireEvent.keyDown(passwordInput, {
      key: "A",
      modifierCapsLock: true
    });

    expect(screen.getByText("Caps Lock đang bật.")).toBeInTheDocument();

    fireEvent.blur(passwordInput);
    expect(screen.queryByText("Caps Lock đang bật.")).not.toBeInTheDocument();
  });

  it("renders help button that triggers login help dialog", () => {
    render(<LoginForm returnTo="/app" />);

    const helpBtn = screen.getByRole("button", { name: "Cần hỗ trợ?" });
    expect(helpBtn).toBeInTheDocument();

    fireEvent.click(helpBtn);
    expect(screen.getByRole("heading", { name: "Hỗ trợ đăng nhập" })).toBeInTheDocument();
  });
});

describe("LoginForm Client-Side ReturnTo Route Boundary (P6-R04-01)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sanitizes traversal returnTo (/app/../application) to /app on successful login", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true })
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<LoginForm returnTo="/app/../application" />);
    const form = container.querySelector("form")!;
    fireEvent.submit(form);

    await waitFor(
      () => {
        expect(mockReplace).toHaveBeenCalledWith("/app");
      },
      { timeout: 1500 }
    );

    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it("sanitizes sibling returnTo (/application) to /app on successful login", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true })
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<LoginForm returnTo="/application" />);
    const form = container.querySelector("form")!;
    fireEvent.submit(form);

    await waitFor(
      () => {
        expect(mockReplace).toHaveBeenCalledWith("/app");
      },
      { timeout: 1500 }
    );

    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it("preserves positive nested returnTo with query string (/app/knowledge?tab=regulations)", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true })
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<LoginForm returnTo="/app/knowledge?tab=regulations" />);
    const form = container.querySelector("form")!;
    fireEvent.submit(form);

    await waitFor(
      () => {
        expect(mockReplace).toHaveBeenCalledWith("/app/knowledge?tab=regulations");
      },
      { timeout: 1500 }
    );

    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it("does not navigate when login fails with server error", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: "Email hoặc mật khẩu không chính xác." })
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<LoginForm returnTo="/app" />);
    const form = container.querySelector("form")!;
    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Email hoặc mật khẩu không chính xác.");
    });

    expect(mockReplace).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it("triggers onTransitionStart callback on successful login", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true })
    });
    vi.stubGlobal("fetch", fetchMock);
    const transitionSpy = vi.fn();

    const { container } = render(
      <LoginForm returnTo="/app" onTransitionStart={transitionSpy} />
    );
    const form = container.querySelector("form")!;
    fireEvent.submit(form);

    await waitFor(() => {
      expect(transitionSpy).toHaveBeenCalledTimes(1);
    });
  });

  it("displays safe Vietnamese error on 503 service unavailable", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({ error: "Database down" })
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<LoginForm returnTo="/app" />);
    const form = container.querySelector("form")!;
    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Dịch vụ xác thực tạm thời không khả dụng."
      );
    });
  });

  it("displays safe Vietnamese error on network reject", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("Failed to fetch"));
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<LoginForm returnTo="/app" />);
    const form = container.querySelector("form")!;
    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Không thể kết nối đến dịch vụ xác thực."
      );
    });
  });
});
