"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowLeft,
  ArrowUpRight,
  BookOpenCheck,
  BriefcaseBusiness,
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

function formatDate(iso: string | null) {
  if (!iso) return "—";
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

export function CaseWorkspace({ departments }: { departments: { id: string; name: string }[] }) {
  const [items, setItems] = useState<CaseListItem[]>([]);
  const [loaded, setLoaded] = useState(false);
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

  async function refresh() {
    const data = await request("/api/cases?page=1&pageSize=50");
    setItems(data.items);
    setLoaded(true);
  }

  async function open(id: string) {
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

  useEffect(() => {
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
  }, []);

  useEffect(() => {
    if (!createOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCreateOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [createOpen]);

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
    <div className="space-y-4">
      {/* Filter and Actions Bar */}
      <div className="rounded-xl border border-[#E6EBF2] bg-white p-3 shadow-sm">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]"
              size={17}
            />
            <input
              type="text"
              name="case-query"
              autoComplete="off"
              aria-label="Tìm tình huống"
              placeholder="Tìm case theo mã, tiêu đề…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-input min-h-10 !pl-9 pr-3 text-xs placeholder:text-[#94A3B8]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="form-input min-h-10 !w-32 shrink-0 text-xs"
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
              className="form-input min-h-10 !w-32 shrink-0 text-xs"
              aria-label="Lọc phòng ban"
            >
              <option value="ALL">Mọi phòng ban</option>
              {departments.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              aria-label="Tạo case"
              className="btn-primary min-h-10 text-xs shrink-0 px-4"
            >
              <Plus size={14} />
              <span>Tạo tình huống</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#EC2938]"
        >
          <strong>Lỗi:</strong> {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"
        >
          {notice}
        </div>
      )}

      {busy && (
        <p role="status" aria-live="polite" className="sr-only">
          Đang cập nhật tình huống…
        </p>
      )}

      {/* Main Layout: Split list & detail */}
      <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* Case List Sidebar (Masked in Playwright test) */}
        <aside
          className={`rounded-xl border border-[#E6EBF2] bg-white p-3 shadow-sm h-fit lg:block ${
            selected ? "hidden lg:block" : "block"
          }`}
          aria-label="Danh sách tình huống"
        >
          <div className="mb-2 flex items-center justify-between text-xs text-[#667085] px-1 pb-2 border-b border-[#E6EBF2]">
            <span className="font-semibold text-[#102D5C]">Danh sách ({filteredItems.length})</span>
          </div>

          <div className="max-h-[68vh] space-y-1.5 overflow-y-auto">
            {!loaded && (
              <div className="space-y-2 p-1">
                <div className="skeleton h-20 w-full" />
                <div className="skeleton h-20 w-full" />
                <div className="skeleton h-20 w-full" />
              </div>
            )}

            {filteredItems.map((item) => (
              <button
                key={item.id}
                onClick={() => void open(item.id)}
                className={`w-full rounded-lg border p-3 text-left transition ${
                  selected?.id === item.id
                    ? "border-[#1756A9] bg-[#EBF3FC] shadow-xs"
                    : "border-[#E6EBF2] hover:border-[#CFE0F2] hover:bg-[#F8FAFC]"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-[#1756A9]">{item.reference}</span>
                  <span className="text-[11px] text-[#667085]">{formatDate(item.updatedAt)}</span>
                </div>
                <p className="mt-1 line-clamp-1 text-xs font-semibold text-[#102D5C]">
                  {item.title}
                </p>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <Status value={item.status} />
                  <span className="text-[10px] text-[#667085]">{item.department ?? "Nội bộ"}</span>
                </div>
              </button>
            ))}

            {loaded && !filteredItems.length && (
              <div className="py-8 text-center text-xs text-[#667085]">
                Không tìm thấy tình huống phù hợp.
              </div>
            )}
          </div>
        </aside>

        {/* Case Detail Main Panel */}
        <main className="min-w-0">
          {!selected && (
            <div className="rounded-xl border border-[#E6EBF2] bg-white p-12 text-center shadow-sm">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-[#EBF3FC] text-[#1756A9]">
                <BriefcaseBusiness size={22} />
              </div>
              <h2 className="mt-3 text-sm font-semibold text-[#102D5C]">
                Chọn hoặc tạo một tình huống
              </h2>
              <p className="mt-1 text-xs text-[#667085]">
                Chi tiết tình huống, tài liệu bằng chứng và nhật ký sự kiện sẽ hiển thị tại đây.
              </p>
            </div>
          )}

          {selected && (
            <div className="space-y-4">
              {/* Back button on mobile */}
              <button
                type="button"
                className="btn-secondary text-xs lg:hidden"
                onClick={() => {
                  setSelected(undefined);
                  history.replaceState(null, "", "/app/cases");
                }}
              >
                <ArrowLeft size={14} />
                <span>Quay lại danh sách</span>
              </button>

              {/* Case Overview Card */}
              <div className="rounded-xl border border-[#E6EBF2] bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-[#1756A9]">{selected.reference}</span>
                    <h2 className="mt-1 text-lg font-bold text-[#102D5C]">{selected.title}</h2>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-[#667085]">
                      <span className="inline-flex items-center gap-1 rounded bg-[#F0F4FA] px-2 py-0.5 font-medium">
                        <UserRound size={11} /> {selected.owner ?? "Chưa phân công"}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded bg-[#F0F4FA] px-2 py-0.5 font-medium">
                        <Building2 size={11} /> {selected.department ?? "Nội bộ"}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded bg-[#F0F4FA] px-2 py-0.5 font-medium">
                        <ShieldCheck size={11} />{" "}
                        {priorityLabels[selected.priority] ?? selected.priority}
                      </span>
                    </div>
                  </div>
                  <Status value={selected.status} testId="case-current-status" />
                </div>

                <p className="mt-4 whitespace-pre-wrap text-xs leading-relaxed text-[#14213D] border-t border-[#E6EBF2] pt-3">
                  {selected.description || "Chưa có mô tả chi tiết."}
                </p>

                {/* Status and Priority selectors */}
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#E6EBF2]">
                  <div>
                    <label className="text-[11px] font-semibold text-[#667085] block mb-1">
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
                    <label className="text-[11px] font-semibold text-[#667085] block mb-1">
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
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1756A9] hover:underline"
                      href={`/app?conversation=${selected.relatedConversationId}`}
                    >
                      <MessageSquareText size={13} />
                      <span>Mở cuộc hội thoại liên quan</span>
                      <ArrowUpRight size={12} />
                    </Link>
                  </div>
                )}
              </div>

              {/* Linked Content: Messages, Citations, Files */}
              <div className="grid gap-4 md:grid-cols-2">
                {/* Linked Messages */}
                <div className="rounded-xl border border-[#E6EBF2] bg-white p-4 shadow-sm">
                  <h3 className="text-xs font-bold text-[#102D5C] flex items-center gap-1.5">
                    <MessageSquareText size={14} className="text-[#1756A9]" />
                    <span>Hội thoại liên kết</span>
                  </h3>
                  <div className="mt-2.5 max-h-48 space-y-2 overflow-y-auto">
                    {selected.messages.map((m) => (
                      <div key={m.id} className="rounded-lg bg-[#F8FAFC] p-2.5 text-xs">
                        <strong className="text-[10px] text-[#1756A9] uppercase">
                          {m.role === "USER" ? "Người dùng" : "Trợ lý"}
                        </strong>
                        <p className="mt-0.5 line-clamp-2 text-[#14213D]">{m.content}</p>
                      </div>
                    ))}
                    {!selected.messages.length && (
                      <p className="text-xs text-[#667085]">Không có hội thoại liên kết.</p>
                    )}
                  </div>
                </div>

                {/* Linked Citations */}
                <div className="rounded-xl border border-[#E6EBF2] bg-white p-4 shadow-sm">
                  <h3 className="text-xs font-bold text-[#102D5C] flex items-center gap-1.5">
                    <BookOpenCheck size={14} className="text-[#1756A9]" />
                    <span>Nguồn trích dẫn</span>
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {selected.citations.map((c, i) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSource({ kind: "citation", id: c.id })}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E6EBF2] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#102D5C] hover:border-[#2588E8]"
                      >
                        <BookOpenCheck size={12} className="text-[#1756A9]" />
                        <span>Nguồn {i + 1}</span>
                      </button>
                    ))}
                    {!selected.citations.length && (
                      <p className="text-xs text-[#667085]">Không có trích dẫn liên kết.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Evidence Files */}
              <div className="rounded-xl border border-[#E6EBF2] bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#102D5C] flex items-center gap-1.5">
                    <Paperclip size={14} className="text-[#1756A9]" />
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
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#E6EBF2] bg-[#F8FAFC] px-3 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-[#14213D]">
                        {file.fileName}
                        <span className="ml-1 text-[11px] text-[#667085]">({file.scanStatus})</span>
                      </span>
                      <div className="flex items-center gap-3 shrink-0">
                        <a
                          href={`/api/cases/${selected.id}/files/${file.id}`}
                          className="font-semibold text-[#1756A9] hover:underline"
                        >
                          Tải xuống
                        </a>
                        <button
                          type="button"
                          disabled={busy || selected.status === "ARCHIVED"}
                          className="text-[#EC2938] hover:underline"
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
          )}
        </main>
      </div>

      {/* Create Case Modal Dialog */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tạo tình huống"
          className="fixed inset-0 z-50 grid place-items-center bg-[#102D5C]/40 p-4 backdrop-blur-sm"
        >
          <form
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-[#E6EBF2]"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              try {
                const created = await request("/api/cases", "POST", newCase);
                setCreateOpen(false);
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
            <div className="flex items-center justify-between pb-3 border-b border-[#E6EBF2]">
              <h2 className="text-base font-bold text-[#102D5C]">Tạo tình huống mới</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-[#667085] hover:bg-[#F0F4FA]"
                aria-label="Đóng"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#14213D] mb-1">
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
                <label className="block text-xs font-semibold text-[#14213D] mb-1">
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
                  <label className="block text-xs font-semibold text-[#667085] mb-1">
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
                  <label className="block text-xs font-semibold text-[#667085] mb-1">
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

            <div className="mt-5 flex justify-end gap-2 border-t border-[#E6EBF2] pt-3">
              <button
                type="button"
                className="btn-secondary text-xs"
                onClick={() => setCreateOpen(false)}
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
      <SourceViewer source={source} onClose={() => setSource(undefined)} />
    </div>
  );
}
