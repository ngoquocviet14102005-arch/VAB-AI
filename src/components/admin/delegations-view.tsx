"use client";

import { useState } from "react";
import type { DelegationListItem } from "@/modules/authorization/application/delegation-service";
import type {
  AccessScope,
  ClearanceLevel,
  OrgUnitType
} from "@/modules/authorization/domain/types";
import {
  CalendarClock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Clock,
  Plus,
  X,
  Check,
  Search,
  Filter
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DelegationsViewProps {
  initialDelegations: DelegationListItem[];
  users: Array<{ id: string; email: string; name: string }>;
  orgUnits: Array<{ id: string; code: string; name: string; type: OrgUnitType }>;
  positions: Array<{ id: string; code: string; name: string; level: number }>;
  functionalRoles: Array<{ id: string; code: string; name: string }>;
}

export function DelegationsView({
  initialDelegations,
  users,
  orgUnits,
  positions,
  functionalRoles
}: DelegationsViewProps) {
  const [delegations, setDelegations] = useState<DelegationListItem[]>(initialDelegations);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Form State
  const [formData, setFormData] = useState(() => {
    const start = new Date();
    const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
    return {
      fromUserId: "",
      toUserId: "",
      orgUnitId: "",
      positionCode: "",
      functionalRoleCodes: [] as string[],
      maximumClearance: "INTERNAL" as ClearanceLevel,
      accessScope: "ORG_UNIT" as AccessScope,
      validFrom: start.toISOString().slice(0, 16),
      validUntil: end.toISOString().slice(0, 16),
      reason: ""
    };
  });

  // Overview Counts
  const totalCount = delegations.length;
  const activeCount = delegations.filter((d) => d.computedStatus === "ACTIVE").length;
  const pendingCount = delegations.filter((d) => d.computedStatus === "PENDING_APPROVAL").length;
  const expiredOrRevokedCount = delegations.filter(
    (d) => d.computedStatus === "EXPIRED" || d.computedStatus === "REVOKED"
  ).length;

  const refreshList = async () => {
    try {
      const res = await fetch("/api/admin/delegations");
      const data = await res.json();
      if (data.delegations) {
        setDelegations(data.delegations);
      }
    } catch (err) {
      console.error("Failed to refresh delegations:", err);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setFeedback(null);

    try {
      const payload = {
        action: "CREATE",
        fromUserId: formData.fromUserId,
        toUserId: formData.toUserId,
        permissionScope: {
          orgUnitId: formData.orgUnitId || undefined,
          positionCode: formData.positionCode || undefined,
          functionalRoleCodes:
            formData.functionalRoleCodes.length > 0 ? formData.functionalRoleCodes : undefined,
          maximumClearance: formData.maximumClearance,
          accessScope: formData.accessScope
        },
        validFrom: new Date(formData.validFrom).toISOString(),
        validUntil: new Date(formData.validUntil).toISOString(),
        reason: formData.reason.trim()
      };

      const res = await fetch("/api/admin/delegations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể tạo ủy quyền.");
      }

      setFeedback({
        type: "success",
        text: "Tạo ủy quyền thành công và đã ghi nhật ký kiểm toán."
      });
      await refreshList();
      setTimeout(() => {
        setIsCreateOpen(false);
        setFeedback(null);
      }, 1000);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Đã xảy ra lỗi khi tạo ủy quyền."
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleApprove = async (delegationId: string) => {
    if (!confirm("Xác nhận phê duyệt ủy quyền truy cập này?")) return;
    setIsProcessing(true);
    try {
      const res = await fetch("/api/admin/delegations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "APPROVE", delegationId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Phê duyệt thất bại.");
      await refreshList();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Lỗi khi phê duyệt.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async (delegationId: string) => {
    const reason = prompt("Nhập lý do từ chối ủy quyền:");
    if (reason === null) return;
    setIsProcessing(true);
    try {
      const res = await fetch("/api/admin/delegations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REJECT",
          delegationId,
          reason: reason || "Từ chối bởi Quản trị viên"
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Từ chối thất bại.");
      await refreshList();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Lỗi khi từ chối.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRevoke = async (delegationId: string) => {
    const reason = prompt("Nhập lý do thu hồi ủy quyền:");
    if (reason === null) return;
    setIsProcessing(true);
    try {
      const res = await fetch("/api/admin/delegations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REVOKE",
          delegationId,
          reason: reason || "Thu hồi bởi Quản trị viên"
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Thu hồi thất bại.");
      await refreshList();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Lỗi khi thu hồi.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Filtered List
  const filteredDelegations = delegations.filter((item) => {
    if (statusFilter !== "ALL") {
      if (statusFilter === "ACTIVE" && item.computedStatus !== "ACTIVE") return false;
      if (statusFilter === "PENDING" && item.computedStatus !== "PENDING_APPROVAL") return false;
      if (statusFilter === "EXPIRED" && item.computedStatus !== "EXPIRED") return false;
      if (statusFilter === "REVOKED" && item.computedStatus !== "REVOKED") return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchFrom =
        item.fromUserName.toLowerCase().includes(q) || item.fromUserEmail.toLowerCase().includes(q);
      const matchTo =
        item.toUserName.toLowerCase().includes(q) || item.toUserEmail.toLowerCase().includes(q);
      const matchReason = item.reason.toLowerCase().includes(q);
      if (!matchFrom && !matchTo && !matchReason) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* ─── Metric Cards ───────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E6EBF2] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
              Tổng số ủy quyền
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F2F6FB] text-[#1756A9]">
              <CalendarClock size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-[#102D5C]">{totalCount}</div>
          <p className="mt-1 text-xs text-[#667085]">Toàn bộ ủy quyền đã khởi tạo</p>
        </div>

        <div className="rounded-xl border border-[#E6EBF2] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
              Đang hiệu lực
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-emerald-600">{activeCount}</div>
          <p className="mt-1 text-xs text-[#667085]">Có quyền truy cập thực thi</p>
        </div>

        <div className="rounded-xl border border-[#E6EBF2] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
              Chờ phê duyệt
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Clock size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-amber-600">{pendingCount}</div>
          <p className="mt-1 text-xs text-[#667085]">Yêu cầu thẩm quyền RESTRICTED</p>
        </div>

        <div className="rounded-xl border border-[#E6EBF2] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
              Hết hạn / Thu hồi
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <XCircle size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-[#667085]">{expiredOrRevokedCount}</div>
          <p className="mt-1 text-xs text-[#667085]">Không còn quyền hạn</p>
        </div>
      </div>

      {/* ─── Action Bar ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 rounded-xl border border-[#E6EBF2] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" size={16} />
            <input
              type="text"
              placeholder="Tìm theo tên người dùng, email, lý do..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-[#D0D5DD] bg-white py-2 pl-9 pr-3 text-sm text-[#102D5C] placeholder:text-[#98A2B3] focus:border-[#1756A9] focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <Filter size={16} className="text-[#667085]" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-sm text-[#344054] focus:border-[#1756A9] focus:outline-hidden"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang hiệu lực</option>
              <option value="PENDING">Chờ phê duyệt</option>
              <option value="EXPIRED">Đã hết hạn</option>
              <option value="REVOKED">Đã thu hồi</option>
            </select>
          </div>
        </div>

        <button
          onClick={() => {
            setIsCreateOpen(true);
            setFeedback(null);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1756A9] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#102D5C]"
        >
          <Plus size={16} />
          <span>Tạo ủy quyền mới</span>
        </button>
      </div>

      {/* ─── Delegations Table ─────────────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-xl border border-[#E6EBF2] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-[#344054]">
            <thead className="border-b border-[#E6EBF2] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#475467]">
              <tr>
                <th className="px-5 py-3.5">Người ủy quyền</th>
                <th className="px-5 py-3.5">Người nhận ủy quyền</th>
                <th className="px-5 py-3.5">Phạm vi ủy quyền</th>
                <th className="px-5 py-3.5">Thời hạn</th>
                <th className="px-5 py-3.5">Trạng thái</th>
                <th className="px-5 py-3.5">Người duyệt</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EBF2]">
              {filteredDelegations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-[#667085]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <CalendarClock size={32} className="text-[#98A2B3]" />
                      <p className="font-medium text-[#102D5C]">Không tìm thấy ủy quyền nào</p>
                      <p className="text-xs text-[#667085]">
                        Chưa có ủy quyền nào phù hợp với bộ lọc hiện tại.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredDelegations.map((item) => {
                  const scope = item.permissionScope;
                  const unit = orgUnits.find((u) => u.id === scope.orgUnitId);
                  const validFromStr = new Date(item.validFrom).toLocaleDateString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit"
                  });
                  const validUntilStr = new Date(item.validUntil).toLocaleDateString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit"
                  });
                  const audit = item.auditMetadata;
                  const latestAudit =
                    typeof audit.rejectedAt === "string"
                      ? { label: "Đã từ chối", at: audit.rejectedAt }
                      : typeof audit.revokedAt === "string"
                        ? { label: "Đã thu hồi", at: audit.revokedAt }
                        : typeof audit.expiredDetectedAt === "string"
                          ? { label: "Đã ghi nhận hết hạn", at: audit.expiredDetectedAt }
                          : typeof audit.approvedAt === "string"
                            ? { label: "Đã phê duyệt", at: audit.approvedAt }
                            : typeof audit.createdAt === "string"
                              ? { label: "Đã tạo", at: audit.createdAt }
                              : null;

                  return (
                    <tr key={item.id} className="transition-colors hover:bg-[#F9FAFB]">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-[#102D5C]">{item.fromUserName}</div>
                        <div className="text-xs text-[#667085]">{item.fromUserEmail}</div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="font-semibold text-[#102D5C]">{item.toUserName}</div>
                        <div className="text-xs text-[#667085]">{item.toUserEmail}</div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {unit && (
                            <span className="inline-flex items-center rounded-md bg-[#F2F6FB] px-2 py-0.5 text-xs font-medium text-[#1756A9]">
                              {unit.name}
                            </span>
                          )}
                          {scope.positionCode && (
                            <span className="inline-flex items-center rounded-md bg-[#F8FAFC] px-2 py-0.5 text-xs font-medium text-[#475467] border border-[#E6EBF2]">
                              CV: {scope.positionCode}
                            </span>
                          )}
                          {scope.maximumClearance && (
                            <span
                              className={cn(
                                "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold",
                                scope.maximumClearance === "RESTRICTED"
                                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                                  : scope.maximumClearance === "CONFIDENTIAL"
                                    ? "bg-amber-50 text-amber-700 border border-amber-200"
                                    : "bg-blue-50 text-blue-700 border border-blue-200"
                              )}
                            >
                              {scope.maximumClearance}
                            </span>
                          )}
                          {scope.functionalRoleCodes &&
                            scope.functionalRoleCodes.map((r) => (
                              <span
                                key={r}
                                className="inline-flex items-center rounded-md bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-700"
                              >
                                {r}
                              </span>
                            ))}
                        </div>
                        <div className="mt-1 text-xs text-[#667085] line-clamp-1 italic">
                          &quot;{item.reason}&quot;
                        </div>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-xs text-[#475467]">
                        <div>{validFromStr}</div>
                        <div className="text-[#98A2B3]">đến {validUntilStr}</div>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        {item.computedStatus === "ACTIVE" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Đang hiệu lực
                          </span>
                        )}
                        {item.computedStatus === "PENDING_APPROVAL" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                            Chờ phê duyệt
                          </span>
                        )}
                        {item.computedStatus === "EXPIRED" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                            Đã hết hạn
                          </span>
                        )}
                        {item.computedStatus === "REVOKED" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                            Đã thu hồi
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-xs text-[#475467]">
                        {item.approvedByName ? (
                          <div className="font-medium text-[#102D5C]">{item.approvedByName}</div>
                        ) : scope.maximumClearance === "RESTRICTED" ? (
                          <span className="text-amber-600 font-medium">Chờ duyệt</span>
                        ) : (
                          <span className="text-[#98A2B3]">Tự động duyệt</span>
                        )}
                        {latestAudit && (
                          <div className="mt-1 text-[11px] text-[#667085]">
                            {latestAudit.label} · {new Date(latestAudit.at).toLocaleString("vi-VN")}
                          </div>
                        )}
                      </td>

                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {item.computedStatus === "PENDING_APPROVAL" && (
                            <>
                              <button
                                onClick={() => handleApprove(item.id)}
                                disabled={isProcessing}
                                className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors disabled:opacity-50"
                              >
                                Phê duyệt
                              </button>
                              <button
                                onClick={() => handleReject(item.id)}
                                disabled={isProcessing}
                                className="rounded-md bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors disabled:opacity-50"
                              >
                                Từ chối
                              </button>
                            </>
                          )}
                          {item.computedStatus === "ACTIVE" && (
                            <button
                              onClick={() => handleRevoke(item.id)}
                              disabled={isProcessing}
                              className="rounded-md border border-[#D0D5DD] bg-white px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors disabled:opacity-50"
                            >
                              Thu hồi
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── Create Delegation Modal ────────────────────────────────────────── */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-2xl border border-[#E6EBF2] bg-white p-6 shadow-xl my-8">
            <div className="flex items-center justify-between border-b border-[#E6EBF2] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#102D5C]">Tạo ủy quyền tạm thời mới</h3>
                <p className="text-xs text-[#667085]">
                  Ủy quyền thẩm quyền truy cập có thời hạn theo nguyên tắc giới hạn quyền hạn.
                </p>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="rounded-lg p-1 text-[#667085] hover:bg-[#F2F6FB] transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {feedback && (
              <div
                className={cn(
                  "mt-4 flex items-center gap-2 rounded-lg p-3 text-xs",
                  feedback.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-rose-50 text-rose-800 border border-rose-200"
                )}
              >
                {feedback.type === "success" ? <Check size={16} /> : <AlertCircle size={16} />}
                <span>{feedback.text}</span>
              </div>
            )}

            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#344054] mb-1">
                    Người ủy quyền (Delegator) <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={formData.fromUserId}
                    onChange={(e) => setFormData({ ...formData, fromUserId: e.target.value })}
                    className="w-full rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-sm text-[#102D5C] focus:border-[#1756A9] focus:outline-hidden"
                  >
                    <option value="">-- Chọn người ủy quyền --</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#344054] mb-1">
                    Người nhận ủy quyền (Delegatee) <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={formData.toUserId}
                    onChange={(e) => setFormData({ ...formData, toUserId: e.target.value })}
                    className="w-full rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-sm text-[#102D5C] focus:border-[#1756A9] focus:outline-hidden"
                  >
                    <option value="">-- Chọn người nhận ủy quyền --</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#344054] mb-1">
                    Đơn vị tổ chức ủy quyền
                  </label>
                  <select
                    required
                    value={formData.orgUnitId}
                    onChange={(e) => setFormData({ ...formData, orgUnitId: e.target.value })}
                    className="w-full rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-sm text-[#102D5C] focus:border-[#1756A9] focus:outline-hidden"
                  >
                    <option value="">-- Chọn đơn vị tổ chức --</option>
                    {orgUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        [{u.code}] {u.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#344054] mb-1">
                    Chức danh / Vị trí ủy quyền
                  </label>
                  <select
                    value={formData.positionCode}
                    onChange={(e) => setFormData({ ...formData, positionCode: e.target.value })}
                    className="w-full rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-sm text-[#102D5C] focus:border-[#1756A9] focus:outline-hidden"
                  >
                    <option value="">-- Không ủy quyền chức danh --</option>
                    {positions.map((p) => (
                      <option key={p.id} value={p.code}>
                        [{p.code}] {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#344054] mb-1">
                    Cấp độ bảo mật tối đa (Clearance) <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.maximumClearance}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        maximumClearance: e.target.value as ClearanceLevel
                      })
                    }
                    className="w-full rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-sm text-[#102D5C] focus:border-[#1756A9] focus:outline-hidden"
                  >
                    <option value="PUBLIC">PUBLIC</option>
                    <option value="INTERNAL">INTERNAL</option>
                    <option value="CONFIDENTIAL">CONFIDENTIAL</option>
                    <option value="RESTRICTED">RESTRICTED (Yêu cầu phê duyệt)</option>
                  </select>
                  {formData.maximumClearance === "RESTRICTED" && (
                    <p className="mt-1 text-[11px] text-amber-600 flex items-center gap-1">
                      <AlertCircle size={12} />
                      Yêu cầu người phê duyệt xác nhận trước khi có hiệu lực.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#344054] mb-1">
                    Phạm vi truy cập (Access Scope)
                  </label>
                  <select
                    value={formData.accessScope}
                    onChange={(e) =>
                      setFormData({ ...formData, accessScope: e.target.value as AccessScope })
                    }
                    className="w-full rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-sm text-[#102D5C] focus:border-[#1756A9] focus:outline-hidden"
                  >
                    <option value="SELF">SELF (Chính đơn vị)</option>
                    <option value="ORG_UNIT">ORG_UNIT (Đơn vị)</option>
                    <option value="SELF_AND_DESCENDANTS">
                      SELF_AND_DESCENDANTS (Đơn vị & Trực thuộc)
                    </option>
                    <option value="EXPLICIT">EXPLICIT (Chỉ tài liệu chỉ định)</option>
                    <option value="BANK_WIDE">BANK_WIDE (Toàn ngân hàng)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#344054] mb-1">
                  Vai trò nghiệp vụ ủy quyền (Functional Roles)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-lg border border-[#D0D5DD] bg-[#F8FAFC] max-h-36 overflow-y-auto">
                  {functionalRoles.map((role) => {
                    const isSelected = formData.functionalRoleCodes.includes(role.code);
                    return (
                      <label
                        key={role.id}
                        className="flex items-center gap-2 text-xs text-[#344054] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormData({
                                ...formData,
                                functionalRoleCodes: [...formData.functionalRoleCodes, role.code]
                              });
                            } else {
                              setFormData({
                                ...formData,
                                functionalRoleCodes: formData.functionalRoleCodes.filter(
                                  (c) => c !== role.code
                                )
                              });
                            }
                          }}
                          className="rounded border-[#D0D5DD] text-[#1756A9] focus:ring-[#1756A9]"
                        />
                        <span className="truncate" title={role.name}>
                          {role.code}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#344054] mb-1">
                    Bắt đầu hiệu lực <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.validFrom}
                    onChange={(e) => setFormData({ ...formData, validFrom: e.target.value })}
                    className="w-full rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-sm text-[#102D5C] focus:border-[#1756A9] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#344054] mb-1">
                    Hết hạn hiệu lực (Bắt buộc) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.validUntil}
                    onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                    className="w-full rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-sm text-[#102D5C] focus:border-[#1756A9] focus:outline-hidden"
                  />
                </div>
              </div>

              {formData.maximumClearance === "RESTRICTED" && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Ủy quyền mức RESTRICTED sẽ được tạo ở trạng thái chờ duyệt. Một quản trị viên khác
                  người nhận phải thực hiện thao tác phê duyệt trước khi quyền có hiệu lực.
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#344054] mb-1">
                  Lý do ủy quyền nghiệp vụ <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={2}
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="Ví dụ: Thay mặt Trưởng phòng thẩm định tín dụng KHDN trong thời gian công tác từ ngày... đến ngày..."
                  className="w-full rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-sm text-[#102D5C] placeholder:text-[#98A2B3] focus:border-[#1756A9] focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E6EBF2]">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="rounded-lg border border-[#D0D5DD] px-4 py-2 text-sm font-semibold text-[#344054] hover:bg-[#F2F6FB] transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="rounded-lg bg-[#1756A9] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#102D5C] transition-colors disabled:opacity-50"
                >
                  {isProcessing ? "Đang xử lý..." : "Lưu ủy quyền"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
