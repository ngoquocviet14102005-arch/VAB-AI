"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowUpRight,
  BookOpenCheck,
  Building2,
  CheckCircle2,
  CircleDot,
  FileUp,
  Flame,
  MessageSquareText,
  Paperclip,
  Plus,
  Search,
  ShieldCheck,
  UserRound,
  X
} from "lucide-react";
import { SourceViewer, type SourceReference } from "./source-viewer";
import { CaseAnalysisIcon } from "./icons/v-line-icons";
import { canTransitionCase, type CaseStatus } from "@/modules/cases/domain/types";

const statuses = [
  "OPEN",
  "INVESTIGATING",
  "WAITING_FOR_INFORMATION",
  "ESCALATED",
  "RESOLVED",
  "ARCHIVED"
] as const;

type CaseListItem = {
  id: string;
  reference: string;
  title: string;
  status: string;
  priority: string;
  owner: string | null;
  department: string | null;
  updatedAt: string;
};

type CaseDetail = CaseListItem & {
  description: string | null;
  resolution: string | null;
  relatedConversationId: string | null;
  files: { id: string; fileName: string; byteSize: number; scanStatus: string }[];
  citations: { id: string }[];
  messages: { id: string; role: string; content: string }[];
  events: {
    id: string;
    type: string;
    actor: string;
    createdAt: string;
    payload: Record<string, unknown>;
  }[];
};

async function request(path: string, method = "GET", body?: unknown) {
  const response = await fetch(path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store"
  });
  if (!response.ok) throw new Error("REQUEST_FAILED");
  return response.json();
}

const priorityLabels: Record<string, string> = {
  LOW: "Thấp",
  NORMAL: "Bình thường",
  HIGH: "Cao",
  CRITICAL: "Khẩn cấp"
};

function Status({ value, testId }: { value: string; testId?: string }) {
  const labels: Record<string, string> = {
    OPEN: "Mới mở",
    INVESTIGATING: "Đang xử lý",
    WAITING_FOR_INFORMATION: "Chờ thông tin",
    ESCALATED: "Đã chuyển cấp",
    RESOLVED: "Đã giải quyết",
    ARCHIVED: "Đã lưu trữ"
  };
  const tone: Record<string, string> = {
    OPEN: "bg-slate-100 text-slate-800",
    INVESTIGATING: "bg-blue-50 text-blue-800",
    WAITING_FOR_INFORMATION: "bg-amber-50 text-amber-900",
    ESCALATED: "bg-red-50 text-red-800",
    RESOLVED: "bg-emerald-50 text-emerald-800",
    ARCHIVED: "bg-slate-100 text-slate-600"
  };
  const Icon =
    value === "RESOLVED"
      ? CheckCircle2
      : value === "ESCALATED"
        ? Flame
        : value === "ARCHIVED"
          ? Archive
          : CircleDot;
  return (
    <span
      data-testid={testId}
      className={`status-pill ${tone[value] ?? "bg-blue-50 text-blue-800"}`}
    >
      <Icon size={12} />
      <span>{labels[value] ?? value}</span>
    </span>
  );
}

export function CaseWorkspace({
  departments,
  initialCases
}: {
  departments: { id: string; name: string }[];
  initialCases?: CaseListItem[];
}) {
  const [items, setItems] = useState<CaseListItem[]>(initialCases ?? []);
  const [loaded, setLoaded] = useState(Boolean(initialCases));
  const [selected, setSelected] = useState<CaseDetail>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [newCase, setNewCase] = useState({
    title: "",
    description: "",
    priority: "NORMAL",
    departmentId: departments[0]?.id ?? ""
  });
  const [resolution, setResolution] = useState("");
  const [escalation, setEscalation] = useState("");
  const [targetDepartmentId, setTargetDepartmentId] = useState("");
  const [source, setSource] = useState<SourceReference>();
  const openerRef = useRef<HTMLElement | null>(null);
  const detailDrawerRef = useRef<HTMLDivElement>(null);
  const detailCloseBtnRef = useRef<HTMLButtonElement>(null);
  const sourceOpenerRef = useRef<HTMLElement | null>(null);
  const createOpenerRef = useRef<HTMLElement | null>(null);
  const createDialogRef = useRef<HTMLFormElement>(null);
  const createCloseBtnRef = useRef<HTMLButtonElement>(null);

  async function refresh() {
    const data = await request("/api/cases?page=1&pageSize=50");
    setItems(Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : []);
    setLoaded(true);
  }

  async function open(id: string, triggerEl?: HTMLElement) {
    if (triggerEl) {
      openerRef.current = triggerEl;
    } else if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      openerRef.current = document.activeElement;
    }
    setBusy(true);
    setError("");
    try {
      setSelected(await request(`/api/cases/${id}`));
      history.replaceState(null, "", `/app/cases?case=${id}`);
    } catch {
      setError("Tình huống không tồn tại hoặc bạn không còn quyền truy cập.");
      setSelected(undefined);
    } finally {
      setBusy(false);
    }
  }

  const closeDetail = useCallback(() => {
    setSelected(undefined);
    history.replaceState(null, "", "/app/cases");
    if (openerRef.current && typeof openerRef.current.focus === "function") {
      try {
        openerRef.current.focus();
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (!selected) return;

    if (detailCloseBtnRef.current) {
      detailCloseBtnRef.current.focus();
    } else if (detailDrawerRef.current) {
      detailDrawerRef.current.focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (source) return;

      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeDetail();
      } else if (e.key === "Tab") {
        if (!detailDrawerRef.current) return;
        const focusable = detailDrawerRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !detailDrawerRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !detailDrawerRef.current.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selected, closeDetail, source]);

  useEffect(() => {
    if (initialCases && initialCases.length > 0) return;
    const timeout = window.setTimeout(() => {
      void refresh()
        .then(() => {
          const id = new URLSearchParams(window.location.search).get("case");
          if (id) void open(id);
        })
        .catch(() => {
          setLoaded(true);
          setError("Không tải được danh sách tình huống.");
        });
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [initialCases]);

  const closeCreateModal = useCallback(() => {
    setCreateOpen(false);
    if (createOpenerRef.current && typeof createOpenerRef.current.focus === "function") {
      try {
        createOpenerRef.current.focus();
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (!createOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    if (createCloseBtnRef.current) {
      createCloseBtnRef.current.focus();
    } else if (createDialogRef.current) {
      createDialogRef.current.focus();
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeCreateModal();
      } else if (e.key === "Tab" && createDialogRef.current) {
        const focusable = createDialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !createDialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !createDialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [createOpen, closeCreateModal]);

  async function update(body: unknown) {
    if (!selected) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const value = await request(`/api/cases/${selected.id}`, "PATCH", body);
      setSelected(value);
      await refresh();
      setNotice("Đã cập nhật tình huống.");
      if ((body as { status?: string }).status === "RESOLVED") setResolution("");
      if ((body as { status?: string }).status === "ESCALATED") setEscalation("");
    } catch {
      setError("Không thể cập nhật tình huống hoặc chuyển trạng thái không hợp lệ.");
    } finally {
      setBusy(false);
    }
  }

  async function upload(file: File) {
    if (!selected) return;
    setBusy(true);
    setError("");
    setNotice("");
    const form = new FormData();
    form.set("file", file);
    try {
      const response = await fetch(`/api/cases/${selected.id}/files`, {
        method: "POST",
        body: form
      });
      if (!response.ok) throw new Error();
      await open(selected.id);
      setNotice("Đã tải tệp bằng chứng lên an toàn.");
    } catch {
      setError("Không thể tải tệp bằng chứng. Tệp phải hợp lệ và qua kiểm tra an toàn.");
    } finally {
      setBusy(false);
    }
  }

  const filteredItems = items.filter((item) => {
    const matchQuery =
      !searchQuery.trim() ||
      `${item.reference} ${item.title}`.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === "ALL" || item.status === statusFilter;
    const matchDept = departmentFilter === "ALL" || item.department === departmentFilter;
    return matchQuery && matchStatus && matchDept;
  });

  return (
    <div className="chat-workspace w-full max-w-[930px] mx-auto py-1">
      {/* Workspace Heading matching prototype */}
      <header className="workspace-heading mb-6">
        <h1 id="cases-title" tabIndex={-1} className="text-[25px] font-semibold tracking-[-0.03em] leading-[1.3] text-[var(--ink)]">
          Tình huống nghiệp vụ
        </h1>
        <p className="text-[12px] text-[var(--muted)] mt-2">
          Theo dõi thông tin cần bổ sung và căn cứ cho bước xử lý tiếp theo.
        </p>
      </header>

      {/* Filter and Actions Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64 max-w-full">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
              size={16}
            />
            <input
              type="text"
              name="case-query"
              autoComplete="off"
              aria-label="Tìm tình huống"
              placeholder="Tìm case theo mã, tiêu đề…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-[var(--input-line)] bg-[var(--surface)] py-1.5 pl-9 pr-3 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--blue)] focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[var(--input-line)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--ink)] focus:border-[var(--blue)] focus:outline-none"
            aria-label="Lọc trạng thái"
          >
            <option value="ALL">Mọi trạng thái</option>
            <option value="OPEN">Mới mở</option>
            <option value="INVESTIGATING">Đang xử lý</option>
            <option value="WAITING_FOR_INFORMATION">Chờ thông tin</option>
            <option value="ESCALATED">Đã chuyển cấp</option>
            <option value="RESOLVED">Đã giải quyết</option>
          </select>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="rounded-lg border border-[var(--input-line)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--ink)] focus:border-[var(--blue)] focus:outline-none"
            aria-label="Lọc phòng ban"
          >
            <option value="ALL">Mọi phòng ban</option>
            {departments.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={(e) => {
            createOpenerRef.current = e.currentTarget;
            setCreateOpen(true);
          }}
          aria-label="Tạo case"
          className="btn-primary text-xs h-8 px-3.5 inline-flex items-center gap-1.5"
        >
          <Plus size={14} />
          <span>Tạo tình huống</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[var(--brand-red,#ec2027)] mb-4"
        >
          <strong>Lỗi:</strong> {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 mb-4"
        >
          {notice}
        </div>
      )}

      {busy && (
        <p role="status" aria-live="polite" className="sr-only">
          Đang cập nhật tình huống…
        </p>
      )}

      {/* Case Grid: 2-column card grid matching prototype */}
      <div className="case-grid grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {!loaded && (
          <>
            <div className="skeleton h-44 w-full rounded-xl" />
            <div className="skeleton h-44 w-full rounded-xl" />
          </>
        )}

        {filteredItems.map((item) => (
          <article
            key={item.id}
            className="case-card border border-[var(--line)] rounded-xl p-5 bg-[var(--surface)] shadow-sm hover:border-[var(--blue)] transition-colors flex flex-col justify-between"
          >
            <div>
              <CaseAnalysisIcon size={32} className="text-[var(--blue)] mb-4" />
              <h2 className="text-[15px] font-semibold leading-[1.4] text-[var(--ink)]">
                {item.title}
              </h2>
              <p className="text-[12px] text-[var(--muted)] mt-2">
                {item.department ?? "Tình huống mẫu · Bộ phận vận hành"} · {item.reference}
              </p>
              <span className="case-status inline-block text-[10px] text-[var(--blue)] bg-[var(--art-fill)] rounded px-2 py-1 mt-3 font-medium">
                {{
                  OPEN: "Mới mở",
                  INVESTIGATING: "Đang xử lý",
                  WAITING_FOR_INFORMATION: "Cần bổ sung thông tin",
                  ESCALATED: "Đã chuyển cấp",
                  RESOLVED: "Đã giải quyết",
                  ARCHIVED: "Đã lưu trữ"
                }[item.status] ?? item.status}
              </span>
            </div>
            <div className="mt-5 pt-3 border-t border-[var(--line)]/50">
              <button
                type="button"
                onClick={(e) => {
                  openerRef.current = e.currentTarget;
                  void open(item.id, e.currentTarget);
                }}
                className="source-chip text-xs font-medium text-[var(--blue)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                Xem căn cứ liên quan ↗
              </button>
            </div>
          </article>
        ))}

        {loaded && !filteredItems.length && (
          <div className="col-span-full py-12 text-center text-xs text-[var(--muted)] border border-[var(--line)] rounded-xl bg-[var(--surface)]">
            Không tìm thấy tình huống phù hợp.
          </div>
        )}
      </div>

      {/* Detail Slide-over Drawer when selected is set */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Chi tiết tình huống: ${selected.title}`}
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
          onClick={closeDetail}
        >
          <div
            ref={detailDrawerRef}
            tabIndex={-1}
            className="w-full max-w-2xl h-full bg-[var(--surface)] border-l border-[var(--line)] overflow-y-auto p-6 text-[var(--ink)] shadow-2xl space-y-4 outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header with Close */}
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[var(--line)]">
              <div>
                <span className="text-xs font-bold text-[var(--blue)]">{selected.reference}</span>
                <h2 className="text-lg font-bold text-[var(--ink)] mt-1">{selected.title}</h2>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1 rounded bg-[var(--surface-soft)] px-2 py-0.5 font-medium">
                    <UserRound size={11} /> {selected.owner ?? "Chưa phân công"}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded bg-[var(--surface-soft)] px-2 py-0.5 font-medium">
                    <Building2 size={11} /> {selected.department ?? "Nội bộ"}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded bg-[var(--surface-soft)] px-2 py-0.5 font-medium">
                    <ShieldCheck size={11} />{" "}
                    {priorityLabels[selected.priority] ?? selected.priority}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Status value={selected.status} testId="case-current-status" />
                <button
                  ref={detailCloseBtnRef}
                  type="button"
                  className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]"
                  onClick={closeDetail}
                  aria-label="Đóng chi tiết tình huống"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <p className="mt-4 whitespace-pre-wrap text-xs leading-relaxed text-[var(--ink)] border-t border-[var(--line)] pt-3">
                  {selected.description || "Chưa có mô tả chi tiết."}
                </p>

                {/* Status and Priority selectors */}
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[var(--line)]">
                  <div>
                    <label className="text-[11px] font-semibold text-[var(--muted)] block mb-1">
                      Trạng thái
                    </label>
                    <select
                      className="form-input text-xs"
                      value={selected.status}
                      aria-label="Trạng thái tình huống"
                      disabled={busy || selected.status === "ARCHIVED"}
                      onChange={(event) => {
                        const status = event.target.value;
                        if (status === "RESOLVED" || status === "ESCALATED") return;
                        void update({ status });
                      }}
                    >
                      {statuses
                        .filter(
                          (status) =>
                            status === selected.status ||
                            (status !== "RESOLVED" &&
                              status !== "ESCALATED" &&
                              canTransitionCase(
                                selected.status as CaseStatus,
                                status as CaseStatus
                              ))
                        )
                        .map((status) => (
                          <option key={status} value={status}>
                            {
                              {
                                OPEN: "Mới mở",
                                INVESTIGATING: "Đang xử lý",
                                WAITING_FOR_INFORMATION: "Chờ thông tin",
                                ESCALATED: "Đã chuyển cấp",
                                RESOLVED: "Đã giải quyết",
                                ARCHIVED: "Đã lưu trữ"
                              }[status]
                            }
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-[var(--muted)] block mb-1">
                      Độ ưu tiên
                    </label>
                    <select
                      className="form-input text-xs"
                      value={selected.priority}
                      aria-label="Độ ưu tiên tình huống"
                      disabled={busy || selected.status === "ARCHIVED"}
                      onChange={(event) => void update({ priority: event.target.value })}
                    >
                      {["LOW", "NORMAL", "HIGH", "CRITICAL"].map((p) => (
                        <option key={p} value={p}>
                          {
                            {
                              LOW: "Thấp",
                              NORMAL: "Bình thường",
                              HIGH: "Cao",
                              CRITICAL: "Khẩn cấp"
                            }[p]
                          }
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {selected.relatedConversationId && (
                  <div className="mt-3 pt-2">
                    <Link
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--blue)] hover:underline"
                      href={`/app?conversation=${selected.relatedConversationId}`}
                    >
                      <MessageSquareText size={13} />
                      <span>Mở cuộc hội thoại liên quan</span>
                      <ArrowUpRight size={12} />
                    </Link>
                  </div>
                )}

              {/* Linked Content: Messages, Citations, Files */}
              <div className="grid gap-4 md:grid-cols-2">
                {/* Linked Messages */}
                <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4 shadow-sm">
                  <h3 className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
                    <MessageSquareText size={14} className="text-[var(--blue)]" />
                    <span>Hội thoại liên kết</span>
                  </h3>
                  <div className="mt-2.5 max-h-48 space-y-2 overflow-y-auto">
                    {selected.messages.map((m) => (
                      <div key={m.id} className="rounded-lg bg-[var(--surface)] p-2.5 text-xs border border-[var(--line)]">
                        <strong className="text-[10px] text-[var(--blue)] uppercase">
                          {m.role === "USER" ? "Người dùng" : "Trợ lý"}
                        </strong>
                        <p className="mt-0.5 line-clamp-2 text-[var(--ink)]">{m.content}</p>
                      </div>
                    ))}
                    {!selected.messages.length && (
                      <p className="text-xs text-[var(--muted)]">Không có hội thoại liên kết.</p>
                    )}
                  </div>
                </div>

                {/* Linked Citations */}
                <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4 shadow-sm">
                  <h3 className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
                    <BookOpenCheck size={14} className="text-[var(--blue)]" />
                    <span>Nguồn trích dẫn</span>
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {selected.citations.map((c, i) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={(e) => {
                          sourceOpenerRef.current = e.currentTarget;
                          setSource({ kind: "citation", id: c.id });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] hover:border-[var(--blue)]"
                      >
                        <BookOpenCheck size={12} className="text-[var(--blue)]" />
                        <span>Nguồn {i + 1}</span>
                      </button>
                    ))}
                    {!selected.citations.length && (
                      <p className="text-xs text-[var(--muted)]">Không có trích dẫn liên kết.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Evidence Files */}
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
                    <Paperclip size={14} className="text-[var(--blue)]" />
                    <span>Tệp bằng chứng</span>
                  </h3>
                  <label
                    className={`btn-secondary min-h-8 text-xs ${busy || selected.status === "ARCHIVED" ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
                  >
                    <FileUp size={13} />
                    <span>Tải tệp</span>
                    <input
                      className="sr-only"
                      type="file"
                      aria-label="Tải tệp"
                      accept=".pdf,.docx,.xlsx,.txt,.png,.jpg,.jpeg,.webp"
                      disabled={busy || selected.status === "ARCHIVED"}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void upload(file);
                        event.target.value = "";
                      }}
                    />
                  </label>
                </div>

                <div className="mt-3 space-y-2">
                  {selected.files.map((file) => (
                    <div
                      key={file.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-[var(--ink)]">
                        {file.fileName}
                        <span className="ml-1 text-[11px] text-[var(--muted)]">({file.scanStatus})</span>
                      </span>
                      <div className="flex items-center gap-3 shrink-0">
                        <a
                          href={`/api/cases/${selected.id}/files/${file.id}`}
                          className="font-semibold text-[var(--blue)] hover:underline"
                        >
                          Tải xuống
                        </a>
                        <button
                          type="button"
                          disabled={busy || selected.status === "ARCHIVED"}
                          className="text-[var(--error)] hover:underline"
                          onClick={async () => {
                            if (!window.confirm("Gỡ tệp bằng chứng này?")) return;
                            const response = await fetch(
                              `/api/cases/${selected.id}/files/${file.id}`,
                              { method: "DELETE" }
                            );
                            if (response.ok) {
                              await open(selected.id);
                              setNotice("Đã gỡ tệp bằng chứng.");
                            } else setError("Không thể gỡ tệp.");
                          }}
                        >
                          Gỡ
                        </button>
                      </div>
                    </div>
                  ))}
                  {!selected.files.length && (
                    <p className="text-xs text-[#667085]">Chưa có tệp bằng chứng.</p>
                  )}
                </div>
              </div>

              {/* Resolution & Escalation Actions */}
              <div className="rounded-xl border border-[#E6EBF2] bg-white p-5 shadow-sm space-y-4">
                <h3 className="text-xs font-bold text-[#102D5C]">Xử lý và chuyển cấp</h3>

                {/* Resolution */}
                <div className="space-y-2">
                  <textarea
                    aria-label="Phương án giải quyết"
                    className="form-input text-xs"
                    rows={2}
                    value={resolution}
                    onChange={(event) => setResolution(event.target.value)}
                    placeholder="Tóm tắt phương án giải quyết"
                  />
                  <button
                    type="button"
                    disabled={!resolution.trim() || busy || selected.status === "ARCHIVED"}
                    onClick={() => void update({ status: "RESOLVED", resolution })}
                    className="btn-primary text-xs !bg-emerald-600 hover:!bg-emerald-700"
                  >
                    <CheckCircle2 size={14} />
                    <span>Đánh dấu đã giải quyết</span>
                  </button>
                </div>

                {/* Escalation */}
                <div className="border-t border-[#E6EBF2] pt-4 space-y-2">
                  <textarea
                    aria-label="Lý do chuyển cấp"
                    className="form-input text-xs"
                    rows={2}
                    value={escalation}
                    onChange={(event) => setEscalation(event.target.value)}
                    placeholder="Lý do chuyển cấp"
                  />
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <select
                      className="form-input text-xs sm:w-64"
                      aria-label="Đơn vị nhận chuyển cấp"
                      value={targetDepartmentId}
                      onChange={(event) => setTargetDepartmentId(event.target.value)}
                    >
                      <option value="">Chưa chỉ định đơn vị nhận</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!escalation.trim() || busy || selected.status === "ARCHIVED"}
                      onClick={() =>
                        void update({
                          status: "ESCALATED",
                          escalationReason: escalation,
                          targetDepartmentId: targetDepartmentId || undefined
                        })
                      }
                      className="btn-danger text-xs"
                    >
                      <Flame size={14} />
                      <span>Chuyển cấp</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

      {/* Create Case Modal Dialog */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tạo tình huống"
          className="fixed inset-0 z-50 grid place-items-center bg-[var(--ink)]/40 p-4 backdrop-blur-sm"
        >
          <form
            ref={createDialogRef}
            tabIndex={-1}
            className="w-full max-w-lg rounded-2xl bg-[var(--surface)] text-[var(--ink)] p-6 shadow-2xl border border-[var(--line)] outline-none"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              try {
                const created = await request("/api/cases", "POST", newCase);
                closeCreateModal();
                setNewCase({
                  title: "",
                  description: "",
                  priority: "NORMAL",
                  departmentId: departments[0]?.id ?? ""
                });
                await refresh();
                await open(created.id);
                setNotice("Đã tạo tình huống mới.");
              } catch {
                setError("Không thể tạo tình huống mới.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <h2 className="text-base font-bold text-[var(--ink)]">Tạo tình huống mới</h2>
              <button
                ref={createCloseBtnRef}
                type="button"
                onClick={closeCreateModal}
                className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-soft)]"
                aria-label="Đóng hộp thoại tạo tình huống"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                  Tiêu đề tình huống
                </label>
                <input
                  required
                  aria-label="Tiêu đề tình huống"
                  className="form-input text-xs"
                  value={newCase.title}
                  onChange={(e) => setNewCase({ ...newCase, title: e.target.value })}
                  placeholder="Tiêu đề tình huống…"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                  Mô tả chi tiết
                </label>
                <textarea
                  aria-label="Mô tả chi tiết"
                  className="form-input text-xs"
                  rows={3}
                  value={newCase.description}
                  onChange={(e) => setNewCase({ ...newCase, description: e.target.value })}
                  placeholder="Mô tả sự việc, bằng chứng…"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--muted)] mb-1">
                    Độ ưu tiên
                  </label>
                  <select
                    aria-label="Độ ưu tiên"
                    className="form-input text-xs"
                    value={newCase.priority}
                    onChange={(e) => setNewCase({ ...newCase, priority: e.target.value })}
                  >
                    <option value="LOW">Thấp</option>
                    <option value="NORMAL">Bình thường</option>
                    <option value="HIGH">Cao</option>
                    <option value="CRITICAL">Khẩn cấp</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--muted)] mb-1">
                    Phòng ban
                  </label>
                  <select
                    aria-label="Phòng ban"
                    className="form-input text-xs"
                    value={newCase.departmentId}
                    onChange={(e) => setNewCase({ ...newCase, departmentId: e.target.value })}
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-[var(--line)] pt-3">
              <button
                type="button"
                className="btn-secondary text-xs"
                onClick={closeCreateModal}
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={busy || !newCase.title.trim()}
                className="btn-primary text-xs"
              >
                {busy ? "Đang tạo…" : "Tạo tình huống"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Source Viewer Drawer */}
      <SourceViewer
        source={source}
        triggerRef={sourceOpenerRef}
        onClose={() => setSource(undefined)}
      />
    </div>
  );
}
