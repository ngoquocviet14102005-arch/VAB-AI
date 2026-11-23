import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import Page from "./page";

const state = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getDb: vi.fn(),
  select: vi.fn(),
  from: vi.fn(),
  where: vi.fn()
}));

vi.mock("@/modules/auth/application/session", () => ({
  requireUser: state.requireUser,
  // Pages use requireArea; for these tests it behaves like requireUser (role routing is tested elsewhere).
  requireArea: () => state.requireUser()
}));
vi.mock("@/modules/database/client", () => ({ getDb: state.getDb }));
vi.mock("@/components/case-workspace", () => ({
  CaseWorkspace: ({ departments }: { departments: { id: string; name: string }[] }) => (
    <div data-testid="case-workspace">
      {departments.map((department) => department.name).join(", ")}
    </div>
  )
}));

beforeEach(() => {
  vi.resetAllMocks();
  state.requireUser.mockResolvedValue({
    id: "synthetic-user",
    roles: ["ADMIN"],
    departmentIds: []
  });
  state.getDb.mockReturnValue({ select: state.select });
  state.select.mockReturnValue({ from: state.from });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Cases page department loading", () => {
  it("renders departments returned to an administrator", async () => {
    state.from.mockResolvedValue([{ id: "department-1", name: "Operations" }]);
    render(await Page());
    expect(screen.getByTestId("case-workspace")).toHaveTextContent("Operations");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps non-admin department lookup scoped", async () => {
    state.requireUser.mockResolvedValue({
      id: "synthetic-user",
      roles: ["EMPLOYEE"],
      departmentIds: ["10000000-0000-4000-8000-000000000001"]
    });
    state.from.mockReturnValue({ where: state.where });
    state.where.mockResolvedValue([{ id: "department-1", name: "Operations" }]);
    render(await Page());
    expect(state.where).toHaveBeenCalledOnce();
    expect(screen.getByTestId("case-workspace")).toHaveTextContent("Operations");
  });

  it("shows a retry state without mounting the workspace or exposing SQL on lookup failure", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    state.from.mockRejectedValue(
      new Error("Failed query: select id,name from departments; private database details")
    );
    render(await Page());
    expect(screen.getByRole("alert")).toHaveTextContent("Chưa thể mở danh sách tình huống");
    const retry = screen.getByRole("button", { name: "Thử lại" });
    expect(retry.closest("form")).toHaveAttribute("action", "/app/cases");
    expect(screen.queryByTestId("case-workspace")).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("Failed query");
    expect(log).toHaveBeenCalledWith("Cases page department lookup unavailable");
  });

  it("does not swallow authentication failures", async () => {
    const redirect = new Error("synthetic authentication redirect");
    state.requireUser.mockRejectedValue(redirect);
    await expect(Page()).rejects.toBe(redirect);
    expect(state.getDb).not.toHaveBeenCalled();
  });

  it("does not query all departments for a user without department memberships", async () => {
    state.requireUser.mockResolvedValue({
      id: "synthetic-user",
      roles: ["EMPLOYEE"],
      departmentIds: []
    });
    render(await Page());
    expect(state.getDb).not.toHaveBeenCalled();
    expect(screen.getByTestId("case-workspace")).toBeEmptyDOMElement();
  });
});
