"use client";

import { useState } from "react";
import type {
  UserAdminItem,
  UpdateUserAssignmentInput
} from "@/modules/admin/application/admin-service";
import type { ClearanceLevel, AccessScope } from "@/modules/authorization/domain/types";
import {
  Search,
  Edit2,
  Building2,
  Briefcase,
  X,
  Check,
  AlertCircle,
  FlaskConical,
  CheckCircle2
} from "lucide-react";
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

  const openEditModal = (u: UserAdminItem) => {
    setEditingUser(u);
    setSelectedOrgUnitId(u.assignment?.orgUnitId ?? allOrgUnits[0]?.id ?? "");
    setSelectedPositionId(u.assignment?.positionId ?? "");
    setSelectedClearance(u.assignment?.clearance ?? "INTERNAL");
    setSelectedScope(u.assignment?.accessScope ?? "ORG_UNIT");
    setSelectedRoleIds(u.functionalRoles.map((r) => r.id));
    setSelectedGroupIds(u.restrictedGroups.map((g) => g.id));
    setFeedback(null);
  };

  const closeEditModal = () => {
    setEditingUser(null);
    setFeedback(null);
  };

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
    return (
      u.email.toLowerCase().includes(q) ||
      u.firstName.toLowerCase().includes(q) ||
      u.lastName.toLowerCase().includes(q) ||
      (u.assignment?.orgUnitName.toLowerCase().includes(q) ?? false) ||
      (u.assignment?.positionName?.toLowerCase().includes(q) ?? false)
    );
  });

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="surface-card flex items-center justify-between p-4">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
          <input
            type="text"
            placeholder="Tìm theo email, tên, phòng ban hoặc chức danh..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-[#D0D7E2] bg-white py-1.5 pl-9 pr-3 text-xs text-[#102D5C] placeholder:text-[#667085] focus:border-[#1756A9] focus:outline-none sm:text-sm"
          />
        </div>
        <div className="text-xs font-medium text-[#667085]">
          Hiển thị {filteredUsers.length} / {users.length} người dùng
        </div>
      </div>

      {/* Users Table */}
      <div className="surface-card overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-[#E6EBF2] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
            <tr>
              <th className="py-3 px-4">Người dùng</th>
              <th className="py-3 px-4">Đơn vị & Chức danh</th>
              <th className="py-3 px-4">Độ mật / Phạm vi</th>
              <th className="py-3 px-4">Vai trò chức năng</th>
              <th className="py-3 px-4">Nhóm giới hạn</th>
              <th className="py-3 px-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F4F8]">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#667085]">
                  Không tìm thấy người dùng phù hợp.
                </td>
              </tr>
            ) : (
              filteredUsers.map((u) => {
                const isPilot = u.assignment?.orgUnitProvenance === "PILOT_DEMO";
                return (
                  <tr key={u.id} className="transition-colors hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#102D5C]">
                        {u.firstName} {u.lastName}
                      </div>
                      <div className="font-mono text-[11px] text-[#667085]">{u.email}</div>
                    </td>

                    <td className="py-3 px-4">
                      {u.assignment ? (
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 font-medium text-[#102D5C]">
                            <Building2 size={13} className="text-[#1756A9]" />
                            <span>{u.assignment.orgUnitName}</span>
                            {isPilot ? (
                              <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.2 font-mono text-[9px] font-bold text-amber-800">
                                <FlaskConical size={8} /> PILOT
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.2 font-mono text-[9px] font-bold text-emerald-700">
                                <CheckCircle2 size={8} /> SKELETON
                              </span>
                            )}
                          </div>
                          {u.assignment.positionName && (
                            <div className="flex items-center gap-1.5 text-xs text-[#475467]">
                              <Briefcase size={12} className="text-[#667085]" />
                              <span>{u.assignment.positionName}</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#98A2B3] italic">Chưa gán đơn vị</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      {u.assignment ? (
                        <div className="space-y-1">
                          <span
                            className={cn(
                              "inline-block rounded px-2 py-0.5 text-[11px] font-semibold",
                              u.assignment.clearance === "RESTRICTED"
                                ? "bg-purple-100 text-purple-800"
                                : u.assignment.clearance === "CONFIDENTIAL"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-slate-100 text-slate-800"
                            )}
                          >
                            {u.assignment.clearance}
                          </span>
                          <div className="font-mono text-[10px] text-[#667085]">
                            Phạm vi: {u.assignment.accessScope}
                          </div>
                        </div>
                      ) : (
                        <span className="text-[#98A2B3]">-</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      {u.functionalRoles.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {u.functionalRoles.map((r) => (
                            <span
                              key={`${u.id}-${r.id}`}
                              className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-[#1756A9] border border-blue-100"
                            >
                              {r.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[#98A2B3] text-xs">-</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      {u.restrictedGroups.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {u.restrictedGroups.map((g) => (
                            <span
                              key={`${u.id}-${g.id}`}
                              className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200"
                            >
                              {g.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[#98A2B3] text-xs">Không</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(u)}
                        className="btn-secondary h-8 px-2.5 text-xs text-[#1756A9] hover:border-[#1756A9]"
                      >
                        <Edit2 size={13} />
                        Sửa
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Modal / Drawer */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="surface-card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E6EBF2] pb-4">
              <div>
                <h3 className="text-base font-bold text-[#102D5C]">
                  Phân quyền Người dùng: {editingUser.firstName} {editingUser.lastName}
                </h3>
                <p className="font-mono text-xs text-[#667085]">{editingUser.email}</p>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                className="grid h-8 w-8 place-items-center rounded-lg text-[#667085] hover:bg-[#F0F4F8]"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              {feedback && (
                <div
                  className={cn(
                    "flex items-center gap-2 rounded-lg p-3 text-xs",
                    feedback.type === "success"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-red-50 text-red-800 border border-red-200"
                  )}
                >
                  {feedback.type === "success" ? <Check size={16} /> : <AlertCircle size={16} />}
                  <span>{feedback.text}</span>
                </div>
              )}

              {/* Org Unit Selection */}
              <div>
                <label className="block text-xs font-semibold text-[#102D5C] mb-1">
                  Đơn vị tổ chức (Org Unit) *
                </label>
                <select
                  value={selectedOrgUnitId}
                  onChange={(e) => setSelectedOrgUnitId(e.target.value)}
                  className="w-full rounded-lg border border-[#D0D7E2] bg-white p-2 text-xs sm:text-sm text-[#102D5C] focus:border-[#1756A9] focus:outline-none"
                  required
                >
                  {allOrgUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      [{u.provenance === "PILOT_DEMO" ? "PILOT" : "SKELETON"}] {u.code} - {u.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Position Selection */}
              <div>
                <label className="block text-xs font-semibold text-[#102D5C] mb-1">
                  Chức danh tổ chức (Position)
                </label>
                <select
                  value={selectedPositionId}
                  onChange={(e) => setSelectedPositionId(e.target.value)}
                  className="w-full rounded-lg border border-[#D0D7E2] bg-white p-2 text-xs sm:text-sm text-[#102D5C] focus:border-[#1756A9] focus:outline-none"
                >
                  <option value="">-- Không chỉ định chức danh --</option>
                  {allPositions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} - {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Clearance & Access Scope Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#102D5C] mb-1">
                    Mức độ mật (Clearance) *
                  </label>
                  <select
                    value={selectedClearance}
                    onChange={(e) => setSelectedClearance(e.target.value as ClearanceLevel)}
                    className="w-full rounded-lg border border-[#D0D7E2] bg-white p-2 text-xs sm:text-sm text-[#102D5C] focus:border-[#1756A9] focus:outline-none"
                    required
                  >
                    {CLEARANCE_LEVELS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#102D5C] mb-1">
                    Phạm vi truy cập (Access Scope) *
                  </label>
                  <select
                    value={selectedScope}
                    onChange={(e) => setSelectedScope(e.target.value as AccessScope)}
                    className="w-full rounded-lg border border-[#D0D7E2] bg-white p-2 text-xs sm:text-sm text-[#102D5C] focus:border-[#1756A9] focus:outline-none"
                    required
                  >
                    {ACCESS_SCOPES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Functional Roles Multi-select */}
              <div>
                <label className="block text-xs font-semibold text-[#102D5C] mb-1.5">
                  Vai trò chức năng (Functional Roles)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto rounded-lg border border-[#E6EBF2] p-2 bg-[#F8FAFC]">
                  {allFunctionalRoles.map((role) => {
                    const checked = selectedRoleIds.includes(role.id);
                    return (
                      <label
                        key={role.id}
                        className={cn(
                          "flex items-center gap-2 rounded p-1.5 text-xs transition-colors cursor-pointer",
                          checked
                            ? "bg-blue-50 font-medium text-[#1756A9]"
                            : "hover:bg-white text-[#475467]"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRoleId(role.id)}
                          className="rounded text-[#1756A9] focus:ring-0"
                        />
                        <span className="truncate">{role.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Restricted Groups Multi-select */}
              <div>
                <label className="block text-xs font-semibold text-[#102D5C] mb-1.5">
                  Tư cách thành viên Nhóm giới hạn (Restricted Groups)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg border border-[#E6EBF2] p-2 bg-[#F8FAFC]">
                  {allRestrictedGroups.map((group) => {
                    const checked = selectedGroupIds.includes(group.id);
                    return (
                      <label
                        key={group.id}
                        className={cn(
                          "flex items-center gap-2 rounded p-1.5 text-xs transition-colors cursor-pointer",
                          checked
                            ? "bg-amber-50 font-medium text-amber-900"
                            : "hover:bg-white text-[#475467]"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleGroupId(group.id)}
                          className="rounded text-amber-600 focus:ring-0"
                        />
                        <span className="truncate">{group.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 border-t border-[#E6EBF2] pt-4">
                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={isSaving}
                  className="btn-secondary text-xs sm:text-sm"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="btn-primary text-xs sm:text-sm"
                >
                  {isSaving ? "Đang lưu..." : "Lưu phân quyền"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
