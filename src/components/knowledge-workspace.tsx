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

export function KnowledgeWorkspace({
  departments,
  historicalAllowed,
  canManageDocuments
}: {
  departments: { id: string; name: string }[];
  historicalAllowed: boolean;
  canManageDocuments: boolean;
}) {
  const [query, setQuery] = useState("");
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
  const [items, setItems] = useState<Result[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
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
    <div className="space-y-4">
      {/* Search & Actions Bar */}
      <div className="rounded-xl border border-[#E6EBF2] bg-white p-3 shadow-sm">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void search(1);
          }}
          className="flex flex-col sm:flex-row items-stretch gap-2.5"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]"
              size={17}
            />
            <input
              aria-label="Từ khóa tìm kiếm"
              name="knowledge-query"
              autoComplete="off"
              className="form-input min-h-10 !pl-9 pr-3 text-xs placeholder:text-[#94A3B8]"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm tài liệu theo tên, từ khóa, phòng ban…"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Chế độ tìm kiếm"
              className="form-input min-h-10 text-xs w-28 shrink-0"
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
              className={`btn-secondary min-h-10 text-xs shrink-0 ${filtersOpen ? "bg-[#EBF3FC] border-[#2588E8] text-[#1756A9]" : ""}`}
            >
              <Filter size={14} />
              <span>Bộ lọc</span>
            </button>

            <button
              type="submit"
              disabled={busy || query.trim().length < 2}
              className="btn-primary min-h-10 text-xs shrink-0 px-4"
            >
              {busy ? "Đang tìm…" : "Tìm kiếm"}
            </button>

            {canManageDocuments && (
              <Link
                href="/app/documents"
                className="btn-primary min-h-10 text-xs shrink-0 px-3 hidden md:inline-flex"
              >
                <Plus size={14} />
                <span>Tải tài liệu</span>
              </Link>
            )}
          </div>
        </form>

        {/* Collapsible Filters */}
        {filtersOpen && (
          <div className="mt-3 border-t border-[#E6EBF2] pt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#667085]">
                Phòng ban
              </label>
              <select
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
              <label className="mb-1 block text-[11px] font-semibold text-[#667085]">
                Loại tài liệu
              </label>
              <select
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
                    {v.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#667085]">
                Phân loại
              </label>
              <select
                className="form-input text-xs"
                aria-label="Phân loại"
                value={filters.classification}
                onChange={(event) => setFilters({ ...filters, classification: event.target.value })}
              >
                <option value="">Tất cả phân loại</option>
                {["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED"].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#667085]">Nhãn</label>
              <input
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
      </div>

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
        <div className="rounded-xl border border-[#E6EBF2] bg-white p-10 text-center shadow-sm">
          <div className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-[#EBF3FC] text-[#1756A9]">
            <SlidersHorizontal size={20} />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-[#102D5C]">
            Tìm kiếm tài liệu và quy trình nội bộ
          </h2>
          <p className="mt-1 text-xs text-[#667085]">
            Nhập tên tài liệu, từ khóa nghiệp vụ hoặc chọn bộ lọc để xem kết quả được cấp quyền.
          </p>
        </div>
      )}

      {/* No results */}
      {searched && !items.length && !busy && (
        <div className="rounded-xl border border-[#E6EBF2] bg-white p-10 text-center shadow-sm">
          <p className="text-sm font-semibold text-[#102D5C]">Không có kết quả được phép</p>
          <p className="mt-1 text-xs text-[#667085]">Thử từ khóa khác hoặc điều chỉnh bộ lọc.</p>
        </div>
      )}

      {/* Results List: List/table-first presentation matching vab-ui-target.png */}
      {searched && items.length > 0 && !busy && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-[#667085]">
            <span className="font-semibold text-[#102D5C]">Tìm thấy {total} tài liệu phù hợp</span>
            <span>Hiển thị trong phạm vi quyền được cấp</span>
          </div>

          <div className="divide-y divide-[#E6EBF2] rounded-xl border border-[#E6EBF2] bg-white shadow-sm overflow-hidden">
            {items.map((item) => (
              <button
                key={item.sourceId}
                onClick={() =>
                  setSource({ kind: "chunk", id: item.sourceId, versionId: item.documentVersionId })
                }
                className="group flex w-full items-center justify-between gap-4 p-4 text-left transition hover:bg-[#F8FAFC]"
                aria-label={item.title}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-red-100 text-[#EC2938]">
                    <FileText size={18} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-[#102D5C] group-hover:text-[#1756A9]">
                      {item.title}
                    </h3>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-[#667085]">
                      <span className="inline-flex items-center rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
                        {item.historical ? "Superseded" : "Active"}
                      </span>
                      <span>•</span>
                      <span>{item.department ?? "Nội bộ"}</span>
                      <span>•</span>
                      <span>v{item.version}</span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-4">
                  <span className="hidden sm:inline text-xs text-[#667085]">
                    Cập nhật {formatDate(item.effectiveAt)}
                  </span>
                  <div className="text-[#94A3B8] group-hover:text-[#102D5C]">
                    <ChevronRight size={16} aria-hidden="true" />
                  </div>
                </div>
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
              <span className="inline-flex items-center rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#102D5C] border border-[#E6EBF2]">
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
