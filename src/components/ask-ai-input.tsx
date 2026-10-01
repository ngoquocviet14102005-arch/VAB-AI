"use client";

import { ArrowUp, Paperclip, ShieldCheck } from "lucide-react";
import { useState } from "react";

export function AskAIInput() {
  const [value, setValue] = useState("");
  return (
    <div className="angular-cut relative overflow-hidden rounded-2xl border border-[#CFE0F2] bg-white p-2 shadow-[var(--shadow-soft)] focus-within:border-[#2588E8] focus-within:ring-4 focus-within:ring-[#2588E8]/10">
      <div className="absolute inset-x-0 top-0 h-[3px] bg-[var(--signature-gradient)]" />
      <label htmlFor="ask-ai" className="sr-only">
        Hỏi VAB Intelligence
      </label>
      <textarea
        id="ask-ai"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        rows={3}
        placeholder="Hỏi về quy trình, chính sách hoặc tình huống nghiệp vụ..."
        className="w-full resize-none border-0 bg-transparent px-4 pb-2 pt-4 text-[16px] leading-7 outline-none placeholder:text-[#8796A9]"
      />
      <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-2 pt-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Đính kèm tệp (sắp ra mắt)"
            className="rounded-lg p-2 text-[#65758B] transition hover:bg-[#F3F8FD] hover:text-[#1756A9]"
          >
            <Paperclip size={19} />
          </button>
          <span className="hidden items-center gap-1.5 text-xs text-[#65758B] sm:flex">
            <ShieldCheck size={14} className="text-[#18A66A]" /> Nguồn nội bộ được kiểm soát
          </span>
        </div>
        <button
          type="button"
          aria-label="Gửi câu hỏi"
          disabled={!value.trim()}
          onClick={() => setValue("")}
          className="rounded-xl bg-[#102D5C] p-2.5 text-white transition hover:bg-[#1756A9] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ArrowUp size={19} />
        </button>
      </div>
    </div>
  );
}
