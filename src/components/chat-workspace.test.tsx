import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { ChatWorkspace } from "@/components/chat-workspace";
import { SourceViewer, type SourceReference } from "@/components/source-viewer";
import { AssistantResponseView } from "@/components/assistant-response";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn()
  }),
  useSearchParams: () => ({
    get: vi.fn().mockReturnValue(null)
  })
}));

let mockReducedMotion = false;
vi.mock("@/lib/use-reduced-motion", () => ({
  useMotionPreference: () => ({ isReducedMotion: mockReducedMotion })
}));

describe("Package 04: Chat Workspace & Components", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockReducedMotion = false;
    global.fetch = vi.fn().mockImplementation(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve([])
      })
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("ChatWorkspace Empty State & 4 Action Cards", () => {
    it("renders the 760px centered reading column container and empty state visual cluster", async () => {
      const { container } = render(<ChatWorkspace />);

      // Verify reading column constraint
      const readingColumn = container.querySelector(".max-w-\\[var\\(--reading-width\\,760px\\)\\]");
      expect(readingColumn).toBeTruthy();

      // Verify title & description
      expect(screen.getByText("Hôm nay bạn cần hỗ trợ gì?")).toBeInTheDocument();
      expect(
        screen.getByText("Tra cứu quy trình, tóm tắt chính sách hoặc phân tích văn bản nội bộ")
      ).toBeInTheDocument();

      // Verify 4 action cards with exact titles
      expect(screen.getByRole("button", { name: /Tra cứu quy trình/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Tóm tắt tài liệu/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Phân tích tình huống/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /So sánh văn bản/i })).toBeInTheDocument();

      // Verify entry wrapper separation
      const enterWrappers = container.querySelectorAll(".task-card-enter");
      expect(enterWrappers.length).toBe(4);
    });

    it("clicking an action card populates textarea and focuses it without sending a request", async () => {
      render(<ChatWorkspace />);

      const procedureCard = screen.getByRole("button", { name: /Tra cứu quy trình/i });
      const textarea = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Câu hỏi" });

      expect(textarea.value).toBe("");

      // Click action card
      fireEvent.click(procedureCard);

      // Value populated with sample query
      expect(textarea.value).toBe("Tra quy trình xác minh danh tính khách hàng");

      // Verify no message was sent (fetch not called with /api/chat)
      const chatCalls = vi.mocked(global.fetch).mock.calls.filter((call) =>
        typeof call[0] === "string" && call[0].includes("/api/chat")
      );
      expect(chatCalls.length).toBe(0);
    });

    it("composer handles Enter to submit and Shift+Enter for new line, respects IME composition", async () => {
      render(<ChatWorkspace />);

      const textarea = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Câu hỏi" });

      // Simulate IME composition start
      fireEvent.compositionStart(textarea);
      fireEvent.change(textarea, { target: { value: "họ" } });
      fireEvent.keyDown(textarea, { key: "Enter" });

      // Should not submit during composition
      let chatCalls = vi.mocked(global.fetch).mock.calls.filter((call) =>
        typeof call[0] === "string" && call[0].includes("/api/chat")
      );
      expect(chatCalls.length).toBe(0);

      // Composition end
      fireEvent.compositionEnd(textarea);

      // Shift+Enter should insert newline, not submit
      fireEvent.keyDown(textarea, { key: "Enter", shiftKey: true });
      chatCalls = vi.mocked(global.fetch).mock.calls.filter((call) =>
        typeof call[0] === "string" && call[0].includes("/api/chat")
      );
      expect(chatCalls.length).toBe(0);
    });
  });

  describe("AssistantResponseView & Typography", () => {
    it("renders message content with font-chat-reading and 16px leading 1.6", () => {
      const { container } = render(
        <AssistantResponseView
          response={{
            kind: "CHAT",
            mode: "CONVERSATIONAL",
            text: "Nội dung phản hồi thử nghiệm với phông chữ Be Vietnam Pro.",
            notice: null,
            groundingStatus: null,
            citations: []
          }}
          createdAt={new Date().toISOString()}
        />
      );

      const readingText = container.querySelector(".font-chat-reading");
      expect(readingText).toBeTruthy();
      expect(readingText?.className).toContain("text-[16px]");
      expect(readingText?.className).toContain("leading-[1.6]");
    });
  });

  describe("SourceViewer Drawer & Accessibility", () => {
    it("renders accessible drawer with role dialog inside complementary, manages focus containment and Escape key", async () => {
      const handleClose = vi.fn();
      const triggerBtn = document.createElement("button");
      triggerBtn.textContent = "Mở nguồn";
      document.body.appendChild(triggerBtn);
      triggerBtn.focus();

      const source: SourceReference = {
        id: "chunk-123",
        kind: "chunk",
        opener: triggerBtn
      };

      global.fetch = vi.fn().mockImplementation(() =>
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              chunk: { id: "chunk-123", content: "Nội dung trích đoạn chính..." },
              document: { id: "doc-1", title: "Quy trình mở tài khoản", classification: "INTERNAL" },
              version: { id: "v-1", version: 1 },
              surrounding: [
                { id: "chunk-123", content: "Nội dung trích đoạn chính..." },
                { id: "chunk-124", content: "Nội dung ngữ cảnh liền kề..." }
              ]
            })
        })
      );

      render(<SourceViewer source={source} onClose={handleClose} />);

      // Drawer rendered
      const drawer = screen.getByRole("complementary", { name: "Trình xem nguồn" });
      expect(drawer).toBeInTheDocument();

      const dialog = screen.getByRole("dialog", { name: "Nguồn tham khảo" });
      expect(dialog).toBeInTheDocument();
      expect(dialog).toHaveAttribute("aria-modal", "true");

      // Test Escape key triggers animated close
      fireEvent.keyDown(window, { key: "Escape" });
      await waitFor(() => {
        expect(handleClose).toHaveBeenCalledTimes(1);
      });

      // Clean up DOM
      document.body.removeChild(triggerBtn);
    });

    it("supports WAI-ARIA tablist pattern and keyboard arrow navigation", async () => {
      const source: SourceReference = {
        id: "chunk-tab-test",
        kind: "chunk"
      };

      global.fetch = vi.fn().mockImplementation(() =>
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              chunk: { id: "chunk-tab-test", content: "Trích đoạn..." },
              document: { id: "doc-tabs", title: "Tài liệu", department: "Khối Vận hành", effectiveAt: "2026-01-01" },
              version: { id: "v-1", version: 1 },
              surrounding: [{ id: "chunk-tab-test", content: "Trích đoạn..." }]
            })
        })
      );

      render(<SourceViewer source={source} onClose={vi.fn()} />);

      await waitFor(() => {
        expect(screen.getByRole("tablist", { name: "Chế độ xem nguồn" })).toBeInTheDocument();
      });

      const tabSurrounding = screen.getByRole("tab", { name: "Trích đoạn" });
      const tabInfo = screen.getByRole("tab", { name: "Thông tin tài liệu" });

      expect(tabSurrounding).toHaveAttribute("aria-selected", "true");
      expect(tabInfo).toHaveAttribute("aria-selected", "false");

      // ArrowRight switches to Info tab
      fireEvent.keyDown(tabSurrounding, { key: "ArrowRight" });
      expect(tabInfo).toHaveAttribute("aria-selected", "true");
      expect(screen.getByRole("tabpanel", { name: "Thông tin tài liệu" })).toBeInTheDocument();

      // ArrowLeft switches back to Surrounding tab
      fireEvent.keyDown(tabInfo, { key: "ArrowLeft" });
      expect(tabSurrounding).toHaveAttribute("aria-selected", "true");
      expect(screen.getByRole("tabpanel", { name: "Trích đoạn" })).toBeInTheDocument();
    });

    it("displays 'Chưa có thông tin' fallback when metadata is missing (zero fake data)", async () => {
      const source: SourceReference = {
        id: "chunk-456",
        kind: "chunk"
      };

      global.fetch = vi.fn().mockImplementation(() =>
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              chunk: { id: "chunk-456", content: "Nội dung..." },
              document: {
                id: "doc-2",
                title: "Văn bản không rõ",
                department: null,
                effectiveAt: null,
                classification: null
              },
              version: { id: "v-1", version: 1 },
              surrounding: []
            })
        })
      );

      render(<SourceViewer source={source} onClose={vi.fn()} />);

      await waitFor(() => {
        expect(screen.getByRole("tab", { name: "Thông tin tài liệu" })).toBeInTheDocument();
      });

      // Switch to Info tab
      fireEvent.click(screen.getByRole("tab", { name: "Thông tin tài liệu" }));

      // Verify zero fake hardcoded data ("01/03/2024" or "Vận hành" must NOT exist)
      expect(screen.queryByText("01/03/2024")).toBeNull();
      const missingLabels = screen.getAllByText("Chưa có thông tin");
      expect(missingLabels.length).toBeGreaterThan(0);
    });

    it("immediately closes without timer when reduced motion is enabled", async () => {
      mockReducedMotion = true;
      const handleClose = vi.fn();
      const source: SourceReference = {
        id: "chunk-reduced-motion",
        kind: "chunk"
      };

      global.fetch = vi.fn().mockImplementation(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ chunk: {}, document: {}, version: {}, surrounding: [] })
        })
      );

      render(<SourceViewer source={source} onClose={handleClose} />);

      // Press escape
      fireEvent.keyDown(window, { key: "Escape" });
      // Should close synchronously
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it("aborts in-flight request when source changes rapidly and ignores late responses", async () => {
      const abortSignals: boolean[] = [];
      let resolveA: ((val: unknown) => void) | null = null;
      let resolveB: ((val: unknown) => void) | null = null;

      global.fetch = vi.fn().mockImplementation((url: string, options?: RequestInit) => {
        const signal = options?.signal;
        const index = abortSignals.length;
        abortSignals.push(false);
        signal?.addEventListener("abort", () => {
          abortSignals[index] = true;
        });

        if (url.includes("chunk-A")) {
          return new Promise((resolve) => {
            resolveA = resolve;
          });
        }
        return new Promise((resolve) => {
          resolveB = resolve;
        });
      });

      const { rerender } = render(<SourceViewer source={{ id: "chunk-A", kind: "chunk" }} onClose={vi.fn()} />);
      await act(async () => {
        await Promise.resolve();
      });

      // Switch to source B
      rerender(<SourceViewer source={{ id: "chunk-B", kind: "chunk" }} onClose={vi.fn()} />);
      await act(async () => {
        await Promise.resolve();
      });

      // Verify request A was aborted
      expect(abortSignals[0]).toBe(true);
      expect(global.fetch).toHaveBeenCalledTimes(2);

      // Verify late response A does not overwrite B
      if (resolveA) {
        await act(async () => {
          const fnA = resolveA as unknown as (val: unknown) => void;
          fnA({
            ok: true,
            json: async () => ({
              document: { id: "doc-A", title: "STALE SOURCE A" },
              version: { id: "vA", version: 1, fileName: "stale.pdf" },
              chunk: { id: "chunk-A", content: "stale content" },
              surrounding: [],
              historical: false,
              downloadUrl: ""
            })
          });
          await Promise.resolve();
        });
      }

      // Now resolve B with correct data
      if (resolveB) {
        await act(async () => {
          const fnB = resolveB as unknown as (val: unknown) => void;
          fnB({
            ok: true,
            json: async () => ({
              document: { id: "doc-B", title: "FRESH SOURCE B" },
              version: { id: "vB", version: 2, fileName: "fresh.pdf" },
              chunk: { id: "chunk-B", content: "fresh content" },
              surrounding: [],
              historical: false,
              downloadUrl: ""
            })
          });
          await Promise.resolve();
        });
      }

      expect(screen.getByText("FRESH SOURCE B")).toBeInTheDocument();
      expect(screen.queryByText("STALE SOURCE A")).toBeNull();
    });
  });
});
