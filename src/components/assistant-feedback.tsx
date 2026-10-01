"use client";

import { useState } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";

const negativeCategories = [
  ["WRONG_SOURCE", "Sai nguồn trích dẫn"],
  ["OUTDATED", "Thông tin đã cũ"],
  ["INCOMPLETE", "Chưa đầy đủ"],
  ["REPORT_ISSUE", "Vấn đề khác"]
] as const;

export function AssistantFeedback({
  sent,
  onSubmit
}: {
  sent: boolean;
  onSubmit: (category: string, comment?: string) => Promise<void>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [category, setCategory] = useState<string>("INCOMPLETE");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(selectedCategory: string, detail?: string) {
    setSubmitting(true);
    try {
      await onSubmit(selectedCategory, detail?.trim() || undefined);
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) return <p className="px-1 text-[11px] text-[#667085]">Đã ghi nhận phản hồi.</p>;

  return (
    <div className="relative" aria-label="Phản hồi về câu trả lời">
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="rounded-md p-1.5 text-[#7C8B9D] transition-colors hover:bg-[#EAF4FF] hover:text-[#1756A9] disabled:opacity-50"
          aria-label="Câu trả lời hữu ích"
          disabled={submitting}
          onClick={() => void submit("HELPFUL")}
        >
          <ThumbsUp size={15} />
        </button>
        <button
          type="button"
          className="rounded-md p-1.5 text-[#7C8B9D] transition-colors hover:bg-[#FFF1F1] hover:text-[#B42318] disabled:opacity-50"
          aria-label="Câu trả lời chưa hữu ích"
          aria-expanded={expanded}
          disabled={submitting}
          onClick={() => setExpanded((value) => !value)}
        >
          <ThumbsDown size={15} />
        </button>
      </div>

      {expanded && (
        <div className="absolute bottom-full left-0 z-20 mb-2 w-[min(32rem,calc(100vw-2rem))] rounded-xl border border-[#DCE8F4] bg-white p-3 shadow-lg">
          <p className="text-sm font-medium text-[#102D5C]">Điều gì chưa ổn?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {negativeCategories.map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={
                  "rounded-lg border px-2.5 py-1.5 text-xs transition " +
                  (category === value
                    ? "border-[#1756A9] bg-[#EAF4FF] text-[#1756A9]"
                    : "border-[#CFE0F2] bg-white text-[#52647A] hover:bg-[#EAF4FF]")
                }
                aria-pressed={category === value}
                onClick={() => setCategory(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <textarea
            aria-label="Nhận xét thêm"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            className="mt-2 min-h-20 w-full resize-y rounded-lg border border-[#CFE0F2] bg-white p-2 text-sm"
            placeholder="Nhận xét thêm (không bắt buộc)"
          />
          <button
            type="button"
            className="btn-secondary mt-2 min-h-9 text-xs"
            disabled={submitting}
            onClick={() => void submit(category, comment)}
          >
            Gửi phản hồi
          </button>
        </div>
      )}
    </div>
  );
}
