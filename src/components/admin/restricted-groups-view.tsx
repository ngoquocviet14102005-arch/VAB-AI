"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import type { RestrictedGroupItem } from "@/modules/admin/application/admin-service";
import { cn } from "@/lib/utils";

interface RestrictedGroupsViewProps {
  initialGroups: RestrictedGroupItem[];
  allUsers: Array<{ id: string; email: string; name: string }>;
}

export function RestrictedGroupsView({ initialGroups, allUsers }: RestrictedGroupsViewProps) {
  const [groups, setGroups] = useState<RestrictedGroupItem[]>(initialGroups);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const groupOpenerRef = useRef<HTMLElement | null>(null);
  const groupDrawerRef = useRef<HTMLDivElement>(null);
  const groupCloseBtnRef = useRef<HTMLButtonElement>(null);

  const activeGroup = groups.find((g) => g.id === activeGroupId);

  const openGroupDrawer = (groupId: string, triggerEl?: HTMLElement) => {
    groupOpenerRef.current = triggerEl ?? (typeof document !== "undefined" && document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setActiveGroupId(groupId);
    setSelectedUserId(allUsers[0]?.id ?? "");
    setFeedback(null);
  };

  const closeGroupDrawer = useCallback(() => {
    setActiveGroupId(null);
    setFeedback(null);
    if (groupOpenerRef.current && typeof groupOpenerRef.current.focus === "function") {
      try {
        groupOpenerRef.current.focus();
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (!activeGroup) return;
    if (groupCloseBtnRef.current) {
      groupCloseBtnRef.current.focus();
    } else if (groupDrawerRef.current) {
      groupDrawerRef.current.focus();
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeGroupDrawer();
      } else if (e.key === "Tab") {
        if (!groupDrawerRef.current) return;
        const focusable = groupDrawerRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !groupDrawerRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !groupDrawerRef.current.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeGroup, closeGroupDrawer]);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroupId || !selectedUserId) return;

    setIsProcessing(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/restricted-groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId: activeGroupId,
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
    <div className="admin-view space-y-4">
      {/* Subhead */}
      <div className="admin-subhead">
        <div>
          <h2>Nhóm giới hạn</h2>
          <p>Quản lý thành viên có thể tiếp cận tài liệu thuộc từng nhóm.</p>
        </div>
        <span className="admin-badge">{groups.length} nhóm</span>
      </div>

      {/* Grid of Restricted Groups */}
      <div className="admin-group-grid">
        {groups.map((group) => (
          <section key={group.id} className="admin-surface admin-group">
            <h3>{group.name}</h3>
            <p>
              {group.description ||
                "Nhóm bảo mật đặc biệt cho các tài liệu giới hạn theo quyết định của Ngân hàng."}
            </p>
            <div className="admin-group-foot">
              <span>{group.members.length} thành viên</span>
              <button
                className="admin-button"
                type="button"
                data-admin-action="edit-group"
                data-id={group.id}
                onClick={(e) => openGroupDrawer(group.id, e.currentTarget)}
              >
                Quản lý thành viên
              </button>
            </div>
          </section>
        ))}
      </div>

      <p className="admin-note">
        Thành viên nhóm vẫn cần đáp ứng các điều kiện khác của chính sách tài liệu. Nhóm không phải là
        quyền đọc mọi tài liệu. Vai trò quản trị kỹ thuật hoặc cấp quản lý không tự động bỏ qua nhóm
        giới hạn.
      </p>

      {/* Member Management Drawer */}
      {activeGroup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-group-drawer-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={closeGroupDrawer}
        >
          <div
            ref={groupDrawerRef}
            tabIndex={-1}
            className="surface-card admin-drawer max-h-[90vh] w-full max-w-xl overflow-y-auto p-6 shadow-xl rounded-xl outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="workspace-drawer-header flex items-center justify-between border-b border-[var(--line)] pb-4 mb-4">
              <div>
                <h3 id="admin-group-drawer-title" className="text-base font-bold text-[var(--ink)]">Thành viên nhóm</h3>
                <p className="text-xs text-[var(--muted)]">{activeGroup.name}</p>
              </div>
              <button
                ref={groupCloseBtnRef}
                type="button"
                onClick={closeGroupDrawer}
                className="admin-button"
                aria-label="Đóng quản lý nhóm"
              >
                Đóng
              </button>
            </div>

            <p className="admin-change-summary">{activeGroup.description || activeGroup.name}</p>

            {feedback && (
              <div
                className={cn(
                  "p-3 rounded-lg text-xs my-3",
                  feedback.type === "success"
                    ? "bg-emerald-50 text-emerald-800"
                    : "bg-red-50 text-red-800"
                )}
              >
                {feedback.text}
              </div>
            )}

            {/* Current Members List */}
            <div className="mt-4">
              <h4 className="text-xs font-semibold text-[var(--ink)] mb-2">
                Danh sách thành viên hiện tại ({activeGroup.members.length})
              </h4>
              <div className="divide-y divide-[var(--line)] border border-[var(--line)] rounded-lg max-h-48 overflow-y-auto bg-[var(--surface)]">
                {activeGroup.members.length === 0 ? (
                  <div className="p-4 text-center text-xs text-[var(--muted)]">
                    Chưa có thành viên nào trong nhóm.
                  </div>
                ) : (
                  activeGroup.members.map((m) => (
                    <div
                      key={m.userId}
                      className="flex items-center justify-between p-3 text-xs"
                    >
                      <div>
                        <strong>{m.name}</strong>
                        <small>{m.email}</small>
                      </div>
                      <button
                        type="button"
                        className="admin-button danger text-xs"
                        onClick={() => handleRemoveMember(activeGroup.id, m.userId, m.name)}
                        aria-label={`Xóa ${m.name} khỏi nhóm`}
                      >
                        Xóa
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Add Member Form */}
            <form onSubmit={handleAddMember} className="admin-form mt-4">
              <label htmlFor="admin-group-add-user" className="admin-field">
                <span>Thêm người dùng vào nhóm</span>
                <select
                  id="admin-group-add-user"
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  required
                >
                  {allUsers
                    .filter((u) => !activeGroup.members.some((m) => m.userId === u.id))
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} — {u.email}
                      </option>
                    ))}
                </select>
              </label>

              <div className="admin-actions">
                <button
                  type="button"
                  onClick={closeGroupDrawer}
                  className="admin-button"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="admin-button primary"
                >
                  {isProcessing ? "Đang thêm..." : "Thêm vào nhóm"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
