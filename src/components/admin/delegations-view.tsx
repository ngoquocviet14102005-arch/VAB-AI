"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import type { DelegationListItem } from "@/modules/authorization/application/delegation-service";
import type {
  AccessScope,
  ClearanceLevel,
  DelegationScope,
  OrgUnitType
} from "@/modules/authorization/domain/types";
import { cn } from "@/lib/utils";
import { fromVnDateTimeLocal, toVnDateTimeLocal, VN_TIME_ZONE } from "@/lib/date-utils";

/** Default values for the datetime-local inputs, always in Vietnam time (see toVnDateTimeLocal). */
export function formatDateTimeLocal(date: Date): string {
  return toVnDateTimeLocal(date);
}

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
  const [activeSegment, setActiveSegment] = useState<string>("all");
  const [selectedDelegation, setSelectedDelegation] = useState<DelegationListItem | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const detailOpenerRef = useRef<HTMLElement | null>(null);
  const detailDrawerRef = useRef<HTMLDivElement>(null);
  const detailCloseBtnRef = useRef<HTMLButtonElement>(null);

  const createOpenerRef = useRef<HTMLElement | null>(null);
  const createModalRef = useRef<HTMLDivElement>(null);
  const createCloseBtnRef = useRef<HTMLButtonElement>(null);

  const openDetail = (item: DelegationListItem, triggerEl?: HTMLElement) => {
    detailOpenerRef.current = triggerEl ?? (typeof document !== "undefined" && document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setSelectedDelegation(item);
  };

  const closeDetail = useCallback(() => {
    setSelectedDelegation(null);
    if (detailOpenerRef.current && typeof detailOpenerRef.current.focus === "function") {
      try {
        detailOpenerRef.current.focus();
      } catch {}
    }
  }, []);

  const openCreate = (triggerEl?: HTMLElement) => {
    createOpenerRef.current = triggerEl ?? (typeof document !== "undefined" && document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setIsCreateOpen(true);
    setFeedback(null);
  };

  const closeCreate = useCallback(() => {
    setIsCreateOpen(false);
    setFeedback(null);
    if (createOpenerRef.current && typeof createOpenerRef.current.focus === "function") {
      try {
        createOpenerRef.current.focus();
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (!selectedDelegation) return;
    if (detailCloseBtnRef.current) {
      detailCloseBtnRef.current.focus();
    } else if (detailDrawerRef.current) {
      detailDrawerRef.current.focus();
    }
    const onKeyDown = (e: KeyboardEvent) => {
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
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedDelegation, closeDetail]);

  useEffect(() => {
    if (!isCreateOpen) return;
    if (createCloseBtnRef.current) {
      createCloseBtnRef.current.focus();
    } else if (createModalRef.current) {
      createModalRef.current.focus();
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeCreate();
      } else if (e.key === "Tab") {
        if (!createModalRef.current) return;
        const focusable = createModalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !createModalRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !createModalRef.current.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isCreateOpen, closeCreate]);

  // Form State
  const [formData, setFormData] = useState(() => {
    const start = new Date();
    const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
    return {
      fromUserId: users[0]?.id || "",
      toUserId: users[1]?.id || users[0]?.id || "",
      orgUnitId: orgUnits[0]?.id || "",
      positionCode: "",
      functionalRoleCodes: [] as string[],
      maximumClearance: "INTERNAL" as ClearanceLevel,
      accessScope: "ORG_UNIT" as AccessScope,
      validFrom: formatDateTimeLocal(start),
      validUntil: formatDateTimeLocal(end),
      reason: ""
    };
  });

  const totalCount = delegations.length;
  const activeCount = delegations.filter((d) => d.computedStatus === "ACTIVE").length;
  const pendingCount = delegations.filter((d) => d.computedStatus === "PENDING_APPROVAL").length;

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
        validFrom: fromVnDateTimeLocal(formData.validFrom).toISOString(),
        validUntil: fromVnDateTimeLocal(formData.validUntil).toISOString(),
        reason: formData.reason.trim()
      };

      const res = await fetch("/api/admin/delegations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || "Không thể tạo ủy quyền.");
      }

      setFeedback({
        type: "success",
        text: "Tạo ủy quyền thành công và đã ghi nhận nhật ký kiểm toán."
      });
      setFormData((prev) => ({ ...prev, reason: "" }));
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
      setSelectedDelegation(null);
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
      setSelectedDelegation(null);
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
      setSelectedDelegation(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Lỗi khi thu hồi.");
    } finally {
      setIsProcessing(false);
    }
  };

  const filteredDelegations = delegations.filter((item) => {
    if (activeSegment === "all") return true;
    if (activeSegment === "pending") return item.computedStatus === "PENDING_APPROVAL";
    if (activeSegment === "active") return item.computedStatus === "ACTIVE";
    if (activeSegment === "ended")
      return (
        item.computedStatus === "EXPIRED" ||
        item.computedStatus === "REVOKED"
      );
    return true;
  });

  return (
    <div className="admin-view space-y-4">
      {/* Subhead */}
      <div className="admin-subhead">
        <div>
          <h2>Ủy quyền tạm thời</h2>
          <p>Xem phạm vi, thời hạn và quyết định phê duyệt.</p>
        </div>
        <button
          className="admin-button primary"
          type="button"
          onClick={(e) => openCreate(e.currentTarget)}
        >
          Tạo ủy quyền
        </button>
      </div>

      {/* Segments & Compact Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="admin-segments" role="group" aria-label="Lọc trạng thái ủy quyền">
          {[
            ["all", "Tất cả"],
            ["pending", "Chờ duyệt"],
            ["active", "Đang hiệu lực"],
            ["ended", "Đã kết thúc"]
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              data-admin-status={id}
              aria-pressed={activeSegment === id}
              onClick={() => setActiveSegment(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-xs text-[var(--muted)]">
          {activeCount} đang hiệu lực · {pendingCount} chờ duyệt · {totalCount} tổng số
        </span>
      </div>

      {/* Table */}
      <div className="admin-table-wrap" role="region" aria-label="Bảng ủy quyền" tabIndex={0}>
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">Người ủy quyền / nhận quyền</th>
              <th scope="col">Phạm vi tài liệu</th>
              <th scope="col">Thời hạn</th>
              <th scope="col">Trạng thái</th>
              <th scope="col">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filteredDelegations.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <div className="admin-empty">Không có ủy quyền ở trạng thái này.</div>
                </td>
              </tr>
            ) : (
              filteredDelegations.map((item) => {
                const scope: Partial<DelegationScope> = item.permissionScope || {};
                const unit = orgUnits.find((u) => u.id === scope.orgUnitId);
                const validFromStr = item.validFrom
                  ? new Date(item.validFrom).toLocaleDateString("vi-VN", VN_TIME_ZONE)
                  : "";
                const validUntilStr = item.validUntil
                  ? new Date(item.validUntil).toLocaleDateString("vi-VN", VN_TIME_ZONE)
                  : "";

                let statusBadgeClass = "admin-badge";
                let statusLabel = "Không xác định";
                if (item.computedStatus === "ACTIVE") {
                  statusBadgeClass = "admin-badge good";
                  statusLabel = "Đang hiệu lực";
                } else if (item.computedStatus === "PENDING_APPROVAL") {
                  statusBadgeClass = "admin-badge warn";
                  statusLabel = "Chờ duyệt";
                } else if (item.computedStatus === "EXPIRED") {
                  statusBadgeClass = "admin-badge";
                  statusLabel = "Đã hết hạn";
                } else if (item.computedStatus === "REVOKED") {
                  statusBadgeClass = "admin-badge deny";
                  statusLabel = "Đã thu hồi";
                } else if (item.computedStatus === "REJECTED") {
                  statusBadgeClass = "admin-badge deny";
                  statusLabel = "Đã từ chối";
                }

                return (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.fromUserName}</strong>
                      <small>Nhận: {item.toUserName}</small>
                    </td>
                    <td>
                      <strong>{unit?.name || "Toàn bộ tài liệu được giao"}</strong>
                      <small>
                        {scope.maximumClearance ? `Mức độ: ${scope.maximumClearance}` : "Theo quyền hạn"}
                      </small>
                    </td>
                    <td>
                      {validFromStr}
                      <small>đến {validUntilStr}</small>
                    </td>
                    <td>
                      <span className={statusBadgeClass}>{statusLabel}</span>
                    </td>
                    <td>
                      <button
                        className="admin-button"
                        type="button"
                        onClick={(e) => openDetail(item, e.currentTarget)}
                      >
                        Xem chi tiết
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Detail Drawer */}
      {selectedDelegation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-delegation-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={closeDetail}
        >
          <div
            ref={detailDrawerRef}
            tabIndex={-1}
            className="surface-card admin-drawer max-h-[90vh] w-full max-w-xl overflow-y-auto p-6 shadow-xl rounded-xl outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="workspace-drawer-header flex items-center justify-between border-b border-[var(--line)] pb-4 mb-4">
              <div>
                <h3 id="admin-delegation-detail-title" className="text-base font-bold text-[var(--ink)]">Chi tiết ủy quyền</h3>
                <p className="text-xs text-[var(--muted)]">
                  {selectedDelegation.toUserName} · {selectedDelegation.computedStatus}
                </p>
              </div>
              <button
                ref={detailCloseBtnRef}
                type="button"
                onClick={closeDetail}
                className="admin-button"
                aria-label="Đóng chi tiết ủy quyền"
              >
                Đóng
              </button>
            </div>

            <dl className="admin-facts">
              <div>
                <dt>Người ủy quyền</dt>
                <dd>{selectedDelegation.fromUserName} ({selectedDelegation.fromUserEmail})</dd>
              </div>
              <div>
                <dt>Người nhận</dt>
                <dd>{selectedDelegation.toUserName} ({selectedDelegation.toUserEmail})</dd>
              </div>
              <div>
                <dt>Bắt đầu</dt>
                <dd>
                  {selectedDelegation.validFrom
                    ? new Date(selectedDelegation.validFrom).toLocaleString("vi-VN", VN_TIME_ZONE)
                    : "-"}
                </dd>
              </div>
              <div>
                <dt>Kết thúc</dt>
                <dd>
                  {selectedDelegation.validUntil
                    ? new Date(selectedDelegation.validUntil).toLocaleString("vi-VN", VN_TIME_ZONE)
                    : "-"}
                </dd>
              </div>
            </dl>

            <div className="admin-change-summary mt-4">
              <strong>Lý do ủy quyền</strong>
              <br />
              {selectedDelegation.reason || "Không ghi chú lý do."}
            </div>

            <div className="admin-actions mt-6">
              <button
                className="admin-button"
                type="button"
                onClick={() => setSelectedDelegation(null)}
              >
                Đóng
              </button>
              {selectedDelegation.computedStatus === "PENDING_APPROVAL" && (
                <>
                  <button
                    className="admin-button danger"
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleReject(selectedDelegation.id)}
                  >
                    Từ chối
                  </button>
                  <button
                    className="admin-button primary"
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleApprove(selectedDelegation.id)}
                  >
                    Duyệt yêu cầu
                  </button>
                </>
              )}
              {selectedDelegation.computedStatus === "ACTIVE" && (
                <button
                  className="admin-button danger"
                  type="button"
                  disabled={isProcessing}
                  onClick={() => handleRevoke(selectedDelegation.id)}
                >
                  Thu hồi quyền
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {isCreateOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-delegation-create-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={closeCreate}
        >
          <div
            ref={createModalRef}
            tabIndex={-1}
            className="surface-card admin-drawer max-h-[90vh] w-full max-w-xl overflow-y-auto p-6 shadow-xl rounded-xl outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="workspace-drawer-header flex items-center justify-between border-b border-[var(--line)] pb-4 mb-4">
              <div>
                <h3 id="admin-delegation-create-title" className="text-base font-bold text-[var(--ink)]">Tạo ủy quyền</h3>
                <p className="text-xs text-[var(--muted)]">
                  Xác định người nhận, phạm vi và thời hạn.
                </p>
              </div>
              <button
                ref={createCloseBtnRef}
                type="button"
                onClick={closeCreate}
                className="admin-button"
                aria-label="Đóng tạo ủy quyền"
              >
                Đóng
              </button>
            </div>

            <form onSubmit={handleCreate} className="admin-form">
              {feedback && (
                <div
                  className={cn(
                    "p-3 rounded-lg text-xs",
                    feedback.type === "success"
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-red-50 text-red-800"
                  )}
                >
                  {feedback.text}
                </div>
              )}

              <label htmlFor="delegation-create-from-user" className="admin-field">
                <span>Người ủy quyền</span>
                <select
                  id="delegation-create-from-user"
                  value={formData.fromUserId}
                  onChange={(e) => setFormData((p) => ({ ...p, fromUserId: e.target.value }))}
                  required
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email})
                    </option>
                  ))}
                </select>
              </label>

              <label htmlFor="delegation-create-to-user" className="admin-field">
                <span>Người nhận quyền</span>
                <select
                  id="delegation-create-to-user"
                  value={formData.toUserId}
                  onChange={(e) => setFormData((p) => ({ ...p, toUserId: e.target.value }))}
                  required
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email})
                    </option>
                  ))}
                </select>
              </label>

              <label htmlFor="delegation-create-org-unit" className="admin-field">
                <span>Đơn vị được ủy quyền</span>
                <select
                  id="delegation-create-org-unit"
                  value={formData.orgUnitId}
                  onChange={(e) => setFormData((p) => ({ ...p, orgUnitId: e.target.value }))}
                >
                  <option value="">-- Tất cả đơn vị của người ủy quyền --</option>
                  {orgUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </label>

              <label htmlFor="delegation-create-position" className="admin-field">
                <span>Chức danh ủy quyền</span>
                <select
                  id="delegation-create-position"
                  value={formData.positionCode}
                  onChange={(e) => setFormData((p) => ({ ...p, positionCode: e.target.value }))}
                >
                  <option value="">-- Mặc định / Không giới hạn chức danh --</option>
                  {positions.map((pos) => (
                    <option key={pos.id} value={pos.code}>
                      {pos.name} ({pos.code})
                    </option>
                  ))}
                </select>
              </label>

              <div className="admin-form-grid">
                <label htmlFor="delegation-create-clearance" className="admin-field">
                  <span>Mức độ mật tối đa</span>
                  <select
                    id="delegation-create-clearance"
                    value={formData.maximumClearance}
                    onChange={(e) =>
                      setFormData((p) => ({
                        ...p,
                        maximumClearance: e.target.value as ClearanceLevel
                      }))
                    }
                  >
                    <option value="PUBLIC">Công khai (PUBLIC)</option>
                    <option value="INTERNAL">Nội bộ (INTERNAL)</option>
                    <option value="CONFIDENTIAL">Mật (CONFIDENTIAL)</option>
                    <option value="RESTRICTED">Tuyệt mật (RESTRICTED - Cần phê duyệt)</option>
                  </select>
                </label>
                <label htmlFor="delegation-create-access-scope" className="admin-field">
                  <span>Phạm vi truy cập</span>
                  <select
                    id="delegation-create-access-scope"
                    value={formData.accessScope}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, accessScope: e.target.value as AccessScope }))
                    }
                  >
                    <option value="SELF">Cá nhân (SELF)</option>
                    <option value="ORG_UNIT">Đơn vị công tác (ORG_UNIT)</option>
                    <option value="SELF_AND_DESCENDANTS">Đơn vị và cấp con (SELF_AND_DESCENDANTS)</option>
                    <option value="EXPLICIT">Chỉ định danh (EXPLICIT)</option>
                    <option value="BANK_WIDE">Toàn hàng (BANK_WIDE)</option>
                  </select>
                </label>
              </div>

              <fieldset className="border border-[var(--input-line)] rounded-lg p-3 bg-[var(--surface)]">
                <legend className="text-xs font-semibold text-[var(--ink)] px-1">
                  Vai trò chức năng ủy quyền
                </legend>
                <div className="max-h-36 overflow-y-auto space-y-1.5 mt-1">
                  {functionalRoles.map((role) => {
                    const checked = formData.functionalRoleCodes.includes(role.code);
                    return (
                      <label
                        key={role.id}
                        className={cn(
                          "flex items-center gap-2 text-xs p-1.5 rounded cursor-pointer transition-colors",
                          checked
                            ? "bg-[var(--art-fill)] font-medium text-[var(--blue)]"
                            : "hover:bg-[var(--surface-soft)] text-[var(--ink)]"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            setFormData((p) => ({
                              ...p,
                              functionalRoleCodes: checked
                                ? p.functionalRoleCodes.filter((c) => c !== role.code)
                                : [...p.functionalRoleCodes, role.code]
                            }));
                          }}
                          className="rounded text-[var(--blue)]"
                        />
                        <span>
                          {role.name} ({role.code})
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="admin-form-grid">
                <label htmlFor="delegation-create-valid-from" className="admin-field">
                  <span>Bắt đầu</span>
                  <input
                    id="delegation-create-valid-from"
                    type="datetime-local"
                    value={formData.validFrom}
                    onChange={(e) => setFormData((p) => ({ ...p, validFrom: e.target.value }))}
                    required
                  />
                </label>
                <label htmlFor="delegation-create-valid-until" className="admin-field">
                  <span>Kết thúc</span>
                  <input
                    id="delegation-create-valid-until"
                    type="datetime-local"
                    value={formData.validUntil}
                    onChange={(e) => setFormData((p) => ({ ...p, validUntil: e.target.value }))}
                    required
                  />
                </label>
              </div>

              <label htmlFor="delegation-create-reason" className="admin-field">
                <span>Lý do ủy quyền</span>
                <textarea
                  id="delegation-create-reason"
                  value={formData.reason}
                  onChange={(e) => setFormData((p) => ({ ...p, reason: e.target.value }))}
                  required
                  maxLength={500}
                  placeholder="Công việc cần hỗ trợ và lý do ủy quyền..."
                />
              </label>

              <p className="admin-note">
                Yêu cầu được tạo ở trạng thái chờ duyệt nếu có tài liệu mật. Ủy quyền không bỏ qua
                yêu cầu thành viên của nhóm giới hạn.
              </p>

              <div className="admin-actions">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  disabled={isProcessing}
                  className="admin-button"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="admin-button primary"
                >
                  {isProcessing ? "Đang tạo..." : "Tạo ủy quyền"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
