import React from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HistoryWorkspace } from "@/components/history-workspace";

// Package 2B: HistoryWorkspace GET behaviour. Only the router and `fetch` (synthetic responses) are replaced; the real
// HistoryWorkspace, PageHeader, LoadingState, ErrorState and date utilities are rendered and asserted through what a user sees.
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const EMPTY_TITLE = "Chưa có lịch sử hội thoại";
const ERROR_TITLE = "Không thể tải lịch sử hội thoại";
const NOW = new Date().toISOString();
const OLD = "2020-01-02T03:04:05.000Z";
const LIST = [
  {
    id: "c-1",
    title: "Quy trình mở tài khoản",
    status: "ACTIVE",
    updatedAt: NOW,
    messageCount: 4,
    preview: "Hướng dẫn KYC"
  },
  {
    id: "c-2",
    title: "Phân tích hồ sơ vay",
    status: "ACTIVE",
    updatedAt: OLD,
    messageCount: 0,
    preview: null
  }
];

type FetchMock = ReturnType<typeof vi.fn>;
let fetchMock: FetchMock;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
const conversationGets = () =>
  fetchMock.mock.calls.filter(([url]) => String(url) === "/api/conversations");
const searchBox = () => screen.getByRole("textbox", { name: "Tìm kiếm lịch sử hội thoại" });

beforeEach(() => {
  push.mockReset();
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("HistoryWorkspace — list / empty / loading", () => {
  it("GET 200 with conversations shows grouped list and neither empty nor error", async () => {
    fetchMock.mockResolvedValue(json(LIST));
    render(<HistoryWorkspace />);
    expect(await screen.findByText("Quy trình mở tài khoản")).toBeInTheDocument();
    expect(screen.getByText("Phân tích hồ sơ vay")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Hôm nay/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Cũ hơn/ })).toBeInTheDocument();
    expect(screen.queryByText(EMPTY_TITLE)).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(conversationGets()).toHaveLength(1);
    expect(conversationGets()[0][1]?.method ?? "GET").toBe("GET");
  });

  it("opening a conversation keeps the existing behaviour", async () => {
    fetchMock.mockResolvedValue(json(LIST));
    const listener = vi.fn();
    window.addEventListener("app:open-conversation", listener);
    render(<HistoryWorkspace />);
    fireEvent.click(await screen.findByText("Quy trình mở tài khoản"));
    expect(push).toHaveBeenCalledWith("/app?conversation=c-1");
    expect((listener.mock.calls[0][0] as CustomEvent).detail).toBe("c-1");
    window.removeEventListener("app:open-conversation", listener);
  });

  it("GET 200 [] is the genuine empty state", async () => {
    fetchMock.mockResolvedValue(json([]));
    render(<HistoryWorkspace />);
    expect(await screen.findByText(EMPTY_TITLE)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu hội thoại mới" }));
    expect(push).toHaveBeenCalledWith("/app");
  });

  it("shows loading (and neither empty nor error) while the request is pending", async () => {
    const d = deferred<Response>();
    fetchMock.mockReturnValue(d.promise);
    render(<HistoryWorkspace />);
    expect(screen.getByRole("status", { name: "Đang tải lịch sử hội thoại" })).toBeInTheDocument();
    expect(screen.queryByText(EMPTY_TITLE)).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await act(async () => d.resolve(json([])));
    expect(await screen.findByText(EMPTY_TITLE)).toBeInTheDocument();
    expect(
      screen.queryByRole("status", { name: "Đang tải lịch sử hội thoại" })
    ).not.toBeInTheDocument();
  });
});

describe("HistoryWorkspace — failures are errors, never empty", () => {
  it("HTTP 503 shows a safe Vietnamese error with Retry and does not leak the response", async () => {
    fetchMock.mockResolvedValue(
      json(
        {
          error: "pg: password authentication failed for user vab_admin",
          stack: "at Db.connect (/srv/app.js:1)"
        },
        503
      )
    );
    render(<HistoryWorkspace />);
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText(ERROR_TITLE)).toBeInTheDocument();
    expect(within(alert).getByRole("button", { name: "Thử lại" })).toBeEnabled();
    expect(screen.queryByText(EMPTY_TITLE)).not.toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/password|vab_admin|stack|app\.js|503/i);
  });

  it("network failure shows the error state, not empty", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<HistoryWorkspace />);
    expect(await screen.findByRole("alert")).toHaveTextContent(ERROR_TITLE);
    expect(screen.queryByText(EMPTY_TITLE)).not.toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Failed to fetch/);
  });

  it.each([
    ["non-array object", () => json({ conversations: [] })],
    ["null body", () => json(null)],
    ["array with a malformed item", () => json([{ id: 7, title: "x" }])],
    ["array with a null item", () => json([null])],
    [
      "item with non-string preview (would crash search)",
      () => json([{ id: "a", title: "t", preview: 5 }])
    ],
    [
      "non-JSON body on a 200",
      () =>
        new Response("<html>gateway</html>", {
          status: 200,
          headers: { "content-type": "text/html" }
        })
    ]
  ])(
    "bad payload (%s) shows the error state, does not crash and is not empty",
    async (_name, makeResponse) => {
      fetchMock.mockResolvedValue(makeResponse());
      render(<HistoryWorkspace />);
      expect(await screen.findByRole("alert")).toHaveTextContent(ERROR_TITLE);
      expect(screen.queryByText(EMPTY_TITLE)).not.toBeInTheDocument();
      fireEvent.change(searchBox(), { target: { value: "a" } }); // typing after a bad payload must not crash either
      expect(screen.getByRole("alert")).toBeInTheDocument();
    }
  );
});

describe("HistoryWorkspace — retry", () => {
  it("Retry after a failure reloads and shows the list; it only issues GETs", async () => {
    fetchMock.mockResolvedValueOnce(json({}, 503)).mockResolvedValueOnce(json(LIST));
    render(<HistoryWorkspace />);
    fireEvent.click(
      await within(await screen.findByRole("alert")).findByRole("button", { name: "Thử lại" })
    );
    expect(await screen.findByText("Quy trình mở tài khoản")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(conversationGets()).toHaveLength(2);
    expect(fetchMock.mock.calls.every(([, init]) => (init?.method ?? "GET") === "GET")).toBe(true);
  });

  it("Retry that fails again stays in the error state with Retry available", async () => {
    fetchMock
      .mockResolvedValueOnce(json({}, 503))
      .mockRejectedValueOnce(new TypeError("offline"))
      .mockResolvedValueOnce(json([]));
    render(<HistoryWorkspace />);
    fireEvent.click(
      await within(await screen.findByRole("alert")).findByRole("button", { name: "Thử lại" })
    );
    await waitFor(() => expect(conversationGets()).toHaveLength(2));
    const again = await within(await screen.findByRole("alert")).findByRole("button", {
      name: "Thử lại"
    });
    expect(screen.queryByText(EMPTY_TITLE)).not.toBeInTheDocument();
    fireEvent.click(again); // still recoverable after repeated failure
    expect(await screen.findByText(EMPTY_TITLE)).toBeInTheDocument();
  });

  it("while a retry is pending the error and Retry are gone, so clicks cannot stack requests", async () => {
    const d = deferred<Response>();
    fetchMock.mockResolvedValueOnce(json({}, 503)).mockReturnValueOnce(d.promise);
    render(<HistoryWorkspace />);
    const button = await within(await screen.findByRole("alert")).findByRole("button", {
      name: "Thử lại"
    });
    fireEvent.click(button);
    fireEvent.click(button); // double click on the (now detached/disabled) control
    expect(screen.queryByRole("button", { name: "Thử lại" })).not.toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Đang tải lịch sử hội thoại" })).toBeInTheDocument();
    expect(conversationGets()).toHaveLength(2);
    await act(async () => d.resolve(json(LIST)));
    expect(await screen.findByText("Quy trình mở tài khoản")).toBeInTheDocument();
    expect(conversationGets()).toHaveLength(2);
  });

  it("keeps the user's search query across a failed load and a retry", async () => {
    fetchMock.mockResolvedValueOnce(json({}, 503)).mockResolvedValueOnce(json(LIST));
    render(<HistoryWorkspace />);
    await screen.findByRole("alert");
    fireEvent.change(searchBox(), { target: { value: "vay" } });
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("Phân tích hồ sơ vay")).toBeInTheDocument();
    expect(screen.queryByText("Quy trình mở tài khoản")).not.toBeInTheDocument();
    expect(searchBox()).toHaveValue("vay");
  });
});

describe("HistoryWorkspace — late responses and unmount", () => {
  it("a response arriving after unmount does not touch state or log React errors", async () => {
    const d = deferred<Response>();
    fetchMock.mockReturnValue(d.promise);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const { unmount } = render(<HistoryWorkspace />);
    const signal = fetchMock.mock.calls[0][1]?.signal as AbortSignal;
    unmount();
    expect(signal.aborted).toBe(true);
    await act(async () => d.resolve(json(LIST)));
    expect(errors).not.toHaveBeenCalled();
    expect(document.body.textContent).toBe("");
  });

  it("a failure arriving after unmount is ignored too", async () => {
    const d = deferred<Response>();
    fetchMock.mockReturnValue(d.promise);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const { unmount } = render(<HistoryWorkspace />);
    unmount();
    await act(async () => d.reject(new TypeError("late")));
    expect(errors).not.toHaveBeenCalled();
  });

  it("an old (aborted by remount) request cannot overwrite the result of the new mount", async () => {
    const first = deferred<Response>();
    fetchMock.mockReturnValueOnce(first.promise).mockResolvedValueOnce(json([]));
    const a = render(<HistoryWorkspace />);
    a.unmount();
    render(<HistoryWorkspace />);
    expect(await screen.findByText(EMPTY_TITLE)).toBeInTheDocument();
    await act(async () => first.resolve(json(LIST))); // the old response arrives last
    expect(screen.getByText(EMPTY_TITLE)).toBeInTheDocument();
    expect(screen.queryByText("Quy trình mở tài khoản")).not.toBeInTheDocument();
  });
});

describe("HistoryWorkspace — search label and no-results vs empty", () => {
  it("the search box has a native label (not the placeholder) as its accessible name, bound by htmlFor/id", async () => {
    fetchMock.mockResolvedValue(json(LIST));
    render(<HistoryWorkspace />);
    await screen.findByText("Quy trình mở tài khoản");
    const input = searchBox();
    const label = document.querySelector(`label[for="${input.id}"]`);
    expect(input.id).not.toBe("");
    expect(label).toHaveTextContent("Tìm kiếm lịch sử hội thoại");
    expect(input).not.toHaveAttribute("aria-label");
    expect(input).not.toHaveAttribute("aria-labelledby");
    expect(input).toHaveAttribute("placeholder", expect.stringContaining("Tìm kiếm theo tiêu đề"));
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
  });

  // (jsdom does not implement label-click focus; that is observed in the real browser check instead.)
  it("the clear button is named, resets the query and returns focus to the input", async () => {
    fetchMock.mockResolvedValue(json(LIST));
    render(<HistoryWorkspace />);
    await screen.findByText("Quy trình mở tài khoản");
    fireEvent.change(searchBox(), { target: { value: "zzz" } });
    const clear = screen.getByRole("button", { name: "Xóa tìm kiếm" });
    expect(clear.tagName).toBe("BUTTON");
    fireEvent.click(clear);
    expect(searchBox()).toHaveValue("");
    expect(searchBox()).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Xóa tìm kiếm" })).not.toBeInTheDocument();
  });

  it("no search match is a different message from the genuine empty history", async () => {
    fetchMock.mockResolvedValue(json(LIST));
    render(<HistoryWorkspace />);
    await screen.findByText("Quy trình mở tài khoản");
    fireEvent.change(searchBox(), { target: { value: "không-có-gì-khớp" } });
    expect(screen.getByText(/Không tìm thấy hội thoại nào phù hợp/)).toBeInTheDocument();
    expect(screen.queryByText(EMPTY_TITLE)).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("search matches title and preview as before", async () => {
    fetchMock.mockResolvedValue(json(LIST));
    render(<HistoryWorkspace />);
    await screen.findByText("Quy trình mở tài khoản");
    fireEvent.change(searchBox(), { target: { value: "kyc" } });
    expect(screen.getByText("Quy trình mở tài khoản")).toBeInTheDocument();
    expect(screen.queryByText("Phân tích hồ sơ vay")).not.toBeInTheDocument();
  });
});

describe("HistoryWorkspace — a11y & keyboard navigation", () => {
  it("opens a conversation from a native, keyboard-operable button", async () => {
    fetchMock.mockResolvedValue(json(LIST));
    render(<HistoryWorkspace />);
    const row = await screen.findByRole("button", {
      name: "Mở cuộc hội thoại: Quy trình mở tài khoản"
    });
    // A real <button> gets Enter/Space activation and focus from the browser itself.
    expect(row.tagName).toBe("BUTTON");

    fireEvent.click(row);
    expect(push).toHaveBeenCalledWith("/app?conversation=c-1");
  });

  it("does not nest interactive controls inside the open button", async () => {
    fetchMock.mockResolvedValue(json(LIST));
    render(<HistoryWorkspace />);
    const row = await screen.findByRole("button", {
      name: "Mở cuộc hội thoại: Quy trình mở tài khoản"
    });
    expect(row.querySelector("button, a, [role='button'], [tabindex]")).toBeNull();
  });

  it("Enter/Space on the nested action menu button does not navigate the row", async () => {
    fetchMock.mockResolvedValue(json(LIST));
    render(<HistoryWorkspace />);
    await screen.findByText("Quy trình mở tài khoản");
    push.mockClear();

    const menuBtn = screen.getByRole("button", {
      name: "Thao tác hội thoại: Quy trình mở tài khoản"
    });
    fireEvent.keyDown(menuBtn, { key: "Enter" });
    fireEvent.keyDown(menuBtn, { key: " " });
    expect(push).not.toHaveBeenCalled();
  });

  it("exposes aria-haspopup and aria-expanded on action menu, closes on Escape", async () => {
    fetchMock.mockResolvedValue(json(LIST));
    render(<HistoryWorkspace />);
    await screen.findByText("Quy trình mở tài khoản");

    const menuBtn = screen.getByRole("button", {
      name: "Thao tác hội thoại: Quy trình mở tài khoản"
    });
    expect(menuBtn).toHaveAttribute("aria-haspopup", "menu");
    expect(menuBtn).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(menuBtn);
    expect(menuBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menu")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(menuBtn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});
