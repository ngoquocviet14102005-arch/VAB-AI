"use client";

import { useState } from "react";
import type { SimulationResult } from "@/modules/admin/application/admin-service";
import { Compass, User, FileText, CheckCircle2, XCircle, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

interface SimulatorUserOption {
  id: string;
  email: string;
  name: string;
  orgUnitName: string | null;
  positionName: string | null;
}

interface SimulatorDocumentOption {
  id: string;
  title: string;
  slug: string;
  classification: string;
  documentType: string;
}

interface PermissionSimulatorViewProps {
  userOptions: SimulatorUserOption[];
  documentOptions: SimulatorDocumentOption[];
}

export function PermissionSimulatorView({
  userOptions,
  documentOptions
}: PermissionSimulatorViewProps) {
  const [selectedUserId, setSelectedUserId] = useState<string>(userOptions[0]?.id ?? "");
  const [selectedDocId, setSelectedDocId] = useState<string>(documentOptions[0]?.id ?? "");
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId || !selectedDocId) return;

    setIsSimulating(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/admin/simulator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: selectedUserId,
          documentId: selectedDocId
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể thực hiện mô phỏng phân quyền.");
      }

      setSimulationResult(data.result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Đã xảy ra lỗi khi mô phỏng.");
    } finally {
      setIsSimulating(false);
    }
  };

  const selectedUser = userOptions.find((u) => u.id === selectedUserId);
  const selectedDoc = documentOptions.find((d) => d.id === selectedDocId);

  return (
    <div className="space-y-6">
      {/* Simulation Setup Form */}
      <form onSubmit={handleSimulate} className="surface-card p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E6EBF2] pb-3">
          <Compass size={18} className="text-[#1756A9]" />
          <h2 className="text-sm font-bold text-[#102D5C] uppercase tracking-wide">
            Cấu hình đối tượng mô phỏng
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* User Selector */}
          <div>
            <label className="block text-xs font-semibold text-[#102D5C] mb-1">
              1. Chọn cán bộ / Người dùng kiểm thử *
            </label>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="w-full rounded-lg border border-[#D0D7E2] bg-white p-2.5 text-xs sm:text-sm text-[#102D5C] focus:border-[#1756A9] focus:outline-none"
              required
            >
              {userOptions.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email}) {u.positionName ? `— ${u.positionName}` : ""}
                </option>
              ))}
            </select>
            {selectedUser && (
              <p className="mt-1 text-[11px] text-[#667085]">
                {selectedUser.orgUnitName ? `Đơn vị: ${selectedUser.orgUnitName}` : ""}
              </p>
            )}
          </div>

          {/* Document Selector */}
          <div>
            <label className="block text-xs font-semibold text-[#102D5C] mb-1">
              2. Chọn tài liệu kiểm thử *
            </label>
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="w-full rounded-lg border border-[#D0D7E2] bg-white p-2.5 text-xs sm:text-sm text-[#102D5C] focus:border-[#1756A9] focus:outline-none"
              required
            >
              {documentOptions.map((d) => (
                <option key={d.id} value={d.id}>
                  [{d.classification}] {d.title} ({d.documentType})
                </option>
              ))}
            </select>
            {selectedDoc && (
              <p className="mt-1 font-mono text-[11px] text-[#667085]">Slug: {selectedDoc.slug}</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#E6EBF2] pt-4">
          <p className="text-xs text-[#667085]">
            Mô phỏng sử dụng đúng động cơ <code>AuthorizationEngineV2</code> trong runtime RAG, đảm
            bảo tính nhất quán 100%.
          </p>
          <button
            type="submit"
            disabled={isSimulating}
            className="btn-primary text-xs sm:text-sm min-w-36"
          >
            {isSimulating ? "Đang đánh giá..." : "Chạy mô phỏng"}
          </button>
        </div>
      </form>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
          {errorMsg}
        </div>
      )}

      {/* Simulation Result Presentation */}
      {simulationResult && (
        <div className="space-y-6">
          {/* Decision Hero Banner */}
          <div
            data-testid="simulation-decision-hero"
            className={cn(
              "surface-card overflow-hidden border-2 p-6 transition-all",
              simulationResult.decision === "ALLOW"
                ? "border-emerald-500 bg-emerald-50/40"
                : "border-red-500 bg-red-50/40"
            )}
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-4">
                <span
                  className={cn(
                    "grid h-16 w-16 shrink-0 place-items-center rounded-2xl text-white shadow-md",
                    simulationResult.decision === "ALLOW" ? "bg-emerald-600" : "bg-red-600"
                  )}
                >
                  {simulationResult.decision === "ALLOW" ? (
                    <CheckCircle2 size={36} />
                  ) : (
                    <XCircle size={36} />
                  )}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      data-testid="simulation-decision-badge"
                      className={cn(
                        "rounded-full px-3 py-1 font-bold text-xs uppercase tracking-wider",
                        simulationResult.decision === "ALLOW"
                          ? "bg-emerald-200 text-emerald-950"
                          : "bg-red-200 text-red-950"
                      )}
                    >
                      {simulationResult.decision === "ALLOW"
                        ? "CHO PHÉP TRUY CẬP (ALLOW)"
                        : "TỪ CHỐI TRUY CẬP (DENY)"}
                    </span>
                    <span
                      data-testid="simulation-engine-badge"
                      className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-[#1756A9]"
                    >
                      Engine: {simulationResult.authorizationEngine.toUpperCase()}
                    </span>
                  </div>

                  <h3 className="mt-2 text-lg font-bold text-[#102D5C]">
                    {simulationResult.decision === "ALLOW"
                      ? "Người dùng đủ điều kiện truy cập tài liệu"
                      : "Người dùng không có quyền truy cập tài liệu này"}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-xs">
                    <span className="text-[#667085]">Mã lý do:</span>
                    {simulationResult.reasonCodes.map((code) => (
                      <span
                        key={code}
                        className={cn(
                          "rounded px-1.5 py-0.5 font-bold",
                          simulationResult.decision === "ALLOW"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-red-100 text-red-800"
                        )}
                      >
                        {code}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-white/60 bg-white/80 p-3 text-xs shadow-xs min-w-56">
                <div className="flex justify-between py-1 border-b border-[#F0F4F8]">
                  <span className="text-[#667085]">Độ mật cán bộ:</span>
                  <span className="font-bold text-[#102D5C]">
                    {simulationResult.evaluatedClearance}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#F0F4F8]">
                  <span className="text-[#667085]">Độ mật tài liệu:</span>
                  <span className="font-bold text-[#102D5C]">
                    {simulationResult.requiredClearance}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#667085]">Phạm vi hiệu lực:</span>
                  <span className="font-mono font-bold text-[#1756A9]">
                    {simulationResult.effectiveScope}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* User vs Document Comparison Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* User Evaluation Card */}
            <div className="surface-card p-4 space-y-3">
              <div className="flex items-center gap-2 border-b border-[#E6EBF2] pb-2 text-xs font-bold uppercase tracking-wider text-[#1756A9]">
                <User size={15} />
                <span>Hồ sơ Phân quyền Cán bộ</span>
              </div>
              <div className="space-y-1.5 text-xs text-[#475467]">
                <div className="flex justify-between">
                  <span className="text-[#667085]">Họ tên:</span>
                  <span className="font-semibold text-[#102D5C]">
                    {simulationResult.userSummary.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667085]">Email:</span>
                  <span className="font-mono text-[#102D5C]">
                    {simulationResult.userSummary.email}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667085]">Đơn vị công tác:</span>
                  <span className="font-semibold text-[#102D5C]">
                    {simulationResult.userSummary.orgUnitName ?? "Chưa gán"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667085]">Chức danh:</span>
                  <span className="text-[#102D5C]">
                    {simulationResult.userSummary.positionName ?? "Chưa chỉ định"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#667085]">Vai trò chức năng:</span>
                  <span className="text-[#102D5C]">
                    {simulationResult.userSummary.functionalRoles.length
                      ? simulationResult.userSummary.functionalRoles.join(", ")
                      : "Không"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#667085]">Nhóm giới hạn:</span>
                  <span className="font-medium text-amber-800">
                    {simulationResult.userSummary.restrictedGroups.length
                      ? simulationResult.userSummary.restrictedGroups.join(", ")
                      : "Không"}
                  </span>
                </div>
                {simulationResult.activeDelegations &&
                  simulationResult.activeDelegations.length > 0 && (
                    <div className="pt-2 border-t border-[#E6EBF2] space-y-1">
                      <div
                        data-testid="simulation-delegation-dependency"
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                          simulationResult.decisionDependsOnDelegation
                            ? "bg-teal-50 text-teal-800"
                            : "bg-slate-50 text-slate-600"
                        }`}
                      >
                        {simulationResult.decisionDependsOnDelegation
                          ? "Quyết định này phụ thuộc vào ủy quyền đang hiệu lực."
                          : "Quyết định này không phụ thuộc vào ủy quyền đang hiệu lực."}
                      </div>
                      <span className="text-xs font-semibold text-[#1756A9] block">
                        Ủy quyền tạm thời đang áp dụng ({simulationResult.activeDelegations.length}
                        ):
                      </span>
                      {simulationResult.activeDelegations.map((del) => (
                        <div
                          key={del.id}
                          className="rounded-md bg-blue-50/70 p-2 text-[11px] text-blue-900 border border-blue-200 space-y-0.5"
                        >
                          {del.reason && (
                            <div className="italic font-medium">&quot;{del.reason}&quot;</div>
                          )}
                          <div className="flex justify-between text-[#667085]">
                            <span>Hiệu lực đến:</span>
                            <span className="font-mono text-[#102D5C]">
                              {new Date(del.validUntil).toLocaleDateString("vi-VN")}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            </div>

            {/* Document Evaluation Card */}
            <div className="surface-card p-4 space-y-3">
              <div className="flex items-center gap-2 border-b border-[#E6EBF2] pb-2 text-xs font-bold uppercase tracking-wider text-[#1756A9]">
                <FileText size={15} />
                <span>Hồ sơ Chính sách Tài liệu</span>
              </div>
              <div className="space-y-1.5 text-xs text-[#475467]">
                <div className="flex justify-between">
                  <span className="text-[#667085]">Tiêu đề:</span>
                  <span className="font-semibold text-[#102D5C] max-w-xs truncate">
                    {simulationResult.documentSummary.title}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667085]">Slug:</span>
                  <span className="font-mono text-[#102D5C]">
                    {simulationResult.documentSummary.slug}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667085]">Đơn vị sở hữu:</span>
                  <span className="font-semibold text-[#102D5C]">
                    {simulationResult.documentSummary.ownerOrgUnitName ?? "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667085]">Phân loại mật:</span>
                  <span className="font-semibold text-[#102D5C]">
                    {simulationResult.documentSummary.classification}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667085]">Trạng thái:</span>
                  <span className="text-[#102D5C]">{simulationResult.documentSummary.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667085]">Loại tài liệu:</span>
                  <span className="text-[#102D5C]">
                    {simulationResult.documentSummary.documentType}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 10-Step Audit Trace Table */}
          <div className="surface-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-[#E6EBF2] bg-[#F8FAFC] px-4 py-3">
              <Layers size={16} className="text-[#1756A9]" />
              <h3 className="text-xs font-bold text-[#102D5C] uppercase tracking-wider">
                Nhật ký 10 Bước Đánh giá Quyết định (Authorization Audit Trace)
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-[#E6EBF2] bg-[#FAFCFF] text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                  <tr>
                    <th className="py-2.5 px-4 w-16">Bước</th>
                    <th className="py-2.5 px-4">Quy tắc kiểm tra</th>
                    <th className="py-2.5 px-4 w-28">Kết quả</th>
                    <th className="py-2.5 px-4">Mã lý do</th>
                    <th className="py-2.5 px-4">Chi tiết diễn giải</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F8]">
                  {simulationResult.steps.map((s) => {
                    return (
                      <tr
                        key={s.step}
                        className={cn(
                          "transition-colors",
                          s.outcome === "DENY"
                            ? "bg-red-50/50"
                            : s.outcome === "ALLOW"
                              ? "bg-emerald-50/50"
                              : "hover:bg-[#F8FAFC]"
                        )}
                      >
                        <td className="py-3 px-4 font-mono font-bold text-[#667085]">#{s.step}</td>
                        <td className="py-3 px-4 font-semibold text-[#102D5C]">{s.name}</td>
                        <td className="py-3 px-4">
                          <span
                            className={cn(
                              "inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase",
                              s.outcome === "DENY"
                                ? "bg-red-100 text-red-800"
                                : s.outcome === "ALLOW"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : s.outcome === "PASS"
                                    ? "bg-blue-100 text-[#1756A9]"
                                    : "bg-slate-100 text-slate-600"
                            )}
                          >
                            {s.outcome}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#475467]">
                          {s.reasonCode}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#475467] leading-relaxed">
                          {s.description}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
