"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import type {
  UserAdminItem,
  UpdateUserAssignmentInput
} from "@/modules/admin/application/admin-service";
import type { ClearanceLevel, AccessScope } from "@/modules/authorization/domain/types";
import { cn } from "@/lib/utils";

interface UsersAdminViewProps {
  initialUsers: UserAdminItem[];
  allOrgUnits: Array<{ id: string; code: string; name: string; provenance: string }>;
  allPositions: Array<{ id: string; code: string; name: string }>;
  allFunctionalRoles: Array<{ id: string; code: string; name: string }>;
  allRestrictedGroups: Array<{ id: string; code: string; name: string }>;
}

const CLEARANCE_LEVELS: ClearanceLevel[] = ["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED"];

const ACCESS_SCOPES: AccessScope[] = [
  "SELF",
  "ORG_UNIT",
  "SELF_AND_DESCENDANTS",
  "EXPLICIT",
  "BANK_WIDE"
];

export function UsersAdminView({
  initialUsers,
  allOrgUnits,
  allPositions,
  allFunctionalRoles,
  allRestrictedGroups
}: UsersAdminViewProps) {
  const [users, setUsers] = useState<UserAdminItem[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [selectedOrgFilter, setSelectedOrgFilter] = useState("");
  const [editingUser, setEditingUser] = useState<UserAdminItem | null>(null);

  // Form state
  const [selectedOrgUnitId, setSelectedOrgUnitId] = useState("");
  const [selectedPositionId, setSelectedPositionId] = useState<string>("");
  const [selectedClearance, setSelectedClearance] = useState<ClearanceLevel>("INTERNAL");
  const [selectedScope, setSelectedScope] = useState<AccessScope>("ORG_UNIT");
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const editOpenerRef = useRef<HTMLElement | null>(null);
  const editDrawerRef = useRef<HTMLDivElement>(null);
  const editCloseBtnRef = useRef<HTMLButtonElement>(null);

  const openEditModal = (u: UserAdminItem, triggerEl?: HTMLElement) => {
    editOpenerRef.current = triggerEl ?? (typeof document !== "undefined" && document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setEditingUser(u);
    setSelectedOrgUnitId(u.assignment?.orgUnitId ?? allOrgUnits[0]?.id ?? "");
    setSelectedPositionId(u.assignment?.positionId ?? "");
    setSelectedClearance(u.assignment?.clearance ?? "INTERNAL");
    setSelectedScope(u.assignment?.accessScope ?? "ORG_UNIT");
    setSelectedRoleIds(u.functionalRoles.map((r) => r.id));
    setSelectedGroupIds(u.restrictedGroups.map((g) => g.id));
    setFeedback(null);
  };

  const closeEditModal = useCallback(() => {
    setEditingUser(null);
    setFeedback(null);
    if (editOpenerRef.current && typeof editOpenerRef.current.focus === "function") {
      try {
        editOpenerRef.current.focus();
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (!editingUser) return;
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
  }, [editingUser, closeEditModal]);

  const toggleRoleId = (id: string) => {
    setSelectedRoleIds((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]
    );
  };

  const toggleGroupId = (id: string) => {
    setSelectedGroupIds((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    setIsSaving(true);
    setFeedback(null);

    const payload: UpdateUserAssignmentInput = {
      userId: editingUser.id,
      orgUnitId: selectedOrgUnitId,
      positionId: selectedPositionId || null,
      clearance: selectedClearance,
      accessScope: selectedScope,
      functionalRoleIds: selectedRoleIds,
      restrictedGroupIds: selectedGroupIds
    };

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể cập nhật phân quyền người dùng.");
      }

      setFeedback({
        type: "success",
        text: "Đã cập nhật phân quyền và ghi nhận nhật ký kiểm toán."
      });

      // Refresh users list
      const fetchRes = await fetch("/api/admin/users");
      const listData = await fetchRes.json();
      if (listData.users) {
        setUsers(listData.users);
      }

      setTimeout(() => {
        closeEditModal();
      }, 900);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Đã xảy ra lỗi khi lưu."
      });
    } finally {
      setIsSaving(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = search.toLowerCase();
    const matchesOrg = !selectedOrgFilter || u.assignment?.orgUnitId === selectedOrgFilter;
    const matchesQuery =
      u.email.toLowerCase().includes(q) ||
      u.firstName.toLowerCase().includes(q) ||
      u.lastName.toLowerCase().includes(q) ||
      (u.assignment?.orgUnitName.toLowerCase().includes(q) ?? false) ||
      (u.assignment?.positionName?.toLowerCase().includes(q) ?? false);
    return matchesOrg && matchesQuery;
  });

  return (
    <div className="admin-view space-y-4">
      {/* Subhead */}
      <div className="admin-subhead">
        <div>
          <h2>Người dùng &amp; phân quyền</h2>
          <p>Đơn vị, vai trò và phạm vi truy cập của từng người.</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="admin-toolbar">
        <label htmlFor="admin-user-query" className="admin-field admin-search">
          <span>Tìm người dùng</span>
          <input
            id="admin-user-query"
            type="search"
            placeholder="Tên, email hoặc chức danh"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label htmlFor="admin-user-org" className="admin-field admin-filter">
          <span>Đơn vị</span>
          <select
            id="admin-user-org"
            value={selectedOrgFilter}
            onChange={(e) => setSelectedOrgFilter(e.target.value)}
          >
            <option value="">Tất cả đơn vị</option>
            {allOrgUnits.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </select>
        </label>
        <span className="admin-count" id="admin-user-count">
          {filteredUsers.length} / {users.length} người dùng
        </span>
      </div>

      {/* Table */}
      <div className="admin-table-wrap" role="region" aria-label="Bảng người dùng" tabIndex={0}>
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">Người dùng</th>
              <th scope="col">Đơn vị / chức danh</th>
              <th scope="col">Vai trò</th>
              <th scope="col">Độ mật / phạm vi</th>
              <th scope="col">Thao tác</th>
            </tr>
          </thead>
          <tbody id="admin-user-rows">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <div className="admin-empty">
                    <strong>Không tìm thấy người dùng</strong>
                    Thử tên khác hoặc chọn tất cả đơn vị.
                  </div>
                </td>
              </tr>
            ) : (
              filteredUsers.map((person) => {
                const initials = `${person.firstName?.[0] || ""}${person.lastName?.[0] || ""}`.toUpperCase() || "U";
                const clearanceLabel =
                  person.assignment?.clearance === "RESTRICTED"
                    ? "Tuyệt mật"
                    : person.assignment?.clearance === "CONFIDENTIAL"
                      ? "Mật"
                      : person.assignment?.clearance === "INTERNAL"
                        ? "Nội bộ"
                        : "Công khai";
                const isWarn =
                  person.assignment?.clearance === "RESTRICTED" ||
                  person.assignment?.clearance === "CONFIDENTIAL";
                const scopeLabel =
                  person.assignment?.accessScope === "BANK_WIDE"
                    ? "Toàn hệ thống"
                    : person.assignment?.accessScope === "SELF_AND_DESCENDANTS"
                      ? "Đơn vị & cấp dưới"
                      : person.assignment?.accessScope === "SELF"
                        ? "Bản thân"
                        : "Trong đơn vị";

                return (
                  <tr key={person.id}>
                    <td>
                      <div className="admin-person">
                        <div className="admin-avatar">{initials}</div>
                        <div>
                          <strong>{person.firstName} {person.lastName}</strong>
                          <small>{person.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong>{person.assignment?.orgUnitName || "Chưa gán đơn vị"}</strong>
                      <small>{person.assignment?.positionName || "Chuyên viên"}</small>
                    </td>
                    <td>
                      <div className="admin-tags">
                        {person.functionalRoles.length > 0 ? (
                          person.functionalRoles.map((role) => (
                            <span key={role.id} className="admin-badge">
                              {role.name}
                            </span>
                          ))
                        ) : (
                          <small className="text-[var(--muted)]">Chưa gán vai trò</small>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className={cn("admin-badge", isWarn && "warn")}>{clearanceLabel}</span>
                      <small>{scopeLabel}</small>
                    </td>
                    <td>
                      <button
                        className="admin-link"
                        type="button"
                        data-admin-action="edit-user"
                        data-id={person.id}
                        onClick={(e) => openEditModal(person, e.currentTarget)}
                        aria-label={`Chỉnh quyền cho ${person.firstName} ${person.lastName}`}
                      >
                        Chỉnh quyền
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Drawer Dialog */}
      {editingUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-edit-user-title"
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
                <h3 id="admin-edit-user-title" className="text-base font-bold text-[var(--ink)]">Chỉnh quyền người dùng</h3>
                <p className="text-xs text-[var(--muted)]">
                  {editingUser.firstName} {editingUser.lastName} · {editingUser.email}
                </p>
              </div>
              <button
                ref={editCloseBtnRef}
                type="button"
                onClick={closeEditModal}
                className="admin-button"
                aria-label="Đóng hộp thoại chỉnh quyền"
              >
                Đóng
              </button>
            </div>

            <form onSubmit={handleSave} className="admin-form">
              <div className="admin-change-summary">
                {editingUser.email}
                <br />
                Quyền đọc tài liệu còn phụ thuộc vào chính sách và nhóm giới hạn.
              </div>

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

              <label htmlFor="admin-edit-user-org" className="admin-field">
                <span>Đơn vị</span>
                <select
                  id="admin-edit-user-org"
                  value={selectedOrgUnitId}
                  onChange={(e) => setSelectedOrgUnitId(e.target.value)}
                  required
                >
                  {allOrgUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </label>

              <label htmlFor="admin-edit-user-position" className="admin-field">
                <span>Chức danh</span>
                <select
                  id="admin-edit-user-position"
                  value={selectedPositionId}
                  onChange={(e) => setSelectedPositionId(e.target.value)}
                >
                  <option value="">-- Chọn chức danh --</option>
                  {allPositions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="admin-form-grid">
                <label htmlFor="admin-edit-user-clearance" className="admin-field">
                  <span>Mức độ mật</span>
                  <select
                    id="admin-edit-user-clearance"
                    value={selectedClearance}
                    onChange={(e) => setSelectedClearance(e.target.value as ClearanceLevel)}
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

                <label htmlFor="admin-edit-user-scope" className="admin-field">
                  <span>Phạm vi truy cập</span>
                  <select
                    id="admin-edit-user-scope"
                    value={selectedScope}
                    onChange={(e) => setSelectedScope(e.target.value as AccessScope)}
                  >
                    {ACCESS_SCOPES.map((s) => (
                      <option key={s} value={s}>
                        {s === "BANK_WIDE"
                          ? "Toàn hệ thống"
                          : s === "SELF_AND_DESCENDANTS"
                            ? "Đơn vị & cấp dưới"
                            : s === "SELF"
                              ? "Bản thân"
                              : "Trong đơn vị"}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <fieldset>
                <legend className="text-xs font-semibold text-[var(--ink)] mb-2">Vai trò chức năng</legend>
                <div className="admin-check-list max-h-40 overflow-y-auto">
                  {allFunctionalRoles.map((role) => (
                    <label key={role.id} className="admin-check">
                      <input
                        type="checkbox"
                        checked={selectedRoleIds.includes(role.id)}
                        onChange={() => toggleRoleId(role.id)}
                      />
                      <span>{role.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-xs font-semibold text-[var(--ink)] mb-2">Nhóm giới hạn</legend>
                <div className="admin-check-list">
                  {allRestrictedGroups.map((group) => (
                    <label key={group.id} className="admin-check">
                      <input
                        type="checkbox"
                        checked={selectedGroupIds.includes(group.id)}
                        onChange={() => toggleGroupId(group.id)}
                      />
                      <span>{group.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <p className="admin-note">
                Vai trò quản trị kỹ thuật không tự cấp quyền đọc tài liệu nghiệp vụ.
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
                  {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
