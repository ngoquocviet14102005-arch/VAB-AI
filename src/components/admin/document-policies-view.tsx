"use client";

import { useState } from "react";
import type {
  DocumentPolicyListItem,
  UpdateDocumentPolicyInput
} from "@/modules/admin/application/admin-service";
import type { ClearanceLevel } from "@/modules/authorization/domain/types";
import {
  Search,
  Edit2,
  ShieldAlert,
  Building2,
  CheckCircle2,
  AlertTriangle,
  X,
  Check,
  AlertCircle,
  FileText
} from "lucide-react";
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

  const openEditModal = (item: DocumentPolicyListItem) => {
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

  const closeEditModal = () => {
    setEditingItem(null);
    setFeedback(null);
  };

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
        text: "Đã cập nhật chính sách bảo mật tài liệu và ghi nhật ký kiểm toán."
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
    return (
      p.title.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q) ||
      (p.policy?.ownerOrgUnitName?.toLowerCase().includes(q) ?? false) ||
      p.classification.toLowerCase().includes(q)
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
            placeholder="Tìm theo tiêu đề, slug, đơn vị sở hữu..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-[#D0D7E2] bg-white py-1.5 pl-9 pr-3 text-xs text-[#102D5C] placeholder:text-[#667085] focus:border-[#1756A9] focus:outline-none sm:text-sm"
          />
        </div>
        <div className="text-xs font-medium text-[#667085]">
          Hiển thị {filteredPolicies.length} / {policies.length} tài liệu
        </div>
      </div>

      {/* Policies Table */}
      <div className="surface-card overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-[#E6EBF2] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
            <tr>
              <th className="py-3 px-4">Tài liệu</th>
              <th className="py-3 px-4">Phiên bản chính sách</th>
              <th className="py-3 px-4">Đơn vị chủ quản</th>
              <th className="py-3 px-4">Độ mật tối thiểu</th>
              <th className="py-3 px-4">Ràng buộc nâng cao</th>
              <th className="py-3 px-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F4F8]">
            {filteredPolicies.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#667085]">
                  Không tìm thấy tài liệu nào.
                </td>
              </tr>
            ) : (
              filteredPolicies.map((p) => {
                const isV2 = p.policyType === "V2_POLICY";
                return (
                  <tr key={p.documentId} className="transition-colors hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 max-w-xs">
                      <div className="flex items-start gap-2">
                        <FileText size={16} className="text-[#1756A9] shrink-0 mt-0.5" />
                        <div>
                          <div className="font-semibold text-[#102D5C] line-clamp-1">{p.title}</div>
                          <div className="font-mono text-[11px] text-[#667085]">{p.slug}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      {isV2 ? (
                        <span
                          data-testid={`badge-policy-v2-${p.documentId}`}
                          className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#1756A9] border border-blue-200"
                        >
                          <CheckCircle2 size={12} />
                          V2_POLICY
                        </span>
                      ) : (
                        <span
                          data-testid={`badge-policy-legacy-${p.documentId}`}
                          className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 border border-slate-300"
                        >
                          LEGACY_V1
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      {p.policy?.ownerOrgUnitName ? (
                        <div className="flex items-center gap-1.5 font-medium text-[#102D5C]">
                          <Building2 size={13} className="text-[#1756A9]" />
                          <span>{p.policy.ownerOrgUnitName}</span>
                        </div>
                      ) : (
                        <span className="text-[#98A2B3] italic">Chưa xác định</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={cn(
                          "inline-block rounded px-2 py-0.5 text-[11px] font-semibold",
                          p.classification === "STRICTLY_CONFIDENTIAL"
                            ? "bg-red-100 text-red-800"
                            : p.classification === "RESTRICTED"
                              ? "bg-purple-100 text-purple-800"
                              : p.classification === "CONFIDENTIAL"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-slate-100 text-slate-800"
                        )}
                      >
                        {p.policy?.minimumClearance ?? p.classification}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="space-y-0.5 text-[11px] text-[#475467]">
                        {p.policy?.requiredRestrictedGroups.length ? (
                          <div className="flex items-center gap-1 text-amber-800 font-medium">
                            <ShieldAlert size={12} />
                            <span>{p.policy.requiredRestrictedGroups.length} nhóm giới hạn</span>
                          </div>
                        ) : null}
                        {p.policy?.explicitUserDenies.length ? (
                          <div className="flex items-center gap-1 text-red-700 font-semibold">
                            <AlertTriangle size={12} />
                            <span>{p.policy.explicitUserDenies.length} từ chối đích danh</span>
                          </div>
                        ) : null}
                        {!p.policy?.requiredRestrictedGroups.length &&
                          !p.policy?.explicitUserDenies.length && (
                            <span className="text-[#98A2B3]">Tiêu chuẩn</span>
                          )}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="btn-secondary h-8 px-2.5 text-xs text-[#1756A9] hover:border-[#1756A9]"
                      >
                        <Edit2 size={13} />
                        Cấu hình
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Policy Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="surface-card max-h-[90vh] w-full max-w-3xl overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E6EBF2] pb-4">
              <div>
                <h3 className="text-base font-bold text-[#102D5C]">
                  Cấu hình Chính sách Bảo mật Tài liệu
                </h3>
                <p className="font-medium text-xs text-[#475467]">{editingItem.title}</p>
                <p className="font-mono text-[11px] text-[#667085]">{editingItem.slug}</p>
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

              {/* Absolute Deny Warning Alert */}
              <div className="rounded-lg border border-red-200 bg-red-50/80 p-3 text-xs text-red-900 leading-relaxed">
                <div className="flex items-start gap-2">
                  <AlertTriangle size={16} className="text-red-700 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-bold text-red-950">
                      Quy tắc Cốt lõi: Explicit Deny là Tuyệt đối (Absolute Deny)
                    </strong>
                    <p className="mt-0.5">
                      Bất kỳ cán bộ nào có tên trong danh sách <em>Explicit Denies</em> sẽ bị từ
                      chối truy cập ngay lập tức ở Bước 3 của quy trình đánh giá, kể cả khi họ thuộc
                      đúng phòng ban, có chức danh cao nhất hoặc thỏa mãn các điều kiện còn lại.
                    </p>
                  </div>
                </div>
              </div>

              {/* Owner Org Unit & Minimum Clearance */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#102D5C] mb-1">
                    Đơn vị chủ quản (Owner Org Unit) *
                  </label>
                  <select
                    value={ownerOrgUnitId}
                    onChange={(e) => setOwnerOrgUnitId(e.target.value)}
                    className="w-full rounded-lg border border-[#D0D7E2] bg-white p-2 text-xs sm:text-sm text-[#102D5C] focus:border-[#1756A9] focus:outline-none"
                    required
                  >
                    {allOrgUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.code} - {u.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#102D5C] mb-1">
                    Độ mật tối thiểu (Minimum Clearance) *
                  </label>
                  <select
                    value={minimumClearance}
                    onChange={(e) => setMinimumClearance(e.target.value as ClearanceLevel)}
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
              </div>

              {/* Include Descendants Checkbox */}
              <div className="rounded-lg border border-[#E6EBF2] bg-[#F8FAFC] p-3">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-[#102D5C]">
                  <input
                    type="checkbox"
                    checked={includeDescendants}
                    onChange={(e) => setIncludeDescendants(e.target.checked)}
                    className="rounded text-[#1756A9] focus:ring-0"
                  />
                  <span>Áp dụng cho toàn bộ đơn vị cấp dưới trực thuộc (Include Descendants)</span>
                </label>
              </div>

              {/* Allowed Org Units Multi-select */}
              <div>
                <label className="block text-xs font-semibold text-[#102D5C] mb-1">
                  Đơn vị được cấp quyền (Allowed Org Units - ngoài đơn vị chủ quản)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto rounded-lg border border-[#E6EBF2] p-2 bg-[#F8FAFC]">
                  {allOrgUnits.map((unit) => {
                    const checked = allowedOrgUnitIds.includes(unit.id);
                    return (
                      <label
                        key={unit.id}
                        className={cn(
                          "flex items-center gap-2 rounded p-1 text-xs cursor-pointer",
                          checked
                            ? "bg-blue-50 text-[#1756A9] font-medium"
                            : "text-[#475467] hover:bg-white"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            toggleArrayItem(allowedOrgUnitIds, setAllowedOrgUnitIds, unit.id)
                          }
                          className="rounded text-[#1756A9] focus:ring-0"
                        />
                        <span className="truncate">
                          {unit.code} - {unit.name}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Allowed Positions Multi-select */}
              <div>
                <label className="block text-xs font-semibold text-[#102D5C] mb-1">
                  Chức danh bắt buộc (Allowed Positions - nếu để trống sẽ không lọc chức danh)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto rounded-lg border border-[#E6EBF2] p-2 bg-[#F8FAFC]">
                  {allPositions.map((pos) => {
                    const checked = allowedPositionIds.includes(pos.id);
                    return (
                      <label
                        key={pos.id}
                        className={cn(
                          "flex items-center gap-2 rounded p-1 text-xs cursor-pointer",
                          checked
                            ? "bg-blue-50 text-[#1756A9] font-medium"
                            : "text-[#475467] hover:bg-white"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            toggleArrayItem(allowedPositionIds, setAllowedPositionIds, pos.id)
                          }
                          className="rounded text-[#1756A9] focus:ring-0"
                        />
                        <span className="truncate">
                          {pos.code} - {pos.name}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Allowed Functional Roles Multi-select */}
              <div>
                <label className="block text-xs font-semibold text-[#102D5C] mb-1">
                  Vai trò chức năng bắt buộc (Allowed Functional Roles - nếu để trống sẽ không lọc
                  vai trò)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto rounded-lg border border-[#E6EBF2] p-2 bg-[#F8FAFC]">
                  {allFunctionalRoles.map((role) => {
                    const checked = allowedFunctionalRoleIds.includes(role.id);
                    return (
                      <label
                        key={role.id}
                        className={cn(
                          "flex items-center gap-2 rounded p-1 text-xs cursor-pointer",
                          checked
                            ? "bg-blue-50 text-[#1756A9] font-medium"
                            : "text-[#475467] hover:bg-white"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            toggleArrayItem(
                              allowedFunctionalRoleIds,
                              setAllowedFunctionalRoleIds,
                              role.id
                            )
                          }
                          className="rounded text-[#1756A9] focus:ring-0"
                        />
                        <span className="truncate">
                          {role.code} - {role.name}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Required Restricted Groups */}
              <div>
                <label className="block text-xs font-semibold text-[#102D5C] mb-1">
                  Bắt buộc thuộc Nhóm giới hạn (Required Restricted Groups)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg border border-[#E6EBF2] p-2 bg-[#F8FAFC]">
                  {allRestrictedGroups.map((g) => {
                    const checked = requiredRestrictedGroupIds.includes(g.id);
                    return (
                      <label
                        key={g.id}
                        className={cn(
                          "flex items-center gap-2 rounded p-1.5 text-xs cursor-pointer",
                          checked
                            ? "bg-amber-50 text-amber-900 font-medium"
                            : "text-[#475467] hover:bg-white"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            toggleArrayItem(
                              requiredRestrictedGroupIds,
                              setRequiredRestrictedGroupIds,
                              g.id
                            )
                          }
                          className="rounded text-amber-600 focus:ring-0"
                        />
                        <span className="truncate">{g.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Explicit Grants & Denies Dual Column */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-emerald-800 mb-1">
                    Cấp quyền đích danh (Explicit User Grants)
                  </label>
                  <div className="max-h-36 overflow-y-auto rounded-lg border border-emerald-200 p-2 bg-emerald-50/40">
                    {allUsers.map((u) => {
                      const checked = explicitGrantIds.includes(u.id);
                      return (
                        <label
                          key={u.id}
                          className={cn(
                            "flex items-center gap-2 rounded p-1 text-xs cursor-pointer",
                            checked
                              ? "bg-emerald-100/70 font-semibold text-emerald-900"
                              : "text-[#475467] hover:bg-white"
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              toggleArrayItem(explicitGrantIds, setExplicitGrantIds, u.id)
                            }
                            className="rounded text-emerald-600 focus:ring-0"
                          />
                          <span className="truncate">
                            {u.name} ({u.email})
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-red-800 mb-1">
                    Từ chối đích danh (Explicit User Denies - Tuyệt đối)
                  </label>
                  <div className="max-h-36 overflow-y-auto rounded-lg border border-red-200 p-2 bg-red-50/40">
                    {allUsers.map((u) => {
                      const checked = explicitDenyIds.includes(u.id);
                      return (
                        <label
                          key={u.id}
                          className={cn(
                            "flex items-center gap-2 rounded p-1 text-xs cursor-pointer",
                            checked
                              ? "bg-red-100/80 font-semibold text-red-950"
                              : "text-[#475467] hover:bg-white"
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              toggleArrayItem(explicitDenyIds, setExplicitDenyIds, u.id)
                            }
                            className="rounded text-red-600 focus:ring-0"
                          />
                          <span className="truncate">
                            {u.name} ({u.email})
                          </span>
                        </label>
                      );
                    })}
                  </div>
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
