"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, MoreVertical, Search, Trash2, X } from "lucide-react";
import { SummaryIcon } from "@/components/icons/v-line-icons";
import { ErrorState, LoadingState } from "@/components/states";
import { formatHistoryDateTime, formatRelativeDateGroup } from "@/lib/date-utils";

const PRIMARY_ACTION_STYLE = { background: "var(--blue)", borderColor: "var(--blue)", color: "var(--on-blue)" } as const;

const HISTORY_LOAD_ERROR_TITLE = "Không thể tải lịch sử hội thoại";
const HISTORY_LOAD_ERROR_DESCRIPTION = "Vui lòng thử lại sau ít phút. Nếu lỗi tiếp diễn, hãy liên hệ quản trị viên.";

type LoadStatus = "loading" | "ready" | "error";

function isOptionalString(value: unknown) {
  return value === undefined || value === null || typeof value === "string";
}

/** Only a payload with the shape the list renders may become the list. Anything else is an error, never "empty". */
function parseConversationList(data: unknown): ConversationItem[] | null {
  if (!Array.isArray(data)) return null;
  for (const item of data) {
    if (!item || typeof item !== "object") return null;
    const c = item as Record<string, unknown>;
    if (typeof c.id !== "string" || typeof c.title !== "string") return null;
    if (!isOptionalString(c.updatedAt) || !isOptionalString(c.createdAt) || !isOptionalString(c.preview)) return null;
    if (c.messageCount !== undefined && c.messageCount !== null && typeof c.messageCount !== "number") return null;
  }
  return data as ConversationItem[];
}

type ConversationItem = {
  id: string;
  title: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
  messageCount?: number;
  preview?: string | null;
};

export function HistoryWorkspace({
  initialConversations
}: {
  initialConversations?: ConversationItem[];
} = {}) {
  const router = useRouter();
  const [conversations, setConversations] = useState<ConversationItem[]>(initialConversations ?? []);
  const [status, setStatus] = useState<LoadStatus>(initialConversations ? "ready" : "loading");
  const [query, setQuery] = useState("");
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  // `generation` identifies the one request whose result may still be applied; `inFlight` stops a second GET starting
  // while one is pending. Unmount (or a newer request) invalidates the generation and aborts the old request.
  const generationRef = useRef(0);
  const inFlightRef = useRef<AbortController | null>(null);

  // Resolves to the validated list, `null` for any failure, or `undefined` when nothing may be applied (a request is already
  // pending, or this one was superseded/unmounted). It never sets state itself; callers apply the result.
  const requestList = useCallback(async (): Promise<ConversationItem[] | null | undefined> => {
    if (inFlightRef.current) return undefined;
    const controller = new AbortController();
    inFlightRef.current = controller;
    const generation = ++generationRef.current;
    let next: ConversationItem[] | null = null;
    try {
      const res = await fetch("/api/conversations", { method: "GET", signal: controller.signal });
      if (res.ok) next = parseConversationList(await res.json());
    } catch {
      next = null; // network failure, abort, or a body that is not JSON: all are errors, none is "empty"
    }
    if (generation !== generationRef.current) return undefined; // unmounted or superseded: never overwrite newer state
    inFlightRef.current = null;
    return next;
  }, []);

  const applyResult = useCallback((result: ConversationItem[] | null | undefined) => {
    if (result === undefined) return;
    if (result) {
      setConversations(result);
      setStatus("ready");
    } else {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    if (initialConversations) return;
    void requestList().then(applyResult);
    return () => {
      generationRef.current += 1;
      inFlightRef.current?.abort();
      inFlightRef.current = null;
    };
  }, [requestList, applyResult, initialConversations]);

  useEffect(() => {
    if (!actionMenuId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActionMenuId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [actionMenuId]);

  const loading = status === "loading";

  // Retry is only another GET of the list. A pending request makes it a no-op, so clicks cannot stack requests.
  const handleRetry = useCallback(() => {
    if (inFlightRef.current) return;
    setStatus("loading");
    void requestList().then(applyResult);
  }, [requestList, applyResult]);

  const filtered = useMemo(() => {
    if (!query.trim()) return conversations;
    const lower = query.toLowerCase();
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(lower) ||
        (c.preview && c.preview.toLowerCase().includes(lower))
    );
  }, [conversations, query]);

  const grouped = useMemo(() => {
    const order: Array<"Hôm nay" | "Hôm qua" | "7 ngày trước" | "Cũ hơn"> = [
      "Hôm nay",
      "Hôm qua",
      "7 ngày trước",
      "Cũ hơn"
    ];
    const map = new Map<string, ConversationItem[]>();
    for (const key of order) {
      map.set(key, []);
    }

    for (const item of filtered) {
      const groupKey = formatRelativeDateGroup(item.updatedAt);
      const list = map.get(groupKey) ?? [];
      list.push(item);
      map.set(groupKey, list);
    }

    return order
      .map((key) => ({ key, items: map.get(key) ?? [] }))
      .filter((g) => g.items.length > 0);
  }, [filtered]);

  async function handleDelete(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (!window.confirm("Bạn có chắc chắn muốn xóa cuộc hội thoại này?")) return;
    setDeletingId(id);
    setActionMenuId(null);
    try {
      const res = await fetch(`/api/conversations/${id}`, { method: "DELETE" });
      if (res.ok) {
        setConversations((prev) => prev.filter((c) => c.id !== id));
      }
    } catch {
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="chat-workspace w-full max-w-[930px] mx-auto py-1">
      {/* Workspace Heading matching prototype */}
      <header className="workspace-heading mb-6">
        <h1 id="history-title" tabIndex={-1} className="text-[25px] font-semibold tracking-[-0.03em] leading-[1.3] text-[var(--ink)]">
          Lịch sử hội thoại
        </h1>
        <p className="text-[12px] text-[var(--muted)] mt-2">
          Tiếp tục các cuộc trao đổi trước đây của bạn.
        </p>
      </header>

      {/* Search Bar: a real <label> bound by htmlFor/id gives the input its accessible name; the placeholder is only a hint. */}
      <div className="mb-6 max-w-[570px]">
        <div className="relative">
          <label htmlFor="history-search-input" className="sr-only">
            Tìm kiếm lịch sử hội thoại
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            size={16}
          />
          <input
            id="history-search-input"
            ref={searchInputRef}
            name="history-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm kiếm theo tiêu đề hoặc nội dung hội thoại…"
            className="w-full rounded-lg border border-[var(--input-line)] bg-[var(--surface)] py-2.5 pl-9 pr-9 text-[13px] text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--blue)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                searchInputRef.current?.focus();
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--muted)] hover:text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
              aria-label="Xóa tìm kiếm"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Loading */}
      {loading && <LoadingState label="Đang tải lịch sử hội thoại" />}

      {/* Error: HTTP failure, network failure or an unusable payload. Never shown as "empty". */}
      {status === "error" && (
        <ErrorState
          title={HISTORY_LOAD_ERROR_TITLE}
          description={HISTORY_LOAD_ERROR_DESCRIPTION}
          onRetry={handleRetry}
        />
      )}

      {/* Empty State: only after a successful response whose valid payload is [] */}
      {status === "ready" && conversations.length === 0 && (
        <div className="workspace-empty py-10 px-4 text-center border border-[var(--line)] rounded-xl bg-[var(--surface)] text-[var(--muted)]">
          <h3 className="text-base font-bold text-[var(--ink)]">Chưa có lịch sử hội thoại</h3>
          <p className="mt-1 text-[13px] text-[var(--muted)]">
            Bắt đầu cuộc hội thoại mới tại Hỏi trợ lý để tra cứu quy trình hoặc xử lý tình huống nghiệp vụ.
          </p>
          <button
            type="button"
            onClick={() => router.push("/app")}
            className="btn-primary mt-4 text-xs"
            style={PRIMARY_ACTION_STYLE}
          >
            Bắt đầu hội thoại mới
          </button>
        </div>
      )}

      {/* No Search Results */}
      {status === "ready" && conversations.length > 0 && filtered.length === 0 && (
        <div className="workspace-empty py-10 px-4 text-center border border-[var(--line)] rounded-xl bg-[var(--surface)] text-[var(--muted)]">
          <p className="text-[13px]">Không tìm thấy hội thoại nào phù hợp với từ khóa &ldquo;{query}&rdquo;.</p>
        </div>
      )}

      {/* Grouped Chronological List with workspace-row */}
      {status === "ready" && grouped.length > 0 && (
        <div className="space-y-6">
          {grouped.map((group) => (
            <section key={group.key} className="space-y-2">
              <h2 className="flex items-center gap-2 text-xs font-semibold text-[var(--muted)] uppercase tracking-wider px-1">
                <Calendar size={13} className="text-[var(--blue)]" />
                <span>{group.key}</span>
                <span className="text-[11px] font-normal text-[var(--muted)]">({group.items.length})</span>
              </h2>
              <div className="workspace-list border border-[var(--line)] rounded-xl overflow-hidden bg-[var(--surface)] shadow-sm">
                {group.items.map((c) => (
                  <div
                    key={c.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Mở cuộc hội thoại: ${c.title}`}
                    onClick={() => {
                      router.push(`/app?conversation=${c.id}`);
                      window.dispatchEvent(
                        new CustomEvent("app:open-conversation", { detail: c.id })
                      );
                    }}
                    onKeyDown={(e) => {
                      // Ignore keys bubbling from the nested action menu / menu items.
                      if (e.target !== e.currentTarget) return;
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        router.push(`/app?conversation=${c.id}`);
                        window.dispatchEvent(
                          new CustomEvent("app:open-conversation", { detail: c.id })
                        );
                      }
                    }}
                    className="workspace-row flex items-center justify-between gap-3.5 w-full min-w-0 text-left border-b border-[var(--line)] last:border-b-0 bg-transparent p-4 sm:p-[18px] text-[var(--ink)] hover:bg-[var(--surface-soft)] transition-colors cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] focus-visible:ring-inset"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <SummaryIcon size={28} className="text-[var(--ink)] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <strong className="text-[13px] font-semibold text-[var(--ink)] truncate">
                            {c.title}
                          </strong>
                          {typeof c.messageCount === "number" && c.messageCount > 0 && (
                            <span className="shrink-0 rounded-full bg-[var(--surface-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted)]">
                              {c.messageCount} tin nhắn
                            </span>
                          )}
                        </div>
                        <small className="block text-[11px] text-[var(--muted)] mt-1 truncate">
                          {formatHistoryDateTime(c.updatedAt)} · {c.preview || "Nội dung cuộc hội thoại"}
                        </small>
                      </div>
                    </div>

                    {/* Right side: Timestamp & Overflow Menu & Arrow */}
                    <div
                      className="flex shrink-0 items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="relative">
                        <button
                          type="button"
                          aria-label={`Thao tác hội thoại: ${c.title}`}
                          title="Thao tác"
                          aria-haspopup="menu"
                          aria-expanded={actionMenuId === c.id}
                          disabled={deletingId === c.id}
                          onClick={() =>
                            setActionMenuId((currentId) => (currentId === c.id ? null : c.id))
                          }
                          className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
                        >
                          <MoreVertical size={16} />
                        </button>

                        {actionMenuId === c.id && (
                          <div
                            role="menu"
                            className="absolute right-0 top-full z-20 mt-1 min-w-36 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-1 shadow-lg"
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={(e) => handleDelete(c.id, e)}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-[var(--error)] hover:bg-[var(--error-bg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
                            >
                              <Trash2 size={13} />
                              <span>Xóa hội thoại</span>
                            </button>
                          </div>
                        )}
                      </div>
                      <span className="workspace-arrow text-[17px] text-[var(--blue)] shrink-0" aria-hidden="true">
                        ↗
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}