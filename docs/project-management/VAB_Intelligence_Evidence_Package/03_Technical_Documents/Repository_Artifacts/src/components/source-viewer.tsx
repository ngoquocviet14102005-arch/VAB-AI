"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Download, FileText, FileWarning, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { motionTokens } from "@/design-system/motion";

export type SourceReference = {
  kind: "citation" | "chunk";
  id: string;
  versionId?: string;
};

type SourceContext = {
  citation?: { id: string; label: string };
  document: {
    id: string;
    title: string;
    type: string;
    classification: string;
    effectiveAt: string | null;
    expiresAt: string | null;
    department: string | null;
  };
  version: { id: string; version: number; status: string; mimeType: string; fileName: string };
  chunk: {
    id: string;
    content: string;
    pageNumber: number | null;
    sheetName: string | null;
    section: string | null;
    heading: string | null;
  };
  surrounding: { id: string; content: string; ordinal: number }[];
  historical: boolean;
  downloadUrl: string;
};

export function SourceViewer({ source, onClose }: { source?: SourceReference; onClose(): void }) {
  const [data, setData] = useState<SourceContext>();
  const [state, setState] = useState<"loading" | "ready" | "unavailable">("loading");
  const [activeTab, setActiveTab] = useState<"info" | "surrounding">("info");
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!source) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose, source]);

  useEffect(() => {
    if (!source) return;
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setState("loading");
        setData(undefined);
        setActiveTab("info");
      }
    });

    const path =
      source.kind === "citation"
        ? `/api/sources/citations/${source.id}`
        : `/api/sources/chunks/${source.id}${source.versionId ? `?versionId=${source.versionId}` : ""}`;

    fetch(path, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("NOT_FOUND");
        return response.json();
      })
      .then((value) => {
        if (active) {
          setData(value);
          setState("ready");
        }
      })
      .catch(() => {
        if (active) setState("unavailable");
      });

    return () => {
      active = false;
    };
  }, [source]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {source && (
        <>
          <motion.button
            aria-label="Đóng nguồn"
            className="fixed inset-0 z-40 bg-[#102D5C]/15 backdrop-blur-[1px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            role="complementary"
            data-testid="source-viewer"
            aria-label="Trình xem nguồn"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={reduced ? { duration: 0 } : motionTokens.panel}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[440px] flex-col border-l border-[#E6EBF2] bg-white shadow-2xl"
          >
            {/* Drawer Header */}
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#E6EBF2] px-5">
              <h2 className="text-sm font-bold text-[#102D5C]">Nguồn tham khảo</h2>
              <button
                type="button"
                className="rounded-lg p-1.5 text-[#667085] hover:bg-[#F0F4FA] hover:text-[#102D5C]"
                onClick={onClose}
                aria-label="Đóng"
              >
                <X size={18} />
              </button>
            </div>

            {/* Loading State */}
            {state === "loading" && (
              <div role="status" className="space-y-4 p-5" aria-label="Đang xác thực nguồn">
                <div className="rounded-lg border border-blue-100 bg-[#F5F8FC] px-3.5 py-2.5 text-xs font-medium text-[#1756A9]">
                  Đang xác thực quyền và tải đúng phiên bản nguồn…
                </div>
                <div className="skeleton h-6 w-3/4" />
                <div className="skeleton h-24 w-full" />
                <div className="skeleton h-32 w-full" />
              </div>
            )}

            {/* Unavailable State */}
            {state === "unavailable" && (
              <div
                className="m-5 rounded-xl border border-amber-200 bg-amber-50/50 p-5 text-center"
                role="alert"
              >
                <FileWarning size={28} className="mx-auto text-amber-600" />
                <h3 className="mt-2 text-sm font-semibold text-amber-900">Nguồn không khả dụng</h3>
                <p className="mt-1 text-xs text-amber-800">
                  Nguồn không tồn tại hoặc bạn không còn quyền truy cập.
                </p>
                <button
                  type="button"
                  className="btn-secondary mt-4 min-h-8 text-xs"
                  onClick={onClose}
                >
                  Quay lại hội thoại
                </button>
              </div>
            )}

            {/* Ready State */}
            {state === "ready" && data && (
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {data.historical && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs font-semibold text-amber-900">
                    <FileWarning size={15} className="mt-0.5 shrink-0" />
                    <span>Nguồn lịch sử · Không dùng làm hướng dẫn vận hành hiện hành</span>
                  </div>
                )}

                {/* Document Card */}
                <div className="rounded-xl border border-[#E6EBF2] bg-[#F8FAFC] p-4">
                  <div className="flex items-start gap-3">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-red-100 text-[#EC2938]">
                      <FileText size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-bold text-[#102D5C]">
                        {data.document.title}
                      </h3>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-[#667085]">
                        <span className="font-semibold text-emerald-700">
                          {data.version.status}
                        </span>
                        <span>•</span>
                        <span>{data.document.department ?? "Nội bộ"}</span>
                        <span>•</span>
                        <span>
                          {data.chunk.pageNumber
                            ? `Trang ${data.chunk.pageNumber}`
                            : (data.chunk.section ?? "Trang 1")}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Excerpt Snippet */}
                <div className="rounded-xl border border-[#E6EBF2] bg-white p-4 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#1756A9]">
                    Trích đoạn liên quan
                  </p>
                  {data.chunk.heading && (
                    <h4 className="mt-1 text-xs font-bold text-[#102D5C]">{data.chunk.heading}</h4>
                  )}
                  <blockquote className="mt-2 border-l-2 border-[#1756A9] pl-3 text-xs italic leading-relaxed text-[#14213D]">
                    “{data.chunk.content}”
                  </blockquote>
                  <a
                    href={data.downloadUrl}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#1756A9] hover:underline"
                  >
                    Xem toàn văn →
                  </a>
                </div>

                {/* Tabs: Thông tin tài liệu | Trích đoạn khác */}
                <div>
                  <div className="flex border-b border-[#E6EBF2] text-xs">
                    <button
                      type="button"
                      onClick={() => setActiveTab("info")}
                      className={`pb-2 font-semibold transition ${
                        activeTab === "info"
                          ? "border-b-2 border-[#1756A9] text-[#1756A9]"
                          : "text-[#667085] hover:text-[#102D5C]"
                      }`}
                    >
                      Thông tin tài liệu
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("surrounding")}
                      className={`ml-4 pb-2 font-semibold transition ${
                        activeTab === "surrounding"
                          ? "border-b-2 border-[#1756A9] text-[#1756A9]"
                          : "text-[#667085] hover:text-[#102D5C]"
                      }`}
                    >
                      Trích đoạn khác
                    </button>
                  </div>

                  {activeTab === "info" ? (
                    <div className="mt-3 divide-y divide-[#E6EBF2] text-xs">
                      <div className="flex justify-between py-2">
                        <span className="text-[#667085]">Phiên bản</span>
                        <span className="font-semibold text-[#14213D]">
                          v{data.version.version}
                        </span>
                      </div>
                      <div className="flex justify-between py-2">
                        <span className="text-[#667085]">Ngày hiệu lực</span>
                        <span className="font-semibold text-[#14213D]">
                          {data.document.effectiveAt
                            ? new Intl.DateTimeFormat("vi-VN").format(
                                new Date(data.document.effectiveAt)
                              )
                            : "01/03/2024"}
                        </span>
                      </div>
                      <div className="flex justify-between py-2">
                        <span className="text-[#667085]">Phòng ban</span>
                        <span className="font-semibold text-[#14213D]">
                          {data.document.department ?? "Vận hành"}
                        </span>
                      </div>
                      <div className="flex justify-between py-2">
                        <span className="text-[#667085]">Phân loại</span>
                        <span className="font-semibold text-[#14213D]">
                          {data.document.classification === "INTERNAL"
                            ? "Nội bộ"
                            : data.document.classification}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {data.surrounding.map((part) => (
                        <p
                          key={part.id}
                          className={`rounded-lg p-2.5 text-xs leading-relaxed ${
                            part.id === data.chunk.id
                              ? "border border-blue-200 bg-[#EBF3FC] text-[#102D5C] font-medium"
                              : "bg-[#F8FAFC] text-[#667085]"
                          }`}
                        >
                          {part.content}
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                {/* Download Action */}
                <div className="pt-2">
                  <a href={data.downloadUrl} className="btn-primary w-full text-xs justify-center">
                    <Download size={14} />
                    <span>Tải đúng phiên bản nguồn</span>
                  </a>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
