"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  FileText,
  Filter,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal
} from "lucide-react";
import { ProcedureIcon } from "./icons/v-line-icons";
import { SourceViewer, type SourceReference } from "./source-viewer";

type Result = {
  sourceId: string;
  documentVersionId: string;
  title: string;
  version: number;
  documentType: string;
  classification: string;
  department: string | null;
  effectiveAt: string | null;
  pageNumber: number | null;
  sheetName: string | null;
  section: string | null;
  heading: string | null;
  excerpt: string;
  relevance: "BEST_MATCH" | "RELEVANT";
  historical: boolean;
};

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  REGULATION: "Quy định",
  INTERNAL_POLICY: "Chính sách nội bộ",
  SOP: "Quy trình chuẩn (SOP)",
  MANUAL: "Sổ tay hướng dẫn",
  CHECKLIST: "Bảng kiểm (Checklist)",
  TRAINING_MATERIAL: "Tài liệu đào tạo",
  FAQ: "Câu hỏi thường gặp (FAQ)"
};

const CLASSIFICATION_LABELS: Record<string, string> = {
  PUBLIC: "Công khai",
  INTERNAL: "Nội bộ",
  CONFIDENTIAL: "Mật",
  RESTRICTED: "Hạn chế"
};

export function KnowledgeWorkspace({
  departments,
  historicalAllowed,
  canManageDocuments,
  initialItems,
  initialTotal
}: {
  departments: { id: string; name: string }[];
  historicalAllowed: boolean;
  canManageDocuments: boolean;
  initialItems?: Result[];
  initialTotal?: number;
}) {
  const [query, setQuery] = useState(initialItems ? "Quy trình xác minh" : "");
  const [mode, setMode] = useState("hybrid");
  const [filters, setFilters] = useState({
    departmentId: "",
    documentType: "",
    classification: "",
    tag: "",
    effectiveFrom: "",
    effectiveTo: "",
    historical: false
  });
  const [items, setItems] = useState<Result[]>(initialItems ?? []);
  const [total, setTotal] = useState(initialTotal ?? (initialItems ? initialItems.length : 0));
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(Boolean(initialItems && initialItems.length > 0));
  const [error, setError] = useState("");
  const [source, setSource] = useState<SourceReference>();
  const [filtersOpen, setFiltersOpen] = useState(false);

  async function search(nextPage = 1) {
    if (query.trim().length < 2) return;
    setBusy(true);
    setError("");
    try {
      const params = new URLSearchParams({
        q: query.trim(),
        mode,
        page: String(nextPage),
        pageSize: "12",
        historical: String(filters.historical)
      });
      for (const [key, value] of Object.entries(filters))
        if (key !== "historical" && value)
          params.set(
            key,
            (key === "effectiveFrom" || key === "effectiveTo") && typeof value === "string"
              ? new Date(value + "T00:00:00Z").toISOString()
              : String(value)
          );
      const response = await fetch(`/api/knowledge/search?${params}`, { cache: "no-store" });
      if (!response.ok) throw new Error("SEARCH_FAILED");
      const result = await response.json();
      setItems(result.items);
      setTotal(result.total);
      setPage(nextPage);
      setSearched(true);
    } catch {
      setError("Không thể tìm kiếm lúc này. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  function formatDate(iso: string | null) {
    if (!iso) return "Chưa ghi ngày";
    try {
      const d = new Date(iso);
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return iso;
    }
  }

  return (
    <div className="chat-workspace w-full max-w-[930px] mx-auto py-1">
      {/* Workspace Heading matching prototype */}
      <header className="workspace-heading mb-6">
        <h1 id="knowledge-title" tabIndex={-1} className="text-[25px] font-semibold tracking-[-0.03em] leading-[1.3] text-[var(--ink)]">
          Kho tri thức
        </h1>
        <p className="text-[12px] text-[var(--muted)] mt-2">
          Tra cứu tài liệu và mở đúng trích đoạn để đối chiếu.
        </p>
      </header>

      {/* Search & Actions Bar */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void search(1);
        }}
        className="mb-5 space-y-3"
      >
        <label htmlFor="knowledge-query" className="workspace-search block max-w-[570px] text-[12px] text-[var(--muted)]">
          Tìm kiếm tài liệu
          <div className="relative mt-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
              size={16}
            />
            <input
              id="knowledge-query"
              name="knowledge-query"
              type="search"
              aria-label="Từ khóa tìm kiếm"
              autoComplete="off"
              className="w-full rounded-lg border border-[var(--input-line)] bg-[var(--surface)] py-2.5 pl-9 pr-3 text-[13px] text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--blue)] focus:outline-none"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tên tài liệu hoặc từ khóa…"
            />
          </div>
        </label>

        {/* Secondary controls fitting safely within reading width */}
        <div className="flex flex-wrap items-center gap-2 max-w-[570px]">
          <select
            aria-label="Chế độ tìm kiếm"
            className="rounded-lg border border-[var(--input-line)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--ink)] focus:border-[var(--blue)] focus:outline-none"
            value={mode}
            onChange={(event) => setMode(event.target.value)}
          >
            <option value="hybrid">Kết hợp</option>
            <option value="lexical">Từ khóa</option>
            <option value="vector">Ngữ nghĩa</option>
          </select>

          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className={`btn-secondary text-xs h-8 px-2.5 inline-flex items-center gap-1.5 ${filtersOpen ? "bg-[var(--art-fill)] border-[var(--blue)] text-[var(--blue)]" : ""}`}
          >
            <Filter size={13} />
            <span>Bộ lọc</span>
          </button>

          <button
            type="submit"
            disabled={busy || query.trim().length < 2}
            className="btn-primary text-xs h-8 px-3.5"
          >
            {busy ? "Đang tìm…" : "Tìm kiếm"}
          </button>

          {canManageDocuments && (
            <Link
              href="/app/documents"
              className="btn-secondary text-xs h-8 px-2.5 inline-flex items-center gap-1.5"
            >
              <Plus size={13} />
              <span>Tải tài liệu</span>
            </Link>
          )}
        </div>

        {/* Collapsible Filters */}
        {filtersOpen && (
          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-w-[800px]">
            <div>
              <label htmlFor="filter-dept" className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                Phòng ban
              </label>
              <select
                id="filter-dept"
                className="form-input text-xs"
                aria-label="Phòng ban"
                value={filters.departmentId}
                onChange={(event) => setFilters({ ...filters, departmentId: event.target.value })}
              >
                <option value="">Tất cả phòng ban</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-doc-type" className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                Loại tài liệu
              </label>
              <select
                id="filter-doc-type"
                className="form-input text-xs"
                aria-label="Loại tài liệu"
                value={filters.documentType}
                onChange={(event) => setFilters({ ...filters, documentType: event.target.value })}
              >
                <option value="">Tất cả loại</option>
                {[
                  "REGULATION",
                  "INTERNAL_POLICY",
                  "SOP",
                  "MANUAL",
                  "CHECKLIST",
                  "TRAINING_MATERIAL",
                  "FAQ"
                ].map((v) => (
                  <option key={v} value={v}>
                    {DOCUMENT_TYPE_LABELS[v] ?? v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-classification" className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                Phân loại
              </label>
              <select
                id="filter-classification"
                className="form-input text-xs"
                aria-label="Phân loại"
                value={filters.classification}
                onChange={(event) => setFilters({ ...filters, classification: event.target.value })}
              >
                <option value="">Tất cả phân loại</option>
                {["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED"].map((v) => (
                  <option key={v} value={v}>
                    {CLASSIFICATION_LABELS[v] ?? v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-tag" className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">Nhãn</label>
              <input
                id="filter-tag"
                className="form-input text-xs"
                aria-label="Nhãn"
                value={filters.tag}
                onChange={(event) => setFilters({ ...filters, tag: event.target.value })}
                placeholder="Nhãn tài liệu"
              />
            </div>

            {historicalAllowed && (
              <div className="col-span-full pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-amber-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.historical}
                    onChange={(event) =>
                      setFilters({ ...filters, historical: event.target.checked })
                    }
                    className="rounded border-[#E6EBF2] text-[#1756A9]"
                  />
                  <span>Rà soát lịch sử (Chỉ tài liệu Superseded / Expired)</span>
                </label>
              </div>
            )}
            <div className="col-span-full flex justify-end">
              <button
                type="button"
                className="btn-quiet min-h-8 px-2.5 text-xs"
                disabled={Object.values(filters).every((value) => !value)}
                onClick={() =>
                  setFilters({
                    departmentId: "",
                    documentType: "",
                    classification: "",
                    tag: "",
                    effectiveFrom: "",
                    effectiveTo: "",
                    historical: false
                  })
                }
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>Đặt lại bộ lọc</span>
              </button>
            </div>
          </div>
        )}
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#EC2938]"
        >
          <strong>Chưa thể hoàn tất tìm kiếm:</strong> {error}
        </div>
      )}

      {/* Loading Skeleton */}
      {busy && (
        <div className="space-y-2" role="status" aria-label="Đang tải kết quả">
          <div className="skeleton h-16 w-full" />
          <div className="skeleton h-16 w-full" />
          <div className="skeleton h-16 w-full" />
        </div>
      )}

      {/* Empty State before search */}
      {!searched && !busy && (
        <div className="workspace-empty text-center py-10 px-4 text-[var(--muted)]">
          <p className="text-[13px]">Nhập từ khóa tìm kiếm hoặc chọn danh mục để tra cứu tài liệu.</p>
        </div>
      )}

      {/* No results */}
      {searched && !items.length && !busy && (
        <div className="workspace-empty text-center py-10 px-4 text-[var(--muted)]">
          <p className="text-[13px]">Chưa có tài liệu phù hợp. Hãy thử từ khóa khác.</p>
        </div>
      )}

      {/* Results List: List/table presentation matching chat-preview */}
      {searched && items.length > 0 && !busy && (
        <div className="space-y-4">
          <div id="knowledge-list" className="workspace-list border border-[var(--line)] rounded-xl overflow-hidden bg-[var(--surface)] shadow-sm">
            {items.map((item) => (
              <button
                key={item.sourceId}
                type="button"
                data-open-source={item.title}
                onClick={() =>
                  setSource({ kind: "chunk", id: item.sourceId, versionId: item.documentVersionId })
                }
                className="workspace-row flex items-center gap-3.5 w-full min-w-0 text-left border-b border-[var(--line)] last:border-b-0 bg-transparent p-4 sm:p-[18px] text-[var(--ink)] hover:bg-[var(--surface-soft)] transition-colors cursor-pointer"
                aria-label={item.title}
              >
                <ProcedureIcon size={28} className="text-[var(--ink)] shrink-0" />
                <span className="min-w-0 flex-1">
                  <strong className="block text-[13px] font-semibold text-[var(--ink)] truncate">
                    {item.title}
                  </strong>
                  <small className="block text-[11px] text-[var(--muted)] mt-1 truncate">
                    {item.department ?? "Vận hành"} · Phiên bản {String(item.version).padStart(2, "0")} · {item.documentType || "Quy trình"}
                  </small>
                </span>
                <span className="workspace-arrow text-[17px] text-[var(--blue)] shrink-0 ml-auto" aria-hidden="true">
                  ↗
                </span>
              </button>
            ))}
          </div>

          {/* Pagination */}
          {total > 12 && (
            <div className="flex justify-center gap-2 pt-2">
              <button
                className="btn-secondary text-xs"
                disabled={page === 1 || busy}
                onClick={() => void search(page - 1)}
              >
                Trang trước
              </button>
              <span className="inline-flex items-center rounded-lg bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] border border-[var(--line)]">
                {page}
              </span>
              <button
                className="btn-secondary text-xs"
                disabled={page * 12 >= total || busy}
                onClick={() => void search(page + 1)}
              >
                Trang sau
              </button>
            </div>
          )}
        </div>
      )}

      {/* Source Viewer Drawer */}
      <SourceViewer source={source} onClose={() => setSource(undefined)} />
    </div>
  );
}
