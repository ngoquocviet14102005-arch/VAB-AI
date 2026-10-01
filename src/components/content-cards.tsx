import { ArrowUpRight, BookOpenText, Clock3 } from "lucide-react";

export function SourceCard({
  title = "Quy trình vận hành · placeholder",
  meta = "Nguồn đã phê duyệt"
}: {
  title?: string;
  meta?: string;
}) {
  return (
    <article className="rounded-xl border border-[#DCE8F4] bg-white p-4">
      <div className="flex items-start justify-between">
        <BookOpenText className="text-[#2588E8]" size={18} />
        <ArrowUpRight className="text-[#8796A9]" size={16} />
      </div>
      <h3 className="mt-4 text-sm font-semibold">{title}</h3>
      <p className="mt-1 text-xs text-[#65758B]">{meta}</p>
    </article>
  );
}
export function CaseCard({
  reference = "CASE-0000",
  title = "Chưa có tình huống được giao",
  status = "Trống"
}: {
  reference?: string;
  title?: string;
  status?: string;
}) {
  return (
    <article className="rounded-xl border border-[#DCE8F4] bg-white p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#1756A9]">{reference}</span>
        <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] text-[#65758B]">
          {status}
        </span>
      </div>
      <h3 className="mt-3 text-sm font-semibold">{title}</h3>
      <p className="mt-2 flex items-center gap-1 text-xs text-[#8796A9]">
        <Clock3 size={12} /> Chưa cập nhật
      </p>
    </article>
  );
}
