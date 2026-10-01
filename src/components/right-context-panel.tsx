"use client";

import { BookOpenCheck, Info, ShieldCheck, X } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export function RightContextPanel({
  mobileOpen,
  onClose
}: {
  mobileOpen: boolean;
  onClose(): void;
}) {
  const reduced = useReducedMotion();
  return (
    <>
      {mobileOpen && (
        <button
          aria-label="Đóng bảng ngữ cảnh"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-[#102D5C]/30 backdrop-blur-sm xl:hidden"
        />
      )}
      <motion.aside
        initial={false}
        animate={{ x: mobileOpen ? 0 : undefined }}
        transition={reduced ? { duration: 0 } : { duration: 0.35 }}
        className={cn(
          "fixed inset-y-0 right-0 z-50 w-[min(330px,88vw)] translate-x-full overflow-y-auto overscroll-contain border-l border-[#DCE8F4] bg-white p-5 shadow-2xl xl:relative xl:z-0 xl:block xl:w-[260px] xl:translate-x-0 xl:shadow-none",
          mobileOpen && "translate-x-0"
        )}
        aria-label="Bảng ngữ cảnh"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="eyebrow">Ngữ cảnh</p>
            <h2 className="mt-1 font-semibold text-[#102D5C]">Thông tin phiên</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-slate-100 xl:hidden"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>
        <div className="mt-7 space-y-3">
          <div className="rounded-2xl border border-blue-100 bg-[#F3F8FD] p-4">
            <ShieldCheck className="text-[#18A66A]" size={20} />
            <h3 className="mt-3 text-sm font-semibold">Quyền truy cập được áp dụng</h3>
            <p className="mt-1 text-xs leading-5 text-[#65758B]">
              Nguồn sẽ được lọc theo vai trò và phòng ban trước khi AI xử lý.
            </p>
          </div>
          <div className="rounded-2xl border border-[#DCE8F4] p-4 transition hover:border-cyan-200 hover:shadow-[var(--shadow-card)]">
            <BookOpenCheck className="text-[#2588E8]" size={20} />
            <h3 className="mt-3 text-sm font-semibold">Nguồn đã phê duyệt</h3>
            <p className="mt-1 text-xs leading-5 text-[#65758B]">
              Chọn nguồn trích dẫn bên dưới câu trả lời để xem phiên bản, phân loại và trích đoạn
              được sử dụng.
            </p>
          </div>
        </div>
        <div className="mt-6 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900 xl:absolute xl:bottom-6 xl:left-6 xl:right-6">
          <Info size={16} className="mt-0.5 shrink-0" />
          AI chỉ đưa ra khuyến nghị. Tài liệu nội bộ đã phê duyệt là nguồn sự thật.
        </div>
      </motion.aside>
    </>
  );
}
