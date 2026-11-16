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

  if (sent) return <p className="px-1 text-[11px] text-[var(--muted)]">Đã ghi nhận phản hồi.</p>;

  return (
    <div
      className="relative"
      role="group"
      aria-label="Phản hồi về câu trả lời"
      onKeyDown={(event) => {
        if (event.key === "Escape" && expanded) {
          event.stopPropagation();
          setExpanded(false);
        }
      }}
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="min-h-[28px] min-w-[28px] rounded-md p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--surface-soft)] hover:text-[var(--blue)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50"
          aria-label="Câu trả lời hữu ích"
          disabled={submitting}
          onClick={() => void submit("HELPFUL")}
        >
          <ThumbsUp size={15} />
        </button>
        <button
          type="button"
          className="min-h-[28px] min-w-[28px] rounded-md p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--error-bg)] hover:text-[var(--error)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50"
          aria-label="Câu trả lời chưa hữu ích"
          aria-expanded={expanded}
          disabled={submitting}
          onClick={() => setExpanded((value) => !value)}
        >
          <ThumbsDown size={15} />
        </button>
      </div>

      {expanded && (
        <div className="absolute bottom-full left-0 z-20 mb-2 w-[min(32rem,calc(100vw-2rem))] rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 shadow-lg">
          <p className="text-sm font-medium text-[var(--ink)]">Điều gì chưa ổn?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {negativeCategories.map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={
                  "min-h-[28px] rounded-lg border px-2.5 py-1.5 text-xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] " +
                  (category === value
                    ? "border-[var(--blue)] bg-[var(--surface-soft)] text-[var(--blue)] font-medium"
                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--surface-soft)]")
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
            className="mt-2 min-h-20 w-full resize-y rounded-lg border border-[var(--input-line)] bg-[var(--surface)] text-[var(--ink)] p-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] placeholder:text-[var(--muted)]"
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
