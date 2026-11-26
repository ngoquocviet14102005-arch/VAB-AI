import { CheckCircle2, CircleAlert, FileText } from "lucide-react";
import type { AssistantResponse } from "@/modules/conversations/application/response";
import type { Source } from "@/modules/rag/application/answer";
import { formatMessageTime } from "@/lib/date-utils";
import { AIOrb } from "./ai-orb";

const SAMPLE_PREFIX = /^\[Mẫu VAB\]\s*/;

export function AssistantResponseView({
  response,
  sources = [],
  createdAt,
  onSource
}: {
  response: AssistantResponse;
  sources?: Source[];
  createdAt?: string | Date;
  onSource?: (source: Source) => void;
}) {
  const timeStr = createdAt ? formatMessageTime(createdAt) : "";

  if (response.kind === "CHAT") {
    return (
      <div data-testid="chat-response">
        <div className="mb-2 flex items-center gap-2">
          <AIOrb state="success" size="sm" className="h-6 w-6 shadow-none" />
          <span className="text-xs font-semibold text-[var(--ink)]">Trợ lý VAB</span>
          {timeStr && (
            <span data-testid="message-timestamp" className="text-[11px] text-[var(--muted)]">
              {timeStr}
            </span>
          )}
        </div>
        <p className="whitespace-pre-wrap font-chat-reading text-[16px] leading-[1.6] text-[var(--ink)] break-words">
          {response.text}
        </p>
        {response.notice && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--muted)]">
            <span aria-hidden="true" className="text-[var(--subtle)]">
              ⓘ
            </span>
            <span>{response.notice}</span>
          </p>
        )}
      </div>
    );
  }

  if (response.groundingStatus === "INSUFFICIENT") {
    return (
      <div data-testid="grounded-insufficient" data-grounding-status="INSUFFICIENT">
        <div className="mb-2 flex items-center gap-2">
          <AIOrb state="success" size="sm" className="h-6 w-6 shadow-none" />
          <span className="text-xs font-semibold text-[var(--ink)]">Trợ lý VAB</span>
          {timeStr && (
            <span data-testid="message-timestamp" className="text-[11px] text-[var(--muted)]">
              {timeStr}
            </span>
          )}
        </div>
        <p className="whitespace-pre-wrap font-chat-reading text-[16px] leading-[1.6] text-[var(--ink)] break-words">
          {response.text}
        </p>
        {response.warnings && response.warnings.length > 0 && (
          <ul className="mt-2.5 space-y-1 text-xs text-amber-900 dark:text-amber-200">
            {response.warnings.map((warning, index) => (
              <li key={index} className="flex gap-2">
                <CircleAlert
                  size={14}
                  className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
                />
                <span>{warning}</span>
              </li>
            ))}
          </ul>
        )}
        <div
          className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300"
          data-testid="grounding"
          data-grounding-status="INSUFFICIENT"
        >
          <CircleAlert size={13} aria-hidden="true" />
          <span>Chưa đủ nguồn nội bộ để xác minh</span>
        </div>
        {response.escalation && (
          <p className="mt-3 text-xs leading-5 text-[var(--muted)]">{response.escalation}</p>
        )}
      </div>
    );
  }

  const compact = response.presentation === "COMPACT";
  // One chip per document: several cited chunks of the same document read as noise.
  const chips = sources.filter(
    (source, index) =>
      sources.findIndex((other) => other.documentVersionId === source.documentVersionId) === index
  );
  const notes = [...(response.missingInformation ?? []), ...(response.warnings ?? [])];
  const groundingLabel =
    response.groundingStatus === "STRONG" ? "Đã đối chiếu nguồn nội bộ" : "Đã đối chiếu một phần";

  return (
    <div data-testid={compact ? "grounded-compact" : "grounded-detailed"}>
      {/* Assistant Header */}
      <div className="mb-2 flex items-center gap-2">
        <AIOrb state="success" size="sm" className="h-6 w-6 shadow-none" />
        <span className="text-xs font-semibold text-[var(--ink)]">Trợ lý VAB</span>
        {timeStr && (
          <span data-testid="message-timestamp" className="text-[11px] text-[var(--muted)]">
            {timeStr}
          </span>
        )}
      </div>

      {/* Main Text */}
      <div className="whitespace-pre-wrap font-chat-reading text-[16px] leading-[1.6] text-[var(--ink)] break-words">
        {response.text}
      </div>

      {/* Recommended Handling / Steps */}
      {response.recommendedHandling && response.recommendedHandling.length > 0 && (
        <div className="mt-3 space-y-2">
          {response.recommendedHandling.map((item, index) => (
            <div
              key={index}
              className="font-chat-reading text-[16px] leading-[1.6] text-[var(--ink)] break-words"
            >
              <span className="font-semibold text-[var(--blue)]">{index + 1}. </span>
              <span className="whitespace-pre-wrap">{item.text}</span>
            </div>
          ))}
        </div>
      )}

      {/* Secondary grounding status */}
      <div
        className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
        data-testid="grounding"
        data-grounding-status={response.groundingStatus}
      >
        <CheckCircle2 size={13} aria-hidden="true" />
        <span>{groundingLabel}</span>
      </div>

      {/* Citations Chips */}
      {chips.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-[11px] font-medium text-[var(--muted)]">Nguồn trích dẫn</p>
          <div className="flex flex-wrap gap-2">
            {chips.map((source) => {
              const rawTitle = source.label ?? source.title ?? "Nguồn tài liệu";
              const sample = SAMPLE_PREFIX.test(rawTitle);
              const fullTitle = rawTitle.replace(SAMPLE_PREFIX, "");
              return (
                <button
                  key={source.id}
                  type="button"
                  title={fullTitle}
                  aria-label={`Xem nguồn: ${fullTitle}`}
                  className="source-chip group inline-flex min-h-[34px] max-w-[280px] sm:max-w-[360px] items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-left text-xs font-medium text-[var(--blue)] transition-colors hover:border-[var(--blue)] hover:bg-[var(--surface-soft)] focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus)]"
                  onClick={() => onSource?.(source)}
                  data-testid="citation"
                  data-citation-id={source.citationId}
                >
                  <FileText size={14} className="shrink-0 text-[var(--blue)]" aria-hidden="true" />
                  <span className="truncate">{fullTitle}</span>
                  {sample && (
                    <span
                      className="shrink-0 rounded bg-amber-100 px-1 py-px text-[10px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                      title="Tài liệu mẫu cho bản dùng thử, không phải quy định chính thức"
                    >
                      Mẫu
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Warnings & Missing Info: secondary, collapsed by default */}
      {notes.length > 0 && (
        <details className="group mt-3 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-2 dark:border-amber-900/60 dark:bg-amber-950/40">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs font-semibold text-amber-950 dark:text-amber-200">
            <CircleAlert size={14} className="text-amber-600 dark:text-amber-400" />
            Lưu ý ({notes.length})
          </summary>
          <ul className="mt-1 space-y-0.5 text-xs text-amber-900 dark:text-amber-300">
            {notes.map((text, index) => (
              <li key={index}>• {text}</li>
            ))}
          </ul>
        </details>
      )}

      {/* Conflict State */}
      {response.conflictState?.detected && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          Phát hiện hướng dẫn mâu thuẫn · {response.conflictState.reason}
        </p>
      )}

      {/* Escalation */}
      {response.escalation && (
        <div className="mt-3 rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] p-2.5">
          <p className="text-xs font-semibold text-[var(--ink)]">Cần xác minh thêm</p>
          <p className="mt-0.5 text-xs text-[var(--muted)]">{response.escalation}</p>
        </div>
      )}
    </div>
  );
}
