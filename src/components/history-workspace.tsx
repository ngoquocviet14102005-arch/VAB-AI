"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, MessageSquare, MoreVertical, Search, Trash2, X } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { formatHistoryDateTime, formatRelativeDateGroup } from "@/lib/date-utils";

type ConversationItem = {
  id: string;
  title: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
  messageCount?: number;
  preview?: string | null;
};

export function HistoryWorkspace() {
  const router = useRouter();
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/conversations")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active && Array.isArray(data)) {
          setConversations(data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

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
    <div className="max-w-5xl pb-16">
      <PageHeader
        eyebrow="Kho lưu trữ"
        title="Lịch sử hội thoại"
        description="Toàn bộ các phiên trao đổi, tra cứu quy trình và phân tích nghiệp vụ đã thực hiện."
      />

      {/* Search Bar */}
      <div className="mt-4 mb-6">
        <label className="relative block">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8090A5]" size={17} />
          <input
            name="history-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm kiếm theo tiêu đề hoặc nội dung hội thoại…"
            className="h-11 w-full rounded-xl border border-[#D8E5F1] bg-white !pl-10 pr-10 text-sm outline-none transition focus:border-[#2588E8] focus:ring-2 focus:ring-[#2588E8]/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#8090A5] hover:text-[#102D5C]"
              aria-label="Xóa tìm kiếm"
            >
              <X size={15} />
            </button>
          )}
        </label>
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-4">
          <div className="skeleton h-20 w-full" />
          <div className="skeleton h-20 w-full" />
          <div className="skeleton h-20 w-full" />
        </div>
      )}

      {/* Empty State */}
      {!loading && conversations.length === 0 && (
        <div className="surface-card flex flex-col items-center justify-center p-12 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#EBF3FC] text-[#1756A9]">
            <MessageSquare size={24} />
          </div>
          <h3 className="mt-3 text-base font-bold text-[#102D5C]">Chưa có lịch sử hội thoại</h3>
          <p className="mt-1 text-xs text-[#667085] max-w-sm">
            Bắt đầu cuộc hội thoại mới tại Hỏi trợ lý để tra cứu quy trình hoặc xử lý tình huống
            nghiệp vụ.
          </p>
          <button
            type="button"
            onClick={() => router.push("/app")}
            className="btn-primary mt-4 text-xs"
          >
            Bắt đầu hội thoại mới
          </button>
        </div>
      )}

      {/* No Search Results */}
      {!loading && conversations.length > 0 && filtered.length === 0 && (
        <div className="surface-card p-8 text-center text-sm text-[#667085]">
          Không tìm thấy hội thoại nào phù hợp với từ khóa &ldquo;{query}&rdquo;.
        </div>
      )}

      {/* Grouped Chronological List */}
      {!loading &&
        grouped.map((group) => (
          <section key={group.key} className="mb-6">
            <h2 className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#667085]">
              <Calendar size={14} className="text-[#1756A9]" />
              <span>{group.key}</span>
              <span className="text-[11px] font-normal text-[#98A2B3]">({group.items.length})</span>
            </h2>

            <div className="surface-card divide-y divide-[#E6EBF2] overflow-hidden">
              {group.items.map((c) => (
                <div
                  key={c.id}
                  onClick={() => {
                    router.push(`/app?conversation=${c.id}`);
                    window.dispatchEvent(
                      new CustomEvent("app:open-conversation", { detail: c.id })
                    );
                  }}
                  className="group relative flex cursor-pointer items-start justify-between gap-4 p-4 transition hover:bg-[#F8FAFD]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <MessageSquare size={16} className="shrink-0 text-[#1756A9]" />
                      <h3 className="truncate text-sm font-semibold text-[#14213D] group-hover:text-[#1756A9]">
                        {c.title}
                      </h3>
                      {typeof c.messageCount === "number" && c.messageCount > 0 && (
                        <span className="shrink-0 rounded-full bg-[#EBF3FC] px-2 py-0.5 text-[10px] font-semibold text-[#1756A9]">
                          {c.messageCount} tin nhắn
                        </span>
                      )}
                    </div>
                    {c.preview && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#667085]">
                        {c.preview}
                      </p>
                    )}
                  </div>

                  {/* Right side: Timestamp & Overflow Menu */}
                  <div
                    className="flex shrink-0 items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-xs text-[#98A2B3]">
                      {formatHistoryDateTime(c.updatedAt)}
                    </span>

                    <div className="relative">
                      <button
                        type="button"
                        aria-label="Thao tác hội thoại"
                        title="Thao tác"
                        disabled={deletingId === c.id}
                        onClick={() =>
                          setActionMenuId((currentId) => (currentId === c.id ? null : c.id))
                        }
                        className="rounded-lg p-1.5 text-[#8090A5] hover:bg-[#EEF3F8] hover:text-[#102D5C] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2588E8]"
                      >
                        <MoreVertical size={16} />
                      </button>

                      {actionMenuId === c.id && (
                        <div
                          role="menu"
                          className="absolute right-0 top-full z-20 mt-1 min-w-36 rounded-lg border border-[#E6EBF2] bg-white p-1 shadow-lg"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={(e) => handleDelete(c.id, e)}
                            className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-[#EC2938] hover:bg-red-50"
                          >
                            <Trash2 size={13} />
                            <span>Xóa hội thoại</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
    </div>
  );
}
