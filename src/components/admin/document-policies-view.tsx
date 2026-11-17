"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import type {
  DocumentPolicyListItem,
  UpdateDocumentPolicyInput
} from "@/modules/admin/application/admin-service";
import type { ClearanceLevel } from "@/modules/authorization/domain/types";
import { cn } from "@/lib/utils";

interface DocumentPoliciesViewProps {
  initialPolicies: DocumentPolicyListItem[];
  allOrgUnits: Array<{ id: string; code: string; name: string }>;
  allPositions: Array<{ id: string; code: string; name: string }>;
  allFunctionalRoles: Array<{ id: string; code: string; name: string }>;
  allRestrictedGroups: Array<{ id: string; code: string; name: string }>;
  allUsers: Array<{ id: string; email: string; name: string }>;
}

const CLEARANCE_LEVELS: ClearanceLevel[] = ["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED"];

export function DocumentPoliciesView({
  initialPolicies,
  allOrgUnits,
  allPositions,
  allFunctionalRoles,
  allRestrictedGroups,
  allUsers
}: DocumentPoliciesViewProps) {
  const [policies, setPolicies] = useState<DocumentPolicyListItem[]>(initialPolicies);
  const [search, setSearch] = useState("");
  const [clearanceFilter, setClearanceFilter] = useState<string>("");
  const [editingItem, setEditingItem] = useState<DocumentPolicyListItem | null>(null);

  // Form states
  const [ownerOrgUnitId, setOwnerOrgUnitId] = useState("");
  const [minimumClearance, setMinimumClearance] = useState<ClearanceLevel>("INTERNAL");
  const [includeDescendants, setIncludeDescendants] = useState(true);
  const [allowedOrgUnitIds, setAllowedOrgUnitIds] = useState<string[]>([]);
  const [allowedPositionIds, setAllowedPositionIds] = useState<string[]>([]);
  const [allowedFunctionalRoleIds, setAllowedFunctionalRoleIds] = useState<string[]>([]);
  const [requiredRestrictedGroupIds, setRequiredRestrictedGroupIds] = useState<string[]>([]);
  const [explicitGrantIds, setExplicitGrantIds] = useState<string[]>([]);
  const [explicitDenyIds, setExplicitDenyIds] = useState<string[]>([]);

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const editOpenerRef = useRef<HTMLElement | null>(null);
  const editDrawerRef = useRef<HTMLDivElement>(null);
  const editCloseBtnRef = useRef<HTMLButtonElement>(null);

  const openEditModal = (item: DocumentPolicyListItem, triggerEl?: HTMLElement) => {
    editOpenerRef.current = triggerEl ?? (typeof document !== "undefined" && document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setEditingItem(item);
    setOwnerOrgUnitId(item.policy?.ownerOrgUnitId ?? allOrgUnits[0]?.id ?? "");
    setMinimumClearance(
      item.policy?.minimumClearance ?? (item.classification as ClearanceLevel) ?? "INTERNAL"
    );
    setIncludeDescendants(item.policy?.includeDescendants ?? true);
    setAllowedOrgUnitIds(item.policy?.allowedOrgUnits.map((u) => u.id) ?? []);
    setAllowedPositionIds(item.policy?.allowedPositions.map((p) => p.id) ?? []);
    setAllowedFunctionalRoleIds(item.policy?.allowedFunctionalRoles.map((r) => r.id) ?? []);
    setRequiredRestrictedGroupIds(item.policy?.requiredRestrictedGroups.map((g) => g.id) ?? []);
    setExplicitGrantIds(item.policy?.explicitUserGrants.map((u) => u.id) ?? []);
    setExplicitDenyIds(item.policy?.explicitUserDenies.map((u) => u.id) ?? []);
    setFeedback(null);
  };

  const closeEditModal = useCallback(() => {
    setEditingItem(null);
    setFeedback(null);
    if (editOpenerRef.current && typeof editOpenerRef.current.focus === "function") {
      try {
        editOpenerRef.current.focus();
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (!editingItem) return;
    if (editCloseBtnRef.current) {
      editCloseBtnRef.current.focus();
    } else if (editDrawerRef.current) {
      editDrawerRef.current.focus();
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeEditModal();
      } else if (e.key === "Tab") {
        if (!editDrawerRef.current) return;
        const focusable = editDrawerRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !editDrawerRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !editDrawerRef.current.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingItem, closeEditModal]);

  const toggleArrayItem = (list: string[], setList: (v: string[]) => void, id: string) => {
    setList(list.includes(id) ? list.filter((i) => i !== id) : [...list, id]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    setIsSaving(true);
    setFeedback(null);

    const payload: UpdateDocumentPolicyInput = {
      documentId: editingItem.documentId,
      ownerOrgUnitId,
      minimumClearance,
      includeDescendants,
      allowedOrgUnitIds,
      allowedPositionIds,
      allowedFunctionalRoleIds,
      requiredRestrictedGroupIds,
      explicitUserGrantIds: explicitGrantIds,
      explicitUserDenyIds: explicitDenyIds
    };

    try {
      const res = await fetch("/api/admin/policies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể cập nhật chính sách tài liệu.");
      }

      setFeedback({
        type: "success",
        text: "Đã cập nhật chính sách bảo mật tài liệu và ghi nhận nhật ký kiểm toán."
      });

      // Refresh list
      const fetchRes = await fetch("/api/admin/policies");
      const listData = await fetchRes.json();
      if (listData.policies) {
        setPolicies(listData.policies);
      }

      setTimeout(() => {
        closeEditModal();
      }, 900);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Đã xảy ra lỗi khi lưu chính sách."
      });
    } finally {
      setIsSaving(false);
    }
  };

  const filteredPolicies = policies.filter((p) => {
    const q = search.toLowerCase();
    const matchesClearance =
      !clearanceFilter ||
      (p.policy?.minimumClearance ?? p.classification) === clearanceFilter;
    const matchesQuery =
      p.title.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q) ||
      (p.policy?.ownerOrgUnitName?.toLowerCase().includes(q) ?? false) ||
      p.classification.toLowerCase().includes(q);
    return matchesClearance && matchesQuery;
  });

  return (
    <div className="admin-view space-y-4">
      {/* Subhead */}
      <div className="admin-subhead">
        <div>
          <h2>Chính sách tài liệu</h2>
          <p>Kiểm soát độ mật, phạm vi đơn vị và nhóm được tiếp cận.</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="admin-toolbar">
        <label htmlFor="admin-policy-query" className="admin-field admin-search">
          <span>Tìm tài liệu</span>
          <input
            id="admin-policy-query"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tên tài liệu hoặc đơn vị chủ quản"
          />
        </label>
        <label htmlFor="admin-policy-level" className="admin-field admin-filter">
          <span>Mức độ mật</span>
          <select
            id="admin-policy-level"
            value={clearanceFilter}
            onChange={(e) => setClearanceFilter(e.target.value)}
          >
            <option value="">Tất cả mức độ</option>
            {CLEARANCE_LEVELS.map((c) => (
              <option key={c} value={c}>
                {c === "RESTRICTED"
                  ? "Tuyệt mật"
                  : c === "CONFIDENTIAL"
                    ? "Mật"
                    : c === "INTERNAL"
                      ? "Nội bộ"
                      : "Công khai"}
              </option>
            ))}
          </select>
        </label>
        <span id="admin-policy-count" className="admin-count">
          {filteredPolicies.length} / {policies.length} tài liệu
        </span>
      </div>

      {/* Table */}
      <div
        className="admin-table-wrap"
        role="region"
        aria-label="Bảng chính sách tài liệu"
        tabIndex={0}
      >
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">Tài liệu</th>
              <th scope="col">Đơn vị chủ quản</th>
              <th scope="col">Độ mật</th>
              <th scope="col">Nhóm giới hạn</th>
              <th scope="col">Thao tác</th>
            </tr>
          </thead>
          <tbody id="admin-policy-rows">
            {filteredPolicies.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <div className="admin-empty">
                    Không tìm thấy tài liệu. Thử từ khóa hoặc mức độ mật khác.
                  </div>
                </td>
              </tr>
            ) : (
              filteredPolicies.map((item) => {
                const clearance = item.policy?.minimumClearance ?? item.classification;
                const clearanceLabel =
                  clearance === "RESTRICTED"
                    ? "Tuyệt mật"
                    : clearance === "CONFIDENTIAL"
                      ? "Mật"
                      : clearance === "INTERNAL"
                        ? "Nội bộ"
                        : "Công khai";
                const isWarn = clearance === "RESTRICTED" || clearance === "CONFIDENTIAL";
                const groups = item.policy?.requiredRestrictedGroups || [];

                return (
                  <tr key={item.documentId}>
                    <td>
                      <strong>{item.title}</strong>
                      <small>{item.slug}</small>
                    </td>
                    <td>{item.policy?.ownerOrgUnitName || "Chưa xác định"}</td>
                    <td>
                      <span className={cn("admin-badge", isWarn && "warn")}>
                        {clearanceLabel}
                      </span>
                    </td>
                    <td>
                      {groups.length > 0 ? (
                        <div className="admin-tags">
                          {groups.map((g) => (
                            <span key={g.id} className="admin-badge">
                              {g.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <small className="text-[var(--muted)]">Không giới hạn theo nhóm</small>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-link"
                        data-admin-action="edit-policy"
                        data-id={item.documentId}
                        onClick={(e) => openEditModal(item, e.currentTarget)}
                        aria-label={`Chỉnh chính sách ${item.title}`}
                      >
                        Chỉnh chính sách
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Drawer */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-policy-edit-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={closeEditModal}
        >
          <div
            ref={editDrawerRef}
            tabIndex={-1}
            className="surface-card admin-drawer max-h-[90vh] w-full max-w-xl overflow-y-auto p-6 shadow-xl rounded-xl outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="workspace-drawer-header flex items-center justify-between border-b border-[var(--line)] pb-4 mb-4">
              <div>
                <h3 id="admin-policy-edit-title" className="text-base font-bold text-[var(--ink)]">Chính sách truy cập</h3>
                <p className="text-xs text-[var(--muted)]">{editingItem.title}</p>
              </div>
              <button
                ref={editCloseBtnRef}
                type="button"
                onClick={closeEditModal}
                className="admin-button"
                aria-label="Đóng chỉnh sửa chính sách"
              >
                Đóng
              </button>
            </div>

            <form onSubmit={handleSave} className="admin-form">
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

              <label htmlFor="admin-policy-edit-org" className="admin-field">
                <span>Đơn vị chủ quản</span>
                <select
                  id="admin-policy-edit-org"
                  value={ownerOrgUnitId}
                  onChange={(e) => setOwnerOrgUnitId(e.target.value)}
                  required
                >
                  {allOrgUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="admin-form-grid">
                <label htmlFor="admin-policy-edit-clearance" className="admin-field">
                  <span>Độ mật tối thiểu</span>
                  <select
                    id="admin-policy-edit-clearance"
                    value={minimumClearance}
                    onChange={(e) => setMinimumClearance(e.target.value as ClearanceLevel)}
                  >
                    {CLEARANCE_LEVELS.map((c) => (
                      <option key={c} value={c}>
                        {c === "RESTRICTED"
                          ? "Tuyệt mật"
                          : c === "CONFIDENTIAL"
                            ? "Mật"
                            : c === "INTERNAL"
                              ? "Nội bộ"
                              : "Công khai"}
                      </option>
                    ))}
                  </select>
                </label>
                <label htmlFor="admin-policy-edit-descendants" className="admin-field">
                  <span>Phạm vi cấp dưới</span>
                  <select
                    id="admin-policy-edit-descendants"
                    value={includeDescendants ? "true" : "false"}
                    onChange={(e) => setIncludeDescendants(e.target.value === "true")}
                  >
                    <option value="true">Bao gồm đơn vị cấp dưới</option>
                    <option value="false">Chỉ đơn vị trực tiếp</option>
                  </select>
                </label>
              </div>

              <fieldset>
                <legend className="text-xs font-semibold text-[var(--ink)] mb-2">
                  Chức danh được phép
                </legend>
                <div className="admin-check-list max-h-36 overflow-y-auto">
                  {allPositions.map((pos) => (
                    <label key={pos.id} className="admin-check">
                      <input
                        type="checkbox"
                        checked={allowedPositionIds.includes(pos.id)}
                        onChange={() =>
                          toggleArrayItem(allowedPositionIds, setAllowedPositionIds, pos.id)
                        }
                      />
                      <span>
                        {pos.name} ({pos.code})
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-xs font-semibold text-[var(--ink)] mb-2">
                  Vai trò được phép
                </legend>
                <div className="admin-check-list max-h-40 overflow-y-auto">
                  {allFunctionalRoles.map((role) => (
                    <label key={role.id} className="admin-check">
                      <input
                        type="checkbox"
                        checked={allowedFunctionalRoleIds.includes(role.id)}
                        onChange={() =>
                          toggleArrayItem(
                            allowedFunctionalRoleIds,
                            setAllowedFunctionalRoleIds,
                            role.id
                          )
                        }
                      />
                      <span>{role.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-xs font-semibold text-[var(--ink)] mb-2">
                  Nhóm giới hạn bắt buộc
                </legend>
                <div className="admin-check-list">
                  {allRestrictedGroups.map((group) => (
                    <label key={group.id} className="admin-check">
                      <input
                        type="checkbox"
                        checked={requiredRestrictedGroupIds.includes(group.id)}
                        onChange={() =>
                          toggleArrayItem(
                            requiredRestrictedGroupIds,
                            setRequiredRestrictedGroupIds,
                            group.id
                          )
                        }
                      />
                      <span>{group.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <fieldset className="border border-emerald-200 rounded-lg p-3 bg-emerald-50/30">
                  <legend className="text-xs font-semibold text-emerald-800 px-1">
                    Cấp quyền đích danh (Explicit Grants)
                  </legend>
                  <p className="text-[11px] text-emerald-700 mb-2">
                    Cấp quyền trực tiếp cho người dùng cụ thể.
                  </p>
                  <div className="max-h-36 overflow-y-auto space-y-1">
                    {allUsers.map((u) => {
                      const checked = explicitGrantIds.includes(u.id);
                      return (
                        <label
                          key={u.id}
                          className={cn(
                            "flex items-center gap-2 text-xs p-1 rounded cursor-pointer transition-colors",
                            checked
                              ? "bg-emerald-100/70 font-semibold text-emerald-900"
                              : "hover:bg-white text-[var(--ink)]"
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              toggleArrayItem(explicitGrantIds, setExplicitGrantIds, u.id)
                            }
                            className="rounded text-emerald-600"
                          />
                          <span className="truncate">
                            {u.name} ({u.email})
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset className="border border-red-200 rounded-lg p-3 bg-red-50/30">
                  <legend className="text-xs font-semibold text-red-800 px-1">
                    Từ chối đích danh (Explicit Deny - Tuyệt đối)
                  </legend>
                  <p className="text-[11px] text-red-700 mb-2 font-medium">
                    Deny luôn thắng mọi quy tắc cho phép.
                  </p>
                  <div className="max-h-36 overflow-y-auto space-y-1">
                    {allUsers.map((u) => {
                      const checked = explicitDenyIds.includes(u.id);
                      return (
                        <label
                          key={u.id}
                          className={cn(
                            "flex items-center gap-2 text-xs p-1 rounded cursor-pointer transition-colors",
                            checked
                              ? "bg-red-100/80 font-semibold text-red-950"
                              : "hover:bg-white text-[var(--ink)]"
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              toggleArrayItem(explicitDenyIds, setExplicitDenyIds, u.id)
                            }
                            className="rounded text-red-600"
                          />
                          <span className="truncate">
                            {u.name} ({u.email})
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              <p className="admin-note">
                Nếu chọn nhiều nhóm giới hạn, người dùng phải thuộc tất cả các nhóm đã chọn. Quyền
                quản trị kỹ thuật không thay thế điều kiện này. Quy tắc từ chối đích danh (Explicit
                Deny) luôn có quyền ưu tiên cao nhất và thắng mọi quy tắc cho phép.
              </p>

              <div className="admin-actions">
                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={isSaving}
                  className="admin-button"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="admin-button primary"
                >
                  {isSaving ? "Đang lưu..." : "Lưu chính sách"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
