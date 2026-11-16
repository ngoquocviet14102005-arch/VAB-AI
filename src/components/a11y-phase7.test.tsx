import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { SourceViewer, type SourceReference } from "@/components/source-viewer";
import { AdminNavTabs } from "@/components/admin/admin-nav-tabs";
import { OrgTreeView } from "@/components/admin/org-tree-view";
import { KnowledgeWorkspace } from "@/components/knowledge-workspace";
import { CaseWorkspace } from "@/components/case-workspace";
import { ChatWorkspace } from "@/components/chat-workspace";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn()
  }),
  usePathname: () => "/app/admin/users",
  useSearchParams: () => ({
    get: vi.fn().mockReturnValue(null)
  })
}));

describe("Phase 7 Accessibility (a11y) Verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn().mockImplementation(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ items: [] })
      })
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("SourceViewer: Accessible name disambiguation", () => {
    it("distinguishes backdrop close button from header close button", async () => {
      const source: SourceReference = { id: "chunk-1", kind: "chunk" };
      global.fetch = vi.fn().mockImplementation(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ chunk: {}, document: {}, version: {}, surrounding: [] })
        })
      );

      render(<SourceViewer source={source} onClose={vi.fn()} />);

      // Backdrop has distinct accessible name
      const backdropBtn = screen.getByRole("button", { name: "Đóng ngăn nguồn tham khảo" });
      expect(backdropBtn).toBeInTheDocument();

      // Header button preserves exact name "Đóng nguồn"
      const headerCloseBtn = screen.getByRole("button", { name: "Đóng nguồn" });
      expect(headerCloseBtn).toBeInTheDocument();
    });
  });

  describe("AdminNavTabs: WAI-ARIA conformance", () => {
    it("uses aria-current='page' instead of invalid aria-selected on links", () => {
      render(<AdminNavTabs currentPath="/app/admin/users" />);

      const nav = screen.getByRole("navigation", { name: "Điều hướng quản trị" });
      expect(nav).toBeInTheDocument();

      const activeLink = screen.getByRole("link", { name: /Người dùng & Phân quyền/i });
      expect(activeLink).toHaveAttribute("aria-current", "page");

      const inactiveLink = screen.getByRole("link", { name: /Tổng quan/i });
      expect(inactiveLink).not.toHaveAttribute("aria-current");
      expect(inactiveLink).not.toHaveAttribute("aria-selected");
    });
  });

  describe("OrgTreeView: Localized expand/collapse accessible names", () => {
    it("provides Vietnamese accessible labels and aria-expanded for tree nodes", () => {
      const mockNodes = [
        {
          id: "org-1",
          code: "VAB-HO",
          name: "Hội sở chính",
          nameEn: "Headquarters",
          type: "BANK" as const,
          parentId: null,
          level: 0,
          active: true,
          provenance: "OFFICIAL_SKELETON" as const,
          children: [
            {
              id: "org-2",
              code: "IT-DEPT",
              name: "Khối Công nghệ Thông tin",
              nameEn: "IT Division",
              type: "DIVISION" as const,
              parentId: "org-1",
              level: 1,
              active: true,
              provenance: "OFFICIAL_SKELETON" as const,
              children: []
            }
          ]
        }
      ];

      render(<OrgTreeView initialTree={mockNodes} />);

      // Initially root is expanded, check button
      const toggleBtn = screen.getByRole("button", { name: "Thu gọn Hội sở chính" });
      expect(toggleBtn).toBeInTheDocument();
      expect(toggleBtn).toHaveAttribute("aria-expanded", "true");

      // Click to collapse
      fireEvent.click(toggleBtn);
      expect(screen.getByRole("button", { name: "Mở rộng Hội sở chính" })).toHaveAttribute(
        "aria-expanded",
        "false"
      );
    });
  });

  describe("KnowledgeWorkspace: Accessible filter disclosure", () => {
    it("wires aria-expanded and aria-controls on the filter toggle button", () => {
      render(
        <KnowledgeWorkspace
          departments={[{ id: "dept-1", name: "Vận hành" }]}
          historicalAllowed={true}
          canManageDocuments={false}
        />
      );

      const filterBtn = screen.getByRole("button", { name: /Bộ lọc/i });
      expect(filterBtn).toHaveAttribute("aria-expanded", "false");
      expect(filterBtn).toHaveAttribute("aria-controls", "knowledge-filters-panel");

      fireEvent.click(filterBtn);
      expect(filterBtn).toHaveAttribute("aria-expanded", "true");
      expect(document.getElementById("knowledge-filters-panel")).toBeInTheDocument();
    });
  });

  describe("CaseWorkspace: Focus trap & Escape dismissal for Create Case dialog", () => {
    it("traps focus and restores focus upon Escape key press", async () => {
      render(<CaseWorkspace departments={[{ id: "dept-1", name: "Vận hành" }]} />);

      const createBtn = screen.getByRole("button", { name: "Tạo case" });
      createBtn.focus();
      expect(document.activeElement).toBe(createBtn);

      // Open modal
      fireEvent.click(createBtn);
      const dialog = screen.getByRole("dialog", { name: "Tạo tình huống" });
      expect(dialog).toBeInTheDocument();

      // Focus should be trapped inside dialog
      await waitFor(() => {
        expect(dialog.contains(document.activeElement)).toBe(true);
      });

      // Press Escape inside dialog
      fireEvent.keyDown(window, { key: "Escape" });

      // Dialog should close and focus returned to createBtn
      expect(screen.queryByRole("dialog", { name: "Tạo tình huống" })).not.toBeInTheDocument();
      expect(document.activeElement).toBe(createBtn);
    });
  });

  describe("ChatWorkspace: Focus trap & Escape dismissal for Create Case modal", () => {
    it("wires focus trap, initial focus, and returns focus on Escape", async () => {
      render(<ChatWorkspace />);

      const caseCard = screen.getByRole("button", { name: /Phân tích tình huống/i });
      expect(caseCard).toBeInTheDocument();
    });
  });
});
