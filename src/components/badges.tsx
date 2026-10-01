import { Shield, Circle } from "lucide-react";
import type { DocumentStatus, SecurityClassification } from "@/modules/documents/domain/governance";

const classificationStyle: Record<SecurityClassification, string> = {
  PUBLIC: "bg-emerald-50 text-emerald-800 border border-emerald-200/60",
  INTERNAL: "bg-blue-50 text-blue-800 border border-blue-200/60",
  CONFIDENTIAL: "bg-amber-50 text-amber-800 border border-amber-200/60",
  RESTRICTED: "bg-red-50 text-red-800 border border-red-200/60"
};

const statusStyle: Record<DocumentStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700 border border-slate-200/60",
  ACTIVE: "bg-emerald-50 text-emerald-800 border border-emerald-200/60",
  SUPERSEDED: "bg-amber-50 text-amber-800 border border-amber-200/60",
  EXPIRED: "bg-slate-100 text-slate-700 border border-slate-200/60",
  ARCHIVED: "bg-slate-100 text-slate-600 border border-slate-200/60"
};

const classificationLabel: Record<SecurityClassification, string> = {
  PUBLIC: "Công khai",
  INTERNAL: "Nội bộ",
  CONFIDENTIAL: "Mật",
  RESTRICTED: "Hạn chế"
};

const statusLabel: Record<DocumentStatus, string> = {
  DRAFT: "Bản nháp",
  ACTIVE: "Đang hiệu lực",
  SUPERSEDED: "Đã thay thế",
  EXPIRED: "Hết hiệu lực",
  ARCHIVED: "Đã lưu trữ"
};

export function ClassificationBadge({ value }: { value: SecurityClassification }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${classificationStyle[value]}`}
    >
      <Shield size={11} aria-hidden />
      <span>{classificationLabel[value]}</span>
    </span>
  );
}

export function StatusBadge({ value }: { value: DocumentStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusStyle[value]}`}
    >
      <Circle size={6} fill="currentColor" aria-hidden />
      <span>{statusLabel[value]}</span>
    </span>
  );
}
