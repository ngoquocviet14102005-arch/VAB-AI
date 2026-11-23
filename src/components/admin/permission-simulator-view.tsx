"use client";

import { useState, useRef } from "react";
import type { SimulationResult } from "@/modules/admin/application/admin-service";
import { cn } from "@/lib/utils";
import { VN_TIME_ZONE } from "@/lib/date-utils";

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
  const activeRequestIdRef = useRef(0);

  const handleUserChange = (userId: string) => {
    activeRequestIdRef.current++;
    setSelectedUserId(userId);
    setSimulationResult(null);
    setErrorMsg(null);
    setIsSimulating(false);
  };

  const handleDocChange = (docId: string) => {
    activeRequestIdRef.current++;
    setSelectedDocId(docId);
    setSimulationResult(null);
    setErrorMsg(null);
    setIsSimulating(false);
  };

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId || !selectedDocId) return;

    const currentRequestId = ++activeRequestIdRef.current;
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
      if (currentRequestId !== activeRequestIdRef.current) return;
      if (!res.ok) {
        throw new Error(data.error || "Không thể thực hiện mô phỏng phân quyền.");
      }

      setSimulationResult(data.result);
    } catch (err) {
      if (currentRequestId !== activeRequestIdRef.current) return;
      setErrorMsg(err instanceof Error ? err.message : "Đã xảy ra lỗi khi mô phỏng.");
    } finally {
      if (currentRequestId === activeRequestIdRef.current) {
        setIsSimulating(false);
      }
    }
  };

  const allowed = simulationResult?.decision === "ALLOW";
  const reasonCodes = simulationResult?.reasonCodes || [];
  const steps = simulationResult?.steps || [];

  return (
    <div className="admin-view space-y-4">
      {/* Subhead */}
      <div className="admin-subhead">
        <div>
          <h2>Mô phỏng truy cập</h2>
          <p>Mô phỏng và kiểm tra quyền truy cập tài liệu theo chính sách phân quyền.</p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg text-xs bg-red-50 text-red-800 border border-red-200">
          {errorMsg}
        </div>
      )}

      {/* Simulator 2-column Grid */}
      <div className="admin-simulator">
        <form
          className="admin-surface admin-simulator-form"
          id="admin-simulator-form"
          onSubmit={handleSimulate}
        >
          <label htmlFor="admin-simulator-user-select" className="admin-field">
            <span>Người dùng</span>
            <select
              id="admin-simulator-user-select"
              value={selectedUserId}
              onChange={(e) => handleUserChange(e.target.value)}
              required
            >
              {userOptions.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
          </label>

          <label htmlFor="admin-simulator-doc-select" className="admin-field">
            <span>Tài liệu</span>
            <select
              id="admin-simulator-doc-select"
              value={selectedDocId}
              onChange={(e) => handleDocChange(e.target.value)}
              required
            >
              {documentOptions.map((d) => (
                <option key={d.id} value={d.id}>
                  [{d.classification}] {d.title}
                </option>
              ))}
            </select>
          </label>

          <button
            className="admin-button primary"
            type="submit"
            disabled={isSimulating}
          >
            {isSimulating ? "Đang kiểm tra..." : "Kiểm tra truy cập"}
          </button>

          <p className="admin-note">
            Kết quả đánh giá dựa trên bộ quy tắc phân quyền: Mức độ mật, Phạm vi đơn vị, Vai trò chức
            năng và Nhóm giới hạn. Động cơ phân quyền áp dụng 100% thuật toán runtime.
          </p>
        </form>

        <section
          className="admin-surface admin-simulator-result"
          id="admin-simulator-result"
          aria-live="polite"
        >
          {!simulationResult ? (
            <div className="admin-result-empty">
              <svg
                className="admin-nav-icon mx-auto"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                fill="none"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
                />
              </svg>
              <h3>Kiểm tra trước khi cấp quyền</h3>
              <p>Chọn người dùng và tài liệu để xem những điều kiện đáp ứng hoặc còn thiếu.</p>
            </div>
          ) : (
            <div>
              <header
                className={cn("admin-verdict", !allowed && "denied")}
                data-testid="simulation-decision-hero"
              >
                <span aria-hidden="true">{allowed ? "✓" : "×"}</span>
                <div>
                  <h3>{allowed ? "Được phép truy cập" : "Chưa được phép truy cập"}</h3>
                  <p>
                    {simulationResult.userSummary?.name || "Người dùng"} · {reasonCodes.join(", ") || "Kết quả đánh giá"}
                  </p>
                </div>
              </header>

              {allowed && simulationResult.decisionDependsOnDelegation && (
                <div
                  data-testid="simulation-delegation-dependency"
                  className="rounded-lg p-3 text-xs bg-amber-50 text-amber-900 border border-amber-200 mt-3 space-y-1"
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    <span aria-hidden="true">ℹ</span>
                    <span>Quyết định này phụ thuộc vào ủy quyền đang hiệu lực.</span>
                  </div>
                  {simulationResult.activeDelegations && simulationResult.activeDelegations.length > 0 && (
                    <div className="text-[11px] text-amber-800 pt-1 border-t border-amber-200/60 mt-1">
                      <span>Ủy quyền áp dụng ({simulationResult.activeDelegations.length}):</span>
                      {simulationResult.activeDelegations.map((del) => (
                        <div key={del.id} className="mt-0.5">
                          {del.reason ? `"${del.reason}"` : "Ủy quyền tạm thời"} (Hết hạn:{" "}
                          {new Date(del.validUntil).toLocaleDateString("vi-VN", VN_TIME_ZONE)})
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <ol className="admin-steps">
                {steps.map((step, idx) => {
                  const isPass = step.outcome === "PASS" || step.outcome === "ALLOW";
                  const isDeny = step.outcome === "DENY";
                  const statusLabel = isPass ? "Đáp ứng" : isDeny ? "Chưa đáp ứng" : "Bỏ qua";
                  const icon = isPass ? "✓" : isDeny ? "×" : "—";
                  return (
                    <li key={`${step.step}-${step.name}-${idx}`} className={isDeny ? "failed" : ""}>
                      <span aria-hidden="true">{icon}</span>
                      <div>
                        <strong>
                          {statusLabel}: {step.name}
                        </strong>
                        {step.description && <small>{step.description}</small>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
