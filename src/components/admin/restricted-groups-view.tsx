"use client";

import { useState } from "react";
import type { RestrictedGroupItem } from "@/modules/admin/application/admin-service";
import {
  ShieldAlert,
  UserPlus,
  Trash2,
  AlertOctagon,
  Users,
  Check,
  AlertCircle,
  X
} from "lucide-react";
import { cn } from "@/lib/utils";

interface RestrictedGroupsViewProps {
  initialGroups: RestrictedGroupItem[];
  allUsers: Array<{ id: string; email: string; name: string }>;
}

export function RestrictedGroupsView({ initialGroups, allUsers }: RestrictedGroupsViewProps) {
  const [groups, setGroups] = useState<RestrictedGroupItem[]>(initialGroups);
  const [addingToGroupId, setAddingToGroupId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const activeGroupForModal = groups.find((g) => g.id === addingToGroupId);

  const openAddModal = (groupId: string) => {
    setAddingToGroupId(groupId);
    setSelectedUserId(allUsers[0]?.id ?? "");
    setFeedback(null);
  };

  const closeAddModal = () => {
    setAddingToGroupId(null);
    setFeedback(null);
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingToGroupId || !selectedUserId) return;

    setIsProcessing(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/restricted-groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId: addingToGroupId,
          userId: selectedUserId,
          action: "ADD"
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể thêm thành viên vào nhóm.");
      }

      setFeedback({ type: "success", text: "Đã thêm thành viên và ghi nhận nhật ký kiểm toán." });

      // Refresh groups list
      const fetchRes = await fetch("/api/admin/restricted-groups");
      const listData = await fetchRes.json();
      if (listData.groups) {
        setGroups(listData.groups);
      }

      setTimeout(() => {
        closeAddModal();
      }, 800);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Đã xảy ra lỗi khi thêm thành viên."
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRemoveMember = async (groupId: string, userId: string, memberName: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa thành viên "${memberName}" khỏi nhóm giới hạn này?`)) {
      return;
    }

    try {
      const res = await fetch("/api/admin/restricted-groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId,
          userId,
          action: "REMOVE"
        })
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Không thể xóa thành viên.");
        return;
      }

      // Refresh
      const fetchRes = await fetch("/api/admin/restricted-groups");
      const listData = await fetchRes.json();
      if (listData.groups) {
        setGroups(listData.groups);
      }
    } catch {
      alert("Đã xảy ra lỗi khi xóa thành viên.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Strict Security Notice Banner */}
      <div className="rounded-xl border border-red-300 bg-red-50/80 p-4">
        <div className="flex items-start gap-3">
          <AlertOctagon size={22} className="text-red-700 shrink-0 mt-0.5" />
          <div className="text-xs text-red-950 leading-relaxed sm:text-sm">
            <h3 className="font-bold text-red-950">
              Quy tắc Miễn nhiễm Vượt cấp & Quản trị (No Seniority or Admin Bypass)
            </h3>
            <p className="mt-1">
              Các nhóm giới hạn (Restricted Groups) bảo vệ những tài liệu có tính chất nhạy cảm đặc
              biệt cao (Kiểm toán nội bộ, Nhân sự cấp cao, Hồ sơ pháp lý, Nghị quyết HĐQT).
            </p>
            <p className="mt-0.5 font-semibold text-red-900">
              Cơ chế phân quyền Phase 5 đảm bảo: Chức vụ lãnh đạo cấp trên hoặc quyền Quản trị viên
              (Admin) KHÔNG được phép tự động vượt quyền để đọc nội dung tài liệu nếu không thuộc
              danh sách thành viên nhóm được phê duyệt.
            </p>
          </div>
        </div>
      </div>

      {/* Grid of 4 Restricted Groups */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {groups.map((group) => (
          <div key={group.id} className="surface-card flex flex-col p-5">
            <div className="flex items-start justify-between border-b border-[#E6EBF2] pb-4">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-100 text-amber-800">
                  <ShieldAlert size={20} />
                </span>
                <div>
                  <h3 className="font-bold text-sm text-[#102D5C] sm:text-base">{group.name}</h3>
                  <p className="font-mono text-xs text-[#667085]">{group.code}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openAddModal(group.id)}
                className="btn-primary h-8 px-2.5 text-xs inline-flex items-center gap-1.5"
              >
                <UserPlus size={14} />
                <span>Thêm</span>
              </button>
            </div>

            <p className="mt-3 text-xs text-[#475467] leading-relaxed">
              {group.description || "Nhóm bảo mật đặc biệt cho các tài liệu giới hạn nội bộ."}
            </p>

            <div className="mt-4 flex-1">
              <div className="flex items-center justify-between py-1 text-xs font-semibold text-[#667085]">
                <span className="flex items-center gap-1.5">
                  <Users size={14} />
                  Danh sách thành viên ({group.memberCount})
                </span>
              </div>

              <div className="mt-2 divide-y divide-[#F0F4F8] rounded-lg border border-[#E6EBF2] bg-[#F8FAFC]">
                {group.members.length === 0 ? (
                  <div className="p-4 text-center text-xs text-[#98A2B3] italic">
                    Chưa có thành viên nào trong nhóm này.
                  </div>
                ) : (
                  group.members.map((m) => (
                    <div
                      key={m.userId}
                      className="flex items-center justify-between p-2.5 text-xs transition-colors hover:bg-white"
                    >
                      <div>
                        <div className="font-semibold text-[#102D5C]">{m.name}</div>
                        <div className="font-mono text-[11px] text-[#667085]">{m.email}</div>
                        {(m.orgUnitCode || m.positionCode) && (
                          <div className="mt-0.5 text-[10px] text-[#475467]">
                            {m.orgUnitCode} • {m.positionCode}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveMember(group.id, m.userId, m.name)}
                        className="grid h-7 w-7 place-items-center rounded text-[#667085] hover:bg-red-50 hover:text-red-700 transition-colors"
                        title="Xóa thành viên khỏi nhóm"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add Member Modal */}
      {addingToGroupId && activeGroupForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="surface-card w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E6EBF2] pb-3">
              <div>
                <h3 className="font-bold text-sm text-[#102D5C] sm:text-base">
                  Thêm thành viên vào nhóm
                </h3>
                <p className="text-xs text-[#667085]">{activeGroupForModal.name}</p>
              </div>
              <button
                type="button"
                onClick={closeAddModal}
                className="grid h-8 w-8 place-items-center rounded-lg text-[#667085] hover:bg-[#F0F4F8]"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddMember} className="mt-4 space-y-4">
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

              <div>
                <label className="block text-xs font-semibold text-[#102D5C] mb-1">
                  Chọn cán bộ nhân viên *
                </label>
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full rounded-lg border border-[#D0D7E2] bg-white p-2 text-xs sm:text-sm text-[#102D5C] focus:border-[#1756A9] focus:outline-none"
                  required
                >
                  {allUsers.map((u) => {
                    const isAlready = activeGroupForModal.members.some((m) => m.userId === u.id);
                    return (
                      <option key={u.id} value={u.id} disabled={isAlready}>
                        {u.name} ({u.email}) {isAlready ? "— [Đã tham gia]" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[#E6EBF2] pt-4">
                <button
                  type="button"
                  onClick={closeAddModal}
                  disabled={isProcessing}
                  className="btn-secondary text-xs sm:text-sm"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="btn-primary text-xs sm:text-sm"
                >
                  {isProcessing ? "Đang thêm..." : "Xác nhận thêm"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
