"use client";
import { useState } from "react";
export function EmbeddingDiagnostics() {
  const [rows, setRows] = useState<{ status: string; count: number }[]>([]);
  const [message, setMessage] = useState("");
  const [busyAction, setBusyAction] = useState<"check" | "process" | null>(null);
  async function load(run = false) {
    setBusyAction(run ? "process" : "check");
    setMessage(run ? "Đang xử lý dữ liệu nhúng…" : "Đang kiểm tra trạng thái…");
    try {
      if (run) {
        const response = await fetch("/api/admin/embeddings", { method: "POST" });
        if (!response.ok) throw new Error();
        const result = await response.json();
        setMessage(
          `Ready: ${result.ready}; unchanged: ${result.skipped}; failed: ${result.failed}`
        );
      }
      const response = await fetch("/api/admin/embeddings");
      if (!response.ok) throw new Error();
      const nextRows = await response.json();
      setRows(nextRows);
      if (!run) setMessage(`Đã tải trạng thái của ${nextRows.length} nhóm dữ liệu nhúng.`);
    } catch {
      setMessage("Không tải được trạng thái embedding.");
    } finally {
      setBusyAction(null);
    }
  }
  return (
    <section className="surface-panel mt-6 p-5">
      <p className="eyebrow">Vận hành kho tri thức</p>
      <h2 className="mt-1 font-semibold text-[#102D5C]">Trạng thái dữ liệu nhúng</h2>
      <div className="my-3 flex gap-3">
        <button disabled={busyAction !== null} onClick={() => load()} className="btn-secondary">
          {busyAction === "check" ? "Đang kiểm tra…" : "Kiểm tra trạng thái"}
        </button>
        <button disabled={busyAction !== null} onClick={() => load(true)} className="btn-primary">
          {busyAction === "process" ? "Đang xử lý…" : "Xử lý tối đa 50 đoạn đủ điều kiện"}
        </button>
      </div>
      <p role="status" className="text-sm text-[#65758B]">
        {message}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {rows.map((r) => (
          <p key={r.status} className="status-pill bg-blue-50 text-blue-800">
            {r.status}: {r.count}
          </p>
        ))}
      </div>
    </section>
  );
}
