"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Download,
  FileCheck2,
  FileText,
  Filter,
  History,
  LockKeyhole,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  UploadCloud,
  X
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ClassificationBadge, StatusBadge } from "@/components/badges";
import type { DocumentListItem } from "@/modules/documents/application/document-repository";
import type { DocumentStatus, SecurityClassification } from "@/modules/documents/domain/governance";
import { VN_TIME_ZONE } from "@/lib/date-utils";

type Directory = {
  departments: Array<{ id: string; name: string }>;
  roles: Array<{ id: string; name: string }>;
  users: Array<{ id: string; name: string }>;
};

type Detail = {
  document: {
    id: string;
    title: string;
    description: string | null;
    type: string;
    status: DocumentStatus;
    classification: SecurityClassification;
    ownerId: string;
    ownerDepartmentId: string | null;
    effectiveAt: string | null;
    expiresAt: string | null;
    reviewAt: string | null;
    aiProcessingAllowed: boolean;
    externalAiProcessingAllowed: boolean;
    tags: string[];
  };
  versions: Array<{
    id: string;
    version: number;
    status: DocumentStatus;
    processingStatus: string;
    sourceFileName: string;
    mimeType: string;
    byteSize: number;
    checksumSha256: string;
    parsedText: string | null;
    scannerStatus: string;
    scannerProvider: string | null;
    ocrStatus: string;
    processingError: string | null;
    chunkCount: number;
    createdAt: string;
    jobs: Array<{ id: string; status: string; attempts: number; lastErrorMessage: string | null }>;
  }>;
  permissions: Array<{
    id: string;
    effect: "ALLOW" | "DENY";
    roleId: string | null;
    departmentId: string | null;
    userId: string | null;
  }>;
};

const processingTone: Record<string, string> = {
  INDEX_READY: "bg-emerald-50 text-emerald-800",
  FAILED: "bg-red-50 text-red-800",
  PROCESSING: "bg-blue-50 text-blue-800",
  SCANNING: "bg-cyan-50 text-cyan-800",
  QUARANTINED: "bg-amber-50 text-amber-800",
  ARCHIVED: "bg-slate-100 text-slate-600"
};
const clientRenderedAt = Date.now();

const displayLabel: Record<string, string> = {
  INDEX_READY: "Sẵn sàng tra cứu",
  FAILED: "Xử lý lỗi",
  PROCESSING: "Đang xử lý",
  SCANNING: "Đang quét",
  QUARANTINED: "Cách ly an toàn",
  ARCHIVED: "Đã lưu trữ",
  UPLOADED: "Đã tải lên",
  PARSED: "Đã trích xuất",
  CHUNKED: "Đã phân đoạn"
};

function ProcessingBadge({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${processingTone[value] ?? "bg-violet-50 text-violet-800"}`}
    >
      {displayLabel[value] ?? value.replaceAll("_", " ")}
    </span>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function DocumentsWorkspace({
  initial,
  canManage,
  manageableDepartmentIds = "ALL",
  databaseAvailable,
  directory
}: {
  initial: { items: DocumentListItem[]; total: number };
  canManage: boolean;
  /** Departments whose documents this user may change; "ALL" for ADMIN. Mirrors canManageDocumentsOf. */
  manageableDepartmentIds?: string[] | "ALL";
  databaseAvailable: boolean;
  directory: Directory;
}) {
  const [documents, setDocuments] = useState(initial.items);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [newVersionFor, setNewVersionFor] = useState<{ id: string; title: string }>();
  const [selected, setSelected] = useState<Detail>();
  const [detailLoading, setDetailLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [workspaceMessage, setWorkspaceMessage] = useState("");

  const filtered = useMemo(
    () =>
      documents.filter(
        (item) =>
          (status === "ALL" || item.status === status) &&
          `${item.title} ${item.type} ${item.department ?? ""}`
            .toLowerCase()
            .includes(query.toLowerCase())
      ),
    [documents, query, status]
  );
  const active = documents.filter((item) => item.status === "ACTIVE").length;
  const failed = documents.filter(
    (item) => item.latestVersion?.processingStatus === "FAILED"
  ).length;
  const expiring = documents.filter((item) => {
    if (!item.expiresAt || item.status !== "ACTIVE") return false;
    const days = (new Date(item.expiresAt).getTime() - clientRenderedAt) / 86_400_000;
    return days >= 0 && days <= 30;
  }).length;

  async function refresh() {
    setRefreshing(true);
    setWorkspaceMessage("");
    try {
      const response = await fetch("/api/documents?pageSize=50", { cache: "no-store" });
      if (!response.ok) throw new Error("REFRESH_FAILED");
      setDocuments((await response.json()).items);
      setWorkspaceMessage("Danh sách tài liệu đã được cập nhật.");
    } catch {
      setWorkspaceMessage("Không thể làm mới danh sách tài liệu. Vui lòng thử lại.");
    } finally {
      setRefreshing(false);
    }
  }

  const activeDetailSessionRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const closeDetail = useCallback(() => {
    activeDetailSessionRef.current++;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setDetailLoading(false);
    setSelected(undefined);
  }, []);

  async function openDetail(id: string) {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const sessionId = ++activeDetailSessionRef.current;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setDetailLoading(true);
    setWorkspaceMessage("");
    try {
      const response = await fetch(`/api/documents/${id}`, {
        cache: "no-store",
        signal: controller.signal
      });
      if (activeDetailSessionRef.current !== sessionId) return;
      if (!response.ok) throw new Error("DETAIL_FAILED");
      const data = await response.json();
      if (activeDetailSessionRef.current !== sessionId) return;
      setSelected(data);
    } catch (err: unknown) {
      if (activeDetailSessionRef.current !== sessionId) return;
      if (err instanceof DOMException && err.name === "AbortError") return;
      setSelected(undefined);
      setWorkspaceMessage("Không thể mở tài liệu hoặc bạn không còn quyền truy cập.");
    } finally {
      if (activeDetailSessionRef.current === sessionId) {
        setDetailLoading(false);
        abortControllerRef.current = null;
      }
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Quản trị tri thức"
        title="Tài liệu"
        description="Tiếp nhận an toàn, quản lý phiên bản và chuẩn bị tri thức theo quyền truy cập."
        action={
          canManage ? (
            <button type="button" onClick={() => setUploadOpen(true)} className="btn-primary">
              <UploadCloud size={17} /> Tải tài liệu lên
            </button>
          ) : undefined
        }
      />

      {!databaseAvailable && (
        <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Kho tài liệu chưa kết nối. Hãy khởi động PostgreSQL và chạy migration để sử dụng không
          gian này.
        </div>
      )}

      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Metric icon={FileText} label="Tài liệu được xem" value={documents.length} color="blue" />
        <Metric icon={FileCheck2} label="Đang hiệu lực" value={active} color="green" />
        <Metric icon={CalendarClock} label="Sắp cần rà soát" value={expiring} color="amber" />
        <Metric icon={ShieldCheck} label="Cần chú ý" value={failed} color="red" />
      </div>

      <section className="surface-panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#E7EFF7] p-4 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8090A5]" size={17} />
            <span className="sr-only">Tìm tài liệu</span>
            <input
              name="document-query"
              autoComplete="off"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm theo tiêu đề, loại hoặc phòng ban"
              className="h-11 w-full rounded-xl border border-[#D8E5F1] bg-[#F8FBFE] !pl-10 pr-3 text-sm outline-none transition focus:border-[#2588E8] focus:bg-white focus:ring-2 focus:ring-[#2588E8]/20"
            />
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-[#D8E5F1] bg-white px-3 transition focus-within:border-[#2588E8] focus-within:ring-2 focus-within:ring-[#2588E8]/20">
            <Filter size={16} className="text-[#65758B]" />
            <span className="sr-only">Lọc theo trạng thái</span>
            <select
              name="document-status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="h-11 bg-transparent text-sm cursor-pointer outline-none focus:outline-none focus-visible:outline-none"
            >
              <option value="ALL">Mọi trạng thái</option>
              <option value="DRAFT">Bản nháp</option>
              <option value="ACTIVE">Đang hiệu lực</option>
              <option value="SUPERSEDED">Đã thay thế</option>
              <option value="EXPIRED">Hết hiệu lực</option>
              <option value="ARCHIVED">Đã lưu trữ</option>
            </select>
          </label>
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            aria-label="Làm mới danh sách tài liệu"
            className="grid h-11 w-11 place-items-center rounded-xl border border-[#D8E5F1] text-[#1756A9] hover:bg-blue-50 disabled:cursor-wait disabled:opacity-60"
          >
            <RefreshCw size={17} className={refreshing ? "animate-spin" : undefined} />
          </button>
        </div>

        {workspaceMessage && (
          <p
            role="status"
            aria-live="polite"
            className="border-b border-[#E7EFF7] bg-[#F8FBFE] px-4 py-2 text-xs text-[#52647A]"
          >
            {workspaceMessage}
          </p>
        )}

        {filtered.length ? (
          <>
            <div className="divide-y divide-[#EDF3F8] md:hidden">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openDetail(item.id)}
                  className="block w-full p-4 text-left transition-colors hover:bg-[#F7FAFD]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <strong className="block truncate text-sm text-[#102D5C]">
                        {item.title}
                      </strong>
                      <span className="mt-1 block text-xs text-[#65758B]">
                        {item.type.replaceAll("_", " ")} · v{item.latestVersion?.version ?? "—"}
                      </span>
                    </div>
                    <ChevronRight className="shrink-0 text-[#1756A9]" size={18} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <StatusBadge value={item.status as DocumentStatus} />
                    <ClassificationBadge value={item.classification as SecurityClassification} />
                    {item.latestVersion && (
                      <ProcessingBadge value={item.latestVersion.processingStatus} />
                    )}
                  </div>
                </button>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="sticky top-0 bg-[#F3F8FD] text-[11px] uppercase tracking-[.12em] text-[#65758B]">
                  <tr>
                    <th className="px-5 py-3 font-bold">Tài liệu</th>
                    <th className="px-4 py-3 font-bold">Quản trị</th>
                    <th className="px-4 py-3 font-bold">Phiên bản</th>
                    <th className="px-4 py-3 font-bold">Xử lý</th>
                    <th className="px-4 py-3 font-bold">Phòng ban</th>
                    <th className="px-4 py-3 font-bold">Hiệu lực</th>
                    <th className="px-5 py-3">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF3F8]">
                  {filtered.map((item) => (
                    <tr key={item.id} className="group transition-colors hover:bg-[#F3F8FD]/80">
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => openDetail(item.id)}
                          className="text-left"
                        >
                          <span className="block max-w-[290px] truncate font-bold text-[#14213D] group-hover:text-[#1756A9]">
                            {item.title}
                          </span>
                          <span className="mt-1 block text-xs text-[#718096]">
                            {item.type.replaceAll("_", " ")} · {item.owner}
                          </span>
                        </button>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col items-start gap-1.5">
                          <StatusBadge value={item.status as DocumentStatus} />
                          <ClassificationBadge
                            value={item.classification as SecurityClassification}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-4 font-semibold">
                        v{item.latestVersion?.version ?? "—"}
                      </td>
                      <td className="px-4 py-4">
                        {item.latestVersion ? (
                          <ProcessingBadge value={item.latestVersion.processingStatus} />
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-4 text-[#52647A]">
                        {item.department ?? "Toàn ngân hàng"}
                      </td>
                      <td className="px-4 py-4 text-[#52647A]">
                        {item.effectiveAt
                          ? new Date(item.effectiveAt).toLocaleDateString("vi-VN", VN_TIME_ZONE)
                          : "Chưa đặt"}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openDetail(item.id)}
                          className="rounded-lg p-2 text-[#1756A9] hover:bg-blue-50"
                          aria-label={`Xem ${item.title}`}
                        >
                          <ChevronRight size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="px-6 py-16 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-[#2588E8]">
              <FileText size={26} />
            </span>
            <h3 className="mt-3 font-bold">Không có tài liệu trong phạm vi này</h3>
            <p className="mt-1 text-sm text-[#65758B]">
              Tải lên tài liệu thử nghiệm đã phê duyệt hoặc điều chỉnh bộ lọc.
            </p>
          </div>
        )}
      </section>

      {(uploadOpen || newVersionFor) && (
        <UploadDialog
          directory={directory}
          document={newVersionFor}
          onClose={() => {
            setUploadOpen(false);
            setNewVersionFor(undefined);
          }}
          onComplete={async (documentId) => {
            await refresh();
            setUploadOpen(false);
            setNewVersionFor(undefined);
            await openDetail(documentId);
          }}
        />
      )}
      {(selected || detailLoading) && (
        <DetailDrawer
          detail={selected}
          loading={detailLoading}
          canManage={
            canManage &&
            (manageableDepartmentIds === "ALL" ||
              (!!selected?.document.ownerDepartmentId &&
                manageableDepartmentIds.includes(selected.document.ownerDepartmentId)))
          }
          directory={directory}
          hasNestedModal={Boolean(uploadOpen || newVersionFor)}
          onClose={closeDetail}
          onRefresh={async () => selected && openDetail(selected.document.id)}
          onNewVersion={(document) => setNewVersionFor(document)}
        />
      )}
    </>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  color
}: {
  icon: typeof FileText;
  label: string;
  value: number;
  color: "blue" | "green" | "amber" | "red";
}) {
  const styles = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-700"
  };
  return (
    <div className="surface-card flex min-h-24 items-center gap-3 p-3 sm:p-4">
      <span
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl sm:h-10 sm:w-10 ${styles[color]}`}
      >
        <Icon size={19} />
      </span>
      <div>
        <p className="text-xl font-bold text-[#102D5C] sm:text-2xl">{value}</p>
        <p className="text-[11px] leading-4 text-[#65758B] sm:text-xs">{label}</p>
      </div>
    </div>
  );
}

function UploadDialog({
  directory,
  document,
  onClose,
  onComplete
}: {
  directory: Directory;
  document?: { id: string; title: string };
  onClose(): void;
  onComplete(id: string): void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  const [dragging, setDragging] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<false | "ready" | "failed">(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return setError("Hãy chọn một tệp được hỗ trợ.");
    setPending(true);
    setError("");
    const values = new FormData(event.currentTarget);
    const payload = {
      title: String(values.get("title")),
      description: String(values.get("description") ?? ""),
      documentId: document?.id,
      documentType: String(values.get("documentType")),
      departmentId: String(values.get("departmentId") || "") || undefined,
      classification: String(values.get("classification")),
      effectiveAt: String(values.get("effectiveAt") ?? ""),
      expiresAt: String(values.get("expiresAt") ?? ""),
      tags: String(values.get("tags") ?? "")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      aiProcessingAllowed: values.get("aiProcessingAllowed") === "on",
      externalAiProcessingAllowed: values.get("externalAiProcessingAllowed") === "on",
      changeNote: String(values.get("changeNote") ?? "")
    };
    const request = new FormData();
    request.set("file", file);
    request.set("metadata", JSON.stringify(payload));
    const response = await fetch("/api/documents/upload", { method: "POST", body: request });
    const result = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(
        result.duplicate
          ? `${result.error} ${result.duplicate.title} v${result.duplicate.version}.`
          : result.error
      );
      return;
    }
    setDone(result.processing?.failed ? "failed" : "ready");
    window.setTimeout(() => onComplete(result.documentId), 500);
  }

  return (
    <Modal
      title={document ? `Phiên bản mới · ${document.title}` : "Tải tài liệu an toàn"}
      onClose={onClose}
    >
      {done ? (
        <div className="grid min-h-72 place-items-center text-center">
          <div>
            {done === "ready" ? (
              <CheckCircle2 className="mx-auto text-emerald-600" size={44} />
            ) : (
              <ShieldCheck className="mx-auto text-amber-600" size={44} />
            )}
            <h3 className="mt-3 text-xl font-bold">
              {done === "ready" ? "Đã xử lý tệp tải lên" : "Tệp cần được rà soát"}
            </h3>
            <p className="mt-1 text-sm text-[#65758B]">
              {done === "ready"
                ? "Phiên bản đã sẵn sàng để rà soát và chưa được tự động kích hoạt."
                : "Tệp gốc đã được lưu an toàn nhưng quá trình xử lý thất bại. Phiên bản vẫn là bản nháp và chưa sẵn sàng để truy xuất."}
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <button
            type="button"
            onClick={() => input.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              setFile(event.dataTransfer.files[0]);
            }}
            className={`w-full rounded-2xl border-2 border-dashed p-7 text-center transition ${dragging ? "border-[#2588E8] bg-blue-50" : "border-[#C9DCEC] bg-[#F8FBFE] hover:border-[#2588E8]"}`}
          >
            <UploadCloud className="mx-auto text-[#2588E8]" size={31} />
            <span className="mt-2 block font-bold">
              {file ? file.name : "Thả tệp vào đây hoặc chọn tệp"}
            </span>
            <span className="mt-1 block text-xs text-[#65758B]">
              PDF, DOCX, XLSX, TXT, PNG, JPG hoặc WEBP · tối đa 25 MB
            </span>
            {file && (
              <span className="mt-2 block text-xs font-semibold text-[#1756A9]">
                {formatBytes(file.size)}
              </span>
            )}
          </button>
          <input
            ref={input}
            hidden
            type="file"
            accept=".pdf,.docx,.xlsx,.txt,.png,.jpg,.jpeg,.webp"
            onChange={(event) => setFile(event.target.files?.[0])}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tiêu đề">
              <input
                name="title"
                required
                defaultValue={document?.title ?? ""}
                className="form-input"
              />
            </Field>
            <Field label="Loại tài liệu">
              <select name="documentType" className="form-input">
                <option value="SOP">SOP</option>
                <option value="INTERNAL_POLICY">Chính sách nội bộ</option>
                <option value="REGULATION">Quy định</option>
                <option value="MANUAL">Hướng dẫn sử dụng</option>
                <option value="CHECKLIST">Danh mục kiểm tra</option>
                <option value="TRAINING_MATERIAL">Tài liệu đào tạo</option>
                <option value="FAQ">FAQ</option>
                <option value="APPROVED_HISTORICAL_CASE">Tình huống lịch sử đã duyệt</option>
                <option value="OTHER">Khác</option>
              </select>
            </Field>
            <Field label="Phân loại bảo mật">
              <select name="classification" className="form-input">
                <option value="INTERNAL">Nội bộ</option>
                <option value="CONFIDENTIAL">Mật</option>
                <option value="RESTRICTED">Hạn chế</option>
                <option value="PUBLIC">Công khai</option>
              </select>
            </Field>
            <Field label="Phòng ban sở hữu">
              <select name="departmentId" className="form-input">
                <option value="">Toàn ngân hàng</option>
                {directory.departments.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Ngày hiệu lực">
              <input name="effectiveAt" type="date" className="form-input" />
            </Field>
            <Field label="Ngày hết hiệu lực">
              <input name="expiresAt" type="date" className="form-input" />
            </Field>
          </div>
          <Field label="Mô tả">
            <textarea name="description" rows={2} className="form-input resize-none" />
          </Field>
          <Field label="Nhãn (ngăn cách bằng dấu phẩy)">
            <input name="tags" className="form-input" placeholder="credit, onboarding" />
          </Field>
          {document && (
            <Field label="Ghi chú thay đổi">
              <input
                name="changeNote"
                required
                className="form-input"
                placeholder="Phiên bản này đã thay đổi điều gì?"
              />
            </Field>
          )}
          <div className="grid gap-2 rounded-xl bg-[#F5F9FD] p-3 text-sm">
            <label className="flex items-center gap-2">
              <input name="aiProcessingAllowed" type="checkbox" defaultChecked /> Cho phép AI nội bộ
              xử lý
            </label>
            <label className="flex items-center gap-2">
              <input name="externalAiProcessingAllowed" type="checkbox" /> Cho phép AI bên ngoài đã
              được phê duyệt xử lý
            </label>
          </div>
          {pending && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
              <span className="font-bold">Đang tiếp nhận tệp an toàn.</span> Hệ thống đang kiểm tra,
              quét, trích xuất và chia đoạn. Kết quả tiếp theo phản ánh trạng thái đã được lưu.
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D8E5F1] px-4 py-2.5 text-sm font-bold"
            >
              Hủy
            </button>
            <button
              disabled={pending}
              className="rounded-xl bg-[#1756A9] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
            >
              {pending ? "Đang xử lý…" : document ? "Tạo phiên bản" : "Tải lên an toàn"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-semibold text-[#33465D]">
      <span className="mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}

function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  );
}

function Modal({
  title,
  onClose,
  children
}: {
  title: string;
  onClose(): void;
  children: React.ReactNode;
}) {
  const modalRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const handleClose = useCallback(() => {
    onClose();
    if (openerRef.current && typeof openerRef.current.focus === "function") {
      openerRef.current.focus();
    }
  }, [onClose]);

  useEffect(() => {
    if (
      !openerRef.current &&
      typeof document !== "undefined" &&
      document.activeElement instanceof HTMLElement
    ) {
      openerRef.current = document.activeElement;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (openerRef.current && typeof openerRef.current.focus === "function") {
        openerRef.current.focus();
      }
    };
  }, []);

  useEffect(() => {
    if (modalRef.current) {
      const closeBtn = modalRef.current.querySelector<HTMLElement>('button[aria-label="Đóng"]');
      if (closeBtn) {
        closeBtn.focus();
      } else {
        const items = getFocusableElements(modalRef.current);
        items[0]?.focus();
      }
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Tab") {
        if (!modalRef.current) return;
        const items = getFocusableElements(modalRef.current);
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];

        if (event.shiftKey) {
          if (
            document.activeElement === first ||
            !modalRef.current.contains(document.activeElement)
          ) {
            event.preventDefault();
            last.focus();
          }
        } else {
          if (
            document.activeElement === last ||
            !modalRef.current.contains(document.activeElement)
          ) {
            event.preventDefault();
            first.focus();
          }
        }
      } else if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleClose]);

  return (
    <div
      ref={modalRef}
      className="fixed inset-0 z-[80] grid place-items-center bg-[#071A33]/55 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="controlled-intake-dialog-title"
    >
      <div className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2ECF5] bg-white/95 px-6 py-4 backdrop-blur">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#2588E8]">
              Tiếp nhận có kiểm soát
            </p>
            <h2 id="controlled-intake-dialog-title" className="text-xl font-black text-[#102D5C]">
              {title}
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="rounded-xl p-2 text-[#65758B] hover:bg-slate-100"
            aria-label="Đóng"
          >
            <X />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

function DetailDrawer({
  detail,
  loading,
  canManage,
  directory,
  hasNestedModal,
  onClose,
  onRefresh,
  onNewVersion
}: {
  detail?: Detail;
  loading: boolean;
  canManage: boolean;
  directory: Directory;
  hasNestedModal?: boolean;
  onClose(): void;
  onRefresh(): void;
  onNewVersion(document: { id: string; title: string }): void;
}) {
  const [tab, setTab] = useState<"overview" | "text" | "versions" | "permissions">("overview");
  const [message, setMessage] = useState("");
  const drawerRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const hasEnteredFocusRef = useRef(false);

  const handleClose = useCallback(() => {
    onClose();
    if (openerRef.current && typeof openerRef.current.focus === "function") {
      openerRef.current.focus();
    }
  }, [onClose]);

  useEffect(() => {
    if (
      !openerRef.current &&
      typeof document !== "undefined" &&
      document.activeElement instanceof HTMLElement
    ) {
      if (
        document.activeElement !== document.body &&
        !drawerRef.current?.contains(document.activeElement)
      ) {
        openerRef.current = document.activeElement;
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      if (openerRef.current && typeof openerRef.current.focus === "function") {
        openerRef.current.focus();
      }
    };
  }, []);

  useEffect(() => {
    if (!loading && detail && !hasEnteredFocusRef.current && drawerRef.current) {
      hasEnteredFocusRef.current = true;
      const closeBtn = drawerRef.current.querySelector<HTMLElement>('button[aria-label="Đóng"]');
      if (closeBtn) {
        closeBtn.focus();
      } else {
        const items = getFocusableElements(drawerRef.current);
        items[0]?.focus();
      }
    }
  }, [loading, detail]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Tab") {
        if (hasNestedModal || !drawerRef.current) return;
        if (typeof document !== "undefined") {
          const dialogs = document.querySelectorAll('[role="dialog"]');
          if (dialogs.length > 1) return;
        }
        const items = getFocusableElements(drawerRef.current);
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];

        if (event.shiftKey) {
          if (
            document.activeElement === first ||
            !drawerRef.current.contains(document.activeElement)
          ) {
            event.preventDefault();
            last.focus();
          }
        } else {
          if (
            document.activeElement === last ||
            !drawerRef.current.contains(document.activeElement)
          ) {
            event.preventDefault();
            first.focus();
          }
        }
      } else if (event.key === "Escape") {
        if (hasNestedModal) return;
        if (typeof document !== "undefined") {
          const dialogs = document.querySelectorAll('[role="dialog"]');
          if (dialogs.length > 1) return;
        }
        event.preventDefault();
        event.stopPropagation();
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hasNestedModal, handleClose]);
  if (loading || !detail)
    return (
      <div className="fixed inset-0 z-[70] flex justify-end bg-[#071A33]/25 backdrop-blur-sm">
        <button className="flex-1" onClick={handleClose} aria-label="Đóng chi tiết" />
        <aside
          className="h-full w-full max-w-2xl space-y-5 bg-white p-6"
          role="status"
          aria-label="Đang tải chi tiết tài liệu"
        >
          <div className="flex items-center justify-between pb-2 border-b border-[#E7EFF7]">
            <span className="text-xs font-semibold text-[#65758B]">
              Đang tải chi tiết tài liệu...
            </span>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl p-2 hover:bg-slate-100 text-[#65758B]"
              aria-label="Đóng"
            >
              <X />
            </button>
          </div>
          <div className="skeleton h-8 w-4/5" />
          <div className="flex gap-2">
            <div className="skeleton h-7 w-24" />
            <div className="skeleton h-7 w-28" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="skeleton h-24" />
            <div className="skeleton h-24" />
            <div className="skeleton h-24" />
            <div className="skeleton h-24" />
          </div>
          <div className="skeleton h-52" />
        </aside>
      </div>
    );
  const latest = detail.versions[0];
  async function action(versionId: string, actionName: string) {
    if (
      actionName === "ARCHIVE" &&
      !window.confirm("Lưu trữ phiên bản này? Phiên bản sẽ không còn dùng để truy xuất.")
    )
      return;
    setMessage("");
    try {
      const response = await fetch(
        `/api/documents/${detail!.document.id}/versions/${versionId}/action`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: actionName })
        }
      );
      const result = await response.json();
      setMessage(response.ok ? "Đã hoàn tất thao tác." : result.error);
      if (response.ok) onRefresh();
    } catch {
      setMessage("Không thể hoàn tất thao tác. Vui lòng thử lại.");
    }
  }
  return (
    <div className="fixed inset-0 z-[70] flex justify-end bg-[#071A33]/35 backdrop-blur-sm">
      <button className="flex-1" onClick={handleClose} aria-label="Đóng chi tiết" />
      <aside
        ref={drawerRef}
        className="h-full w-full max-w-3xl overflow-y-auto border-l border-[#DCE8F4] bg-[#F6FAFD] shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="document-detail-drawer-title"
      >
        <div className="sticky top-0 z-10 border-b border-[#DCE8F4] bg-white/95 p-5 backdrop-blur">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="mb-2 flex flex-wrap gap-2">
                <StatusBadge value={detail.document.status} />
                <ClassificationBadge value={detail.document.classification} />
                {latest && <ProcessingBadge value={latest.processingStatus} />}
              </div>
              <h2
                id="document-detail-drawer-title"
                className="text-2xl font-semibold tracking-tight text-[#102D5C]"
              >
                {detail.document.title}
              </h2>
              <p className="mt-1 text-sm text-[#65758B]">
                {detail.document.type.replaceAll("_", " ")} ·{" "}
                {latest ? `Phiên bản ${latest.version}` : "Chưa có phiên bản"}
              </p>
            </div>
            <button
              onClick={handleClose}
              className="rounded-xl p-2 hover:bg-slate-100"
              aria-label="Đóng"
            >
              <X />
            </button>
          </div>
          <div className="mt-4 flex gap-1 overflow-x-auto">
            {(["overview", "text", "versions", "permissions"] as const).map((item) => (
              <button
                key={item}
                onClick={() => setTab(item)}
                className={`rounded-lg px-3 py-2 text-xs font-bold capitalize transition ${tab === item ? "bg-[#1756A9] text-white shadow-sm" : "text-[#52647A] hover:bg-blue-50"}`}
              >
                {
                  {
                    overview: "Tổng quan",
                    text: "Văn bản",
                    versions: "Phiên bản",
                    permissions: "Quyền truy cập"
                  }[item]
                }
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-4 p-5">
          {message && (
            <p
              role="status"
              aria-live="polite"
              className="rounded-xl bg-blue-50 p-3 text-sm text-blue-900"
            >
              {message}
            </p>
          )}
          {tab === "overview" && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Info label="Tệp nguồn" value={latest?.sourceFileName ?? "—"} />
                <Info label="Dung lượng" value={latest ? formatBytes(latest.byteSize) : "—"} />
                <Info
                  label="Scanner"
                  value={`${latest?.scannerStatus ?? "—"} · ${latest?.scannerProvider ?? "chưa ghi nhận"}`}
                />
                <Info label="OCR" value={latest?.ocrStatus ?? "—"} />
                <Info label="Số đoạn" value={String(latest?.chunkCount ?? 0)} />
                <Info
                  label="Mã kiểm tra"
                  value={latest ? `${latest.checksumSha256.slice(0, 16)}…` : "—"}
                />
              </div>
              {latest?.processingError && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                  <strong>Lỗi xử lý</strong>
                  <p className="mt-1">{latest.processingError}</p>
                </div>
              )}
              <div className="rounded-2xl border border-[#DCE8F4] bg-white p-4">
                <h3 className="font-bold">Thông tin quản trị</h3>
                <p className="mt-2 text-sm leading-6 text-[#52647A]">
                  {detail.document.description || "Chưa có mô tả."}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {detail.document.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
              {canManage && (
                <MetadataEditor detail={detail} directory={directory} onSaved={onRefresh} />
              )}
            </>
          )}
          {tab === "text" && (
            <div className="rounded-2xl border border-[#DCE8F4] bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-bold">Xem trước văn bản đã trích xuất</h3>
                <span className="text-xs text-[#65758B]">12.000 ký tự đầu tiên</span>
              </div>
              <pre className="max-h-[60vh] whitespace-pre-wrap font-sans text-sm leading-6 text-[#33465D]">
                {latest?.parsedText?.slice(0, 12_000) || "Chưa có văn bản đã trích xuất."}
              </pre>
            </div>
          )}
          {tab === "versions" && (
            <div className="space-y-3">
              {canManage && (
                <button
                  onClick={() =>
                    onNewVersion({ id: detail.document.id, title: detail.document.title })
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1756A9] px-4 py-2.5 text-sm font-bold text-white"
                >
                  <Plus size={16} /> Phiên bản mới
                </button>
              )}
              {detail.versions.map((version) => (
                <div key={version.id} className="rounded-2xl border border-[#DCE8F4] bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <History size={18} className="text-[#2588E8]" />
                      <strong>Phiên bản {version.version}</strong>
                      <StatusBadge value={version.status} />
                      <ProcessingBadge value={version.processingStatus} />
                    </div>
                    <span className="text-xs text-[#65758B]">
                      {new Date(version.createdAt).toLocaleString("vi-VN", VN_TIME_ZONE)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[#65758B]">
                    {version.sourceFileName} · {version.chunkCount} đoạn · số lần thử{" "}
                    {version.jobs[0]?.attempts ?? 0}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      href={`/api/documents/${detail.document.id}/versions/${version.id}/download`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E5F1] px-3 py-2 text-xs font-bold text-[#1756A9]"
                    >
                      <Download size={14} /> Tải xuống
                    </a>
                    {canManage &&
                      version.processingStatus === "INDEX_READY" &&
                      version.status === "DRAFT" && (
                        <button
                          onClick={() => action(version.id, "ACTIVATE")}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                        >
                          <CheckCircle2 size={14} /> Kích hoạt
                        </button>
                      )}
                    {canManage && version.processingStatus === "FAILED" && (
                      <button
                        onClick={() => action(version.id, "REPROCESS")}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white"
                      >
                        <RefreshCw size={14} /> Thử lại
                      </button>
                    )}
                    {canManage && version.status !== "ARCHIVED" && (
                      <button
                        onClick={() => action(version.id, "ARCHIVE")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold"
                      >
                        <Archive size={14} /> Lưu trữ
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          {tab === "permissions" && (
            <PermissionEditor
              detail={detail}
              directory={directory}
              canManage={canManage}
              onSaved={onRefresh}
            />
          )}
        </div>
      </aside>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#DCE8F4] bg-white p-4">
      <p className="text-[10px] font-bold uppercase tracking-[.14em] text-[#718096]">{label}</p>
      <p className="mt-1 break-all text-sm font-semibold text-[#243A55]">{value}</p>
    </div>
  );
}

function MetadataEditor({
  detail,
  directory,
  onSaved
}: {
  detail: Detail;
  directory: Directory;
  onSaved(): void;
}) {
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch(`/api/documents/${detail.document.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: String(form.get("title")),
        description: String(form.get("description") ?? ""),
        type: String(form.get("type")),
        ownerId: String(form.get("ownerId")),
        ownerDepartmentId: String(form.get("ownerDepartmentId") || "") || null,
        effectiveAt: String(form.get("effectiveAt") ?? ""),
        expiresAt: String(form.get("expiresAt") ?? ""),
        reviewAt: String(form.get("reviewAt") ?? ""),
        classification: String(form.get("classification")),
        tags: String(form.get("tags") ?? "")
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        aiProcessingAllowed: form.get("aiProcessingAllowed") === "on",
        externalAiProcessingAllowed: form.get("externalAiProcessingAllowed") === "on"
      })
    });
    setMessage(response.ok ? "Đã lưu thông tin quản trị." : "Không thể lưu thông tin quản trị.");
    if (response.ok) {
      setEditing(false);
      onSaved();
    }
  }
  if (!editing)
    return (
      <button
        onClick={() => setEditing(true)}
        className="rounded-xl border border-[#BFD4E8] bg-white px-4 py-2.5 text-sm font-bold text-[#1756A9]"
      >
        Chỉnh sửa thông tin quản trị
      </button>
    );
  const dateValue = (value: string | null) => value?.slice(0, 10) ?? "";
  return (
    <form onSubmit={save} className="space-y-4 rounded-2xl border border-[#DCE8F4] bg-white p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold">Thông tin quản trị</h3>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="text-xs font-bold text-[#65758B]"
        >
          Hủy
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Tiêu đề">
          <input
            name="title"
            defaultValue={detail.document.title}
            required
            className="form-input"
          />
        </Field>
        <Field label="Loại tài liệu">
          <select name="type" defaultValue={detail.document.type} className="form-input">
            <option value="REGULATION">Quy định</option>
            <option value="INTERNAL_POLICY">Chính sách nội bộ</option>
            <option value="SOP">SOP</option>
            <option value="MANUAL">Hướng dẫn sử dụng</option>
            <option value="CHECKLIST">Danh mục kiểm tra</option>
            <option value="TRAINING_MATERIAL">Tài liệu đào tạo</option>
            <option value="FAQ">FAQ</option>
            <option value="APPROVED_HISTORICAL_CASE">Tình huống lịch sử đã duyệt</option>
            <option value="OTHER">Khác</option>
          </select>
        </Field>
        <Field label="Phân loại bảo mật">
          <select
            name="classification"
            defaultValue={detail.document.classification}
            className="form-input"
          >
            <option value="PUBLIC">Công khai</option>
            <option value="INTERNAL">Nội bộ</option>
            <option value="CONFIDENTIAL">Mật</option>
            <option value="RESTRICTED">Hạn chế</option>
          </select>
        </Field>
        <Field label="Người sở hữu">
          <select name="ownerId" defaultValue={detail.document.ownerId} className="form-input">
            {directory.users.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Phòng ban sở hữu">
          <select
            name="ownerDepartmentId"
            defaultValue={detail.document.ownerDepartmentId ?? ""}
            className="form-input"
          >
            <option value="">Toàn ngân hàng</option>
            {directory.departments.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Ngày hiệu lực">
          <input
            name="effectiveAt"
            type="date"
            defaultValue={dateValue(detail.document.effectiveAt)}
            className="form-input"
          />
        </Field>
        <Field label="Ngày hết hiệu lực">
          <input
            name="expiresAt"
            type="date"
            defaultValue={dateValue(detail.document.expiresAt)}
            className="form-input"
          />
        </Field>
        <Field label="Ngày rà soát">
          <input
            name="reviewAt"
            type="date"
            defaultValue={dateValue(detail.document.reviewAt)}
            className="form-input"
          />
        </Field>
        <Field label="Nhãn">
          <input
            name="tags"
            defaultValue={detail.document.tags.join(", ")}
            className="form-input"
          />
        </Field>
      </div>
      <Field label="Mô tả">
        <textarea
          name="description"
          rows={3}
          defaultValue={detail.document.description ?? ""}
          className="form-input resize-none"
        />
      </Field>
      <div className="grid gap-2 rounded-xl bg-[#F5F9FD] p-3 text-sm">
        <label className="flex items-center gap-2">
          <input
            name="aiProcessingAllowed"
            type="checkbox"
            defaultChecked={detail.document.aiProcessingAllowed}
          />
          Cho phép AI nội bộ xử lý
        </label>
        <label className="flex items-center gap-2">
          <input
            name="externalAiProcessingAllowed"
            type="checkbox"
            defaultChecked={detail.document.externalAiProcessingAllowed}
          />
          Cho phép AI bên ngoài đã được phê duyệt xử lý
        </label>
      </div>
      <button className="rounded-xl bg-[#1756A9] px-4 py-2.5 text-sm font-bold text-white">
        Lưu thông tin quản trị
      </button>
      {message && <p className="text-sm text-[#52647A]">{message}</p>}
    </form>
  );
}

type EditableRule = Detail["permissions"][number] & {
  principal: "roleId" | "departmentId" | "userId";
};

function PermissionEditor({
  detail,
  directory,
  canManage,
  onSaved
}: {
  detail: Detail;
  directory: Directory;
  canManage: boolean;
  onSaved(): void;
}) {
  const [rules, setRules] = useState<EditableRule[]>(
    detail.permissions.map((item) => ({
      ...item,
      principal: item.roleId ? "roleId" : item.departmentId ? "departmentId" : "userId"
    }))
  );
  const [message, setMessage] = useState("");
  function options(principal: EditableRule["principal"]) {
    return principal === "roleId"
      ? directory.roles
      : principal === "departmentId"
        ? directory.departments
        : directory.users;
  }
  async function save() {
    const response = await fetch(`/api/documents/${detail.document.id}/permissions`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        permissions: rules.map((rule) => ({
          effect: rule.effect,
          roleId: rule.principal === "roleId" ? rule.roleId : null,
          departmentId: rule.principal === "departmentId" ? rule.departmentId : null,
          userId: rule.principal === "userId" ? rule.userId : null
        }))
      })
    });
    setMessage(response.ok ? "Đã lưu quyền truy cập." : "Không thể lưu quyền truy cập.");
    if (response.ok) onSaved();
  }
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <div className="flex gap-2">
          <LockKeyhole size={18} className="shrink-0" />
          <p>
            <strong>Phân loại bảo mật không thay thế danh sách quyền truy cập.</strong> Người dùng
            phải đáp ứng cả mức phân loại và quy tắc truy cập phù hợp. Quy tắc từ chối luôn được ưu
            tiên.
          </p>
        </div>
      </div>
      <div className="rounded-2xl border border-[#DCE8F4] bg-white p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold">Quy tắc truy cập</h3>
          {canManage && (
            <button
              onClick={() =>
                setRules([
                  ...rules,
                  {
                    id: crypto.randomUUID(),
                    effect: "ALLOW",
                    principal: "departmentId",
                    roleId: null,
                    departmentId: directory.departments[0]?.id ?? null,
                    userId: null
                  }
                ])
              }
              className="inline-flex items-center gap-1 text-xs font-bold text-[#1756A9]"
            >
              <Plus size={14} /> Thêm quy tắc
            </button>
          )}
        </div>
        <div className="mt-3 space-y-2">
          {rules.length === 0 && (
            <p className="text-sm text-[#65758B]">
              Chưa có quy tắc riêng. Quyền của người sở hữu và phòng ban sở hữu được áp dụng.
            </p>
          )}
          {rules.map((rule, index) => (
            <div
              key={rule.id}
              className="grid gap-2 rounded-xl bg-[#F7FAFD] p-3 sm:grid-cols-[110px_150px_1fr_36px]"
            >
              <select
                disabled={!canManage}
                value={rule.effect}
                onChange={(event) =>
                  setRules(
                    rules.map((item, i) =>
                      i === index
                        ? { ...item, effect: event.target.value as "ALLOW" | "DENY" }
                        : item
                    )
                  )
                }
                className="form-input"
              >
                <option value="ALLOW">Cho phép</option>
                <option value="DENY">Từ chối</option>
              </select>
              <select
                disabled={!canManage}
                value={rule.principal}
                onChange={(event) => {
                  const principal = event.target.value as EditableRule["principal"];
                  const first = options(principal)[0]?.id ?? null;
                  setRules(
                    rules.map((item, i) =>
                      i === index
                        ? {
                            ...item,
                            principal,
                            roleId: principal === "roleId" ? first : null,
                            departmentId: principal === "departmentId" ? first : null,
                            userId: principal === "userId" ? first : null
                          }
                        : item
                    )
                  );
                }}
                className="form-input"
              >
                <option value="departmentId">Phòng ban</option>
                <option value="roleId">Vai trò</option>
                <option value="userId">Người dùng cụ thể</option>
              </select>
              <select
                disabled={!canManage}
                value={rule[rule.principal] ?? ""}
                onChange={(event) =>
                  setRules(
                    rules.map((item, i) =>
                      i === index ? { ...item, [rule.principal]: event.target.value } : item
                    )
                  )
                }
                className="form-input"
              >
                {options(rule.principal).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              <button
                disabled={!canManage}
                onClick={() => setRules(rules.filter((_, i) => i !== index))}
                className="grid place-items-center rounded-lg text-red-700 hover:bg-red-50"
                aria-label="Gỡ quy tắc"
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
        {canManage && (
          <button
            onClick={save}
            className="mt-4 rounded-xl bg-[#1756A9] px-4 py-2.5 text-sm font-bold text-white"
          >
            Lưu quyền truy cập
          </button>
        )}
        {message && <p className="mt-2 text-sm text-[#52647A]">{message}</p>}
      </div>
    </div>
  );
}
