"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUp,
  BriefcaseBusiness,
  Check,
  Copy,
  MoreHorizontal,
  Paperclip,
  Sparkles,
  Square
} from "lucide-react";
import {
  AssistantIcon,
  ProcedureIcon,
  SummaryIcon,
  CaseAnalysisIcon,
  CompareIcon
} from "@/components/icons/v-line-icons";
import { AIOrb } from "./ai-orb";
import type { Source } from "@/modules/rag/application/answer";
import type { AssistantResponse } from "@/modules/conversations/application/response";
import { SourceViewer, type SourceReference } from "./source-viewer";
import { AssistantResponseView } from "./assistant-response";
import { AssistantFeedback } from "./assistant-feedback";
import { formatMessageTime } from "@/lib/date-utils";
import { useMotionPreference } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

type Conversation = { id: string; title: string; status: string; updatedAt?: string };
type ChatMessage = {
  id: string;
  role: string;
  content: string;
  status: string;
  createdAt?: string | Date;
  response?: AssistantResponse;
  sources?: Source[];
  attachments?: { id: string; fileName: string; extractionStatus: string }[];
};

const processingInfo: Record<
  string,
  { label: string; state: "thinking" | "grounding" | "streaming" }
> = {
  "Understanding input": { label: "Đang xử lý…", state: "thinking" },
  "Responding naturally": { label: "Đang soạn câu trả lời…", state: "streaming" },
  "Checking permissions": { label: "Đang tìm và đối chiếu nguồn…", state: "grounding" },
  "Searching approved knowledge": { label: "Đang tìm và đối chiếu nguồn…", state: "grounding" },
  "Cross-checking policies": { label: "Đang tìm và đối chiếu nguồn…", state: "grounding" },
  "Preparing guidance": { label: "Đang chuẩn bị hướng dẫn…", state: "grounding" },
  "Generating answer": { label: "Đang nhận và kiểm tra câu trả lời…", state: "streaming" },
  "Analyzing attachment": { label: "Đang phân tích tệp đính kèm…", state: "thinking" }
};

const ACTION_CARDS = [
  {
    id: "procedure",
    title: "Tra cứu quy trình",
    desc: "Tìm căn cứ cho công việc",
    sampleQuery: "Tra quy trình xác minh danh tính khách hàng",
    Icon: ProcedureIcon
  },
  {
    id: "summary",
    title: "Tóm tắt tài liệu",
    desc: "Nắm nhanh nội dung chính",
    sampleQuery: "Tôi muốn tóm tắt nội dung một tài liệu",
    Icon: SummaryIcon
  },
  {
    id: "case",
    title: "Phân tích tình huống",
    desc: "Xác định bước tiếp theo",
    sampleQuery: "Tôi muốn phân tích một tình huống nghiệp vụ",
    Icon: CaseAnalysisIcon
  },
  {
    id: "compare",
    title: "So sánh văn bản",
    desc: "Đối chiếu điểm khác biệt",
    sampleQuery: "Tôi muốn so sánh hai văn bản",
    Icon: CompareIcon
  }
];

async function api(path: string, method = "GET", body?: unknown) {
  const response = await fetch(path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  if (!response.ok) throw new Error("Yêu cầu chưa thành công. Vui lòng thử lại.");
  return response.json();
}

export function ChatWorkspace({
  firstName = "bạn",
  showWelcome = false
}: {
  firstName?: string;
  showWelcome?: boolean;
} = {}) {
  void firstName;
  void showWelcome;
  const router = useRouter();
  const searchParams = useSearchParams();
  const conversationIdParam = searchParams.get("conversation");
  const { isReducedMotion } = useMotionPreference();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [current, setCurrent] = useState<string>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [source, setSource] = useState<SourceReference>();
  const [caseDraft, setCaseDraft] = useState<{
    title: string;
    description: string;
    selectedMessageIds: string[];
  }>();
  const [attachments, setAttachments] = useState<
    { id: string; fileName: string; extractionStatus: string }[]
  >([]);
  const [feedbackSent, setFeedbackSent] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const abort = useRef<AbortController | null>(null);
  const currentRef = useRef<string | undefined>(current);
  const prevParamRef = useRef<string | null>(conversationIdParam);
  const shouldAutoScrollRef = useRef(true);
  const caseModalRef = useRef<HTMLFormElement>(null);
  const caseOpenerRef = useRef<HTMLElement | null>(null);
  const caseTitleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    currentRef.current = current;
  }, [current]);

  async function refresh() {
    try {
      const list = await api("/api/conversations");
      setConversations(Array.isArray(list) ? list : []);
      window.dispatchEvent(new CustomEvent("app:conversations-updated"));
    } catch {}
  }

  async function open(id: string) {
    if (!id) return;
    setLoadingConversation(true);
    setError("");
    try {
      const data = await api("/api/conversations/" + id);
      setCurrent(id);
      setMessages(Array.isArray(data) ? data : []);
      setSource(undefined);
      setAttachments([]);
      setError("");
    } catch (e) {
      setCurrent(undefined);
      setMessages([]);
      setError(
        (e as Error).message || "Không thể mở cuộc hội thoại hoặc bạn không có quyền truy cập."
      );
    } finally {
      setLoadingConversation(false);
    }
  }

  // React to searchParam changes (/app?conversation=<id> or /app)
  useEffect(() => {
    let ignore = false;
    const prevParam = prevParamRef.current;
    prevParamRef.current = conversationIdParam;

    if (conversationIdParam) {
      if (conversationIdParam !== currentRef.current) {
        queueMicrotask(() => {
          if (!ignore) {
            setLoadingConversation(true);
            setError("");
          }
        });
        api("/api/conversations/" + conversationIdParam)
          .then((data) => {
            if (!ignore) {
              setCurrent(conversationIdParam);
              setMessages(Array.isArray(data) ? data : []);
              setSource(undefined);
              setAttachments([]);
              setError("");
            }
          })
          .catch((e: unknown) => {
            if (!ignore) {
              setCurrent(undefined);
              setMessages([]);
              setError(
                (e as Error).message ||
                  "Không thể mở cuộc hội thoại hoặc bạn không có quyền truy cập."
              );
            }
          })
          .finally(() => {
            if (!ignore) setLoadingConversation(false);
          });
      }
    } else if (prevParam !== null) {
      queueMicrotask(() => {
        if (!ignore) {
          setCurrent(undefined);
          setMessages([]);
          setSource(undefined);
          setAttachments([]);
          setError("");
          setQuery("");
        }
      });
    }
    return () => {
      ignore = true;
    };
  }, [conversationIdParam]);

  useEffect(() => {
    let active = true;
    api("/api/conversations")
      .then((data) => {
        if (active && Array.isArray(data)) {
          setConversations(data);
        }
      })
      .catch(() => {
        if (active) setError("Không tải được lịch sử.");
      });

    const handleOpenCustom = (e: Event) => {
      const id = (e as CustomEvent).detail;
      if (id) void open(id);
    };
    const handleNewConversation = () => {
      setCurrent(undefined);
      setMessages([]);
      setSource(undefined);
      setAttachments([]);
      setError("");
      setQuery("");
      if (composerRef.current) {
        composerRef.current.style.height = "36px";
        composerRef.current.style.overflowY = "hidden";
      }
      prevParamRef.current = null;
    };
    window.addEventListener("app:open-conversation", handleOpenCustom);
    window.addEventListener("app:new-conversation", handleNewConversation);

    return () => {
      active = false;
      window.removeEventListener("app:open-conversation", handleOpenCustom);
      window.removeEventListener("app:new-conversation", handleNewConversation);
      abort.current?.abort();
    };
  }, []);

  // Track scroll position so we don't continuously pull reading users down
  const handleScroll = useCallback(() => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    // User is near bottom if within 150px
    shouldAutoScrollRef.current = scrollHeight - scrollTop - clientHeight < 150;
  }, []);

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      messagesEndRef.current?.scrollIntoView({
        behavior: isReducedMotion ? "auto" : "smooth"
      });
    }
  }, [messages, busy, isReducedMotion]);

  const closeCaseModal = useCallback(() => {
    setCaseDraft(undefined);
    if (caseOpenerRef.current && typeof caseOpenerRef.current.focus === "function") {
      try {
        caseOpenerRef.current.focus();
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (!caseDraft && !actionMenuId) return;

    if (caseDraft) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const timer = setTimeout(() => {
        caseTitleInputRef.current?.focus();
      }, 50);

      const handleModalKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          closeCaseModal();
        } else if (e.key === "Tab" && caseModalRef.current) {
          const focusable = caseModalRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          );
          if (focusable.length === 0) return;
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (e.shiftKey) {
            if (
              document.activeElement === first ||
              !caseModalRef.current.contains(document.activeElement)
            ) {
              e.preventDefault();
              last.focus();
            }
          } else {
            if (
              document.activeElement === last ||
              !caseModalRef.current.contains(document.activeElement)
            ) {
              e.preventDefault();
              first.focus();
            }
          }
        }
      };

      window.addEventListener("keydown", handleModalKeyDown);
      return () => {
        clearTimeout(timer);
        document.body.style.overflow = originalOverflow;
        window.removeEventListener("keydown", handleModalKeyDown);
      };
    }

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (actionMenuId) setActionMenuId(null);
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [caseDraft, actionMenuId, closeCaseModal]);

  async function ensureConversation() {
    if (current) return current;
    const row = await api("/api/conversations", "POST", {
      title: query.slice(0, 80) || "Hội thoại mới"
    });
    setCurrent(row.id);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/app?conversation=${row.id}`);
      prevParamRef.current = row.id;
    }
    await refresh();
    return row.id as string;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!query.trim() || busy) return;
    setBusy(true);
    setError("");
    setSource(undefined);
    shouldAutoScrollRef.current = true;
    abort.current = new AbortController();
    try {
      const id = await ensureConversation();
      const input = query;
      const nowIso = new Date().toISOString();
      setQuery("");
      if (composerRef.current) {
        composerRef.current.style.height = "36px";
        composerRef.current.style.overflowY = "hidden";
      }
      setMessages((rows) => [
        ...rows,
        {
          id: crypto.randomUUID(),
          role: "USER",
          content: input,
          status: "COMPLETE",
          createdAt: nowIso
        }
      ]);
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: id,
          query: input,
          attachmentIds: attachments.map((a) => a.id)
        }),
        signal: abort.current.signal
      });
      if (!response.ok || !response.body) throw new Error("Không thể xử lý yêu cầu.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buffer += decoder.decode(chunk.value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line) continue;
          const ev = JSON.parse(line);
          if (ev.type === "state") setPhase(ev.data);
          if (ev.type === "preview") setDraft(ev.data);
          if (ev.type === "complete") {
            setDraft("");
            setMessages((rows) => [...rows, ev.data]);
            setAttachments([]);
          }
          if (ev.type === "error")
            throw new Error("Yêu cầu thất bại hoặc đạt giới hạn. Thử lại sau 60 giây.");
        }
      }
      setMessages(await api("/api/conversations/" + id));
      await refresh();
    } catch (e) {
      setError(
        e instanceof Error && e.name === "AbortError" ? "Đã hủy yêu cầu." : (e as Error).message
      );
    } finally {
      setBusy(false);
      setPhase("");
      setDraft("");
    }
  }

  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      const id = await ensureConversation();
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/conversations/" + id + "/attachments", {
        method: "POST",
        body: form
      });
      if (!response.ok) throw new Error("Không tải được tệp. Kiểm tra định dạng hoặc thử lại.");
      const result = await response.json();
      setAttachments((rows) => [...rows, result]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function feedback(messageId: string, category: string, comment?: string) {
    try {
      await api("/api/conversations/" + current + "/feedback", "POST", {
        messageId,
        category,
        comment
      });
      setFeedbackSent((ids) => [...ids, messageId]);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function handleCopy(text: string, id: string) {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  // Handle action card click: populate sample question and focus textarea without calling backend
  const handleActionClick = (sampleQuery: string) => {
    setQuery(sampleQuery);
    if (composerRef.current) {
      composerRef.current.focus();
      composerRef.current.style.height = "36px";
      const scrollHeight = composerRef.current.scrollHeight;
      composerRef.current.style.height = `${Math.min(Math.max(scrollHeight, 36), 160)}px`;
      composerRef.current.style.overflowY = scrollHeight > 160 ? "auto" : "hidden";
    }
  };

  // Auto-grow textarea handler
  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setQuery(e.target.value);
    const target = e.target;
    target.style.height = "36px";
    const scrollHeight = target.scrollHeight;
    target.style.height = `${Math.min(Math.max(scrollHeight, 36), 160)}px`;
    target.style.overflowY = scrollHeight > 160 ? "auto" : "hidden";
  };

  const isEmpty = !loadingConversation && messages.length === 0;

  return (
    <div
      className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-[var(--bg)] text-[var(--ink)] chat-workspace chat-main"
      data-chat-empty={isEmpty ? "true" : undefined}
      data-reduced-motion={isReducedMotion ? "true" : undefined}
    >
      {/* Main Conversation Canvas: 760px Aligned Reading Column */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className={cn(
          "chat-scroll flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain",
          "px-4 sm:px-6 md:px-[26px] lg:px-8"
        )}
        data-testid="chat-scroll-region"
      >
        {/* Loading Conversation State */}
        {loadingConversation && (
          <div className="mx-auto flex w-full max-w-[var(--reading-width,760px)] flex-1 flex-col items-center justify-center py-12 text-center">
            <AIOrb state="thinking" size="md" />
            <p className="mt-3 text-xs font-medium text-[var(--muted)]">Đang tải cuộc hội thoại…</p>
          </div>
        )}

        {/* Empty Chat State: Vertically balanced welcome + 4 tasks + composer */}
        {isEmpty && (
          <div className="mx-auto flex w-full max-w-[var(--reading-width,760px)] flex-col py-4 sm:py-6">
            {/* Assistant Welcome Signature */}
            <div id="chat-welcome" className="chat-welcome w-full text-left">
              <AssistantIcon size={36} className="text-[var(--blue)] mb-3.5 shrink-0" />
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.015em] text-[var(--ink)]">
                Hôm nay bạn cần hỗ trợ gì?
              </h1>
              <p className="mt-1.5 text-sm text-[var(--muted)] max-w-[62ch] leading-relaxed">
                Tra cứu quy trình, tóm tắt chính sách hoặc phân tích văn bản nội bộ
              </p>
            </div>

            {/* 4 Action Cards Grid (Stagger entry, 3px lift, 2px icon shift, press feedback) */}
            <div className="chat-tasks grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 mt-6">
              {ACTION_CARDS.map((card, index) => {
                const IconComponent = card.Icon;
                return (
                  <div
                    key={card.id}
                    style={{
                      animationDelay: isReducedMotion ? "0ms" : `${index * 40}ms`
                    }}
                    className="task-card-enter h-full"
                  >
                    <button
                      type="button"
                      onClick={() => handleActionClick(card.sampleQuery)}
                      className={cn(
                        "chat-task task-card-interactive group flex min-h-[66px] sm:min-h-[80px] w-full items-center gap-3 sm:gap-3.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4 text-left",
                        "hover:border-[var(--blue)] hover:bg-[var(--surface-soft)] cursor-pointer transition-all duration-160"
                      )}
                    >
                      <IconComponent
                        size={28}
                        aria-hidden={true}
                        className="task-icon shrink-0 text-[var(--blue)] transition-transform duration-160 group-hover:translate-x-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <strong className="block text-sm font-semibold text-[var(--ink)] leading-snug">
                          {card.title}
                        </strong>
                        <small className="block truncate text-xs text-[var(--muted)] mt-0.5 leading-normal">
                          {card.desc}
                        </small>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Chat Conversation: Message Flow */}
        {messages.length > 0 && (
          <div className="chat-thread mx-auto flex w-full max-w-[var(--reading-width,760px)] flex-1 flex-col space-y-6 py-6">
            {messages.map((message) => {
              const isUser = message.role === "USER";
              return (
                <div key={message.id} className="w-full">
                  {isUser ? (
                    /* User Message: Clean bubble on right */
                    <div className="flex justify-end">
                      <div className="flex max-w-[85%] sm:max-w-[76%] flex-col items-end">
                        <article
                          aria-label="Câu hỏi của bạn"
                          className="chat-bubble rounded-2xl rounded-tr-md bg-[var(--surface-blue,#eaf3fd)] dark:bg-[var(--surface-soft)] px-4 py-2.5 font-chat-reading text-[16px] leading-[1.6] text-[var(--ink)] break-words shadow-sm"
                        >
                          <p className="whitespace-pre-wrap">{message.content}</p>
                          {message.attachments?.map((a) => (
                            <p key={a.id} className="mt-2 text-xs font-medium text-[var(--blue)]">
                              📎 {a.fileName} · {a.extractionStatus}
                            </p>
                          ))}
                        </article>
                        <span className="mt-1 pr-1 text-[11px] text-[var(--muted)]">
                          {formatMessageTime(message.createdAt)} ✓
                        </span>
                      </div>
                    </div>
                  ) : (
                    /* Assistant Message: Left-aligned, natural flow */
                    <div className="flex justify-start">
                      <div className="w-full min-w-0">
                        <article aria-label="Câu trả lời" className="min-w-0 break-words px-0.5">
                          {message.response ? (
                            <>
                              <AssistantResponseView
                                response={message.response}
                                sources={message.sources}
                                createdAt={message.createdAt}
                                onSource={(item) =>
                                  setSource(
                                    item.citationId
                                      ? { kind: "citation", id: item.citationId }
                                      : {
                                          kind: "chunk",
                                          id: item.id,
                                          versionId: item.documentVersionId
                                        }
                                  )
                                }
                              />

                              {/* Secondary actions: feedback, copy, create case */}
                              <div
                                className="mt-3 flex min-h-8 items-center gap-0.5"
                                data-testid="assistant-actions"
                              >
                                <AssistantFeedback
                                  sent={feedbackSent.includes(message.id)}
                                  onSubmit={(category, comment) =>
                                    feedback(message.id, category, comment)
                                  }
                                />

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopy(
                                      message.response?.text || message.content,
                                      message.id
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-md p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--surface-soft)] hover:text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
                                  aria-label="Sao chép câu trả lời"
                                  title="Sao chép"
                                >
                                  {copiedId === message.id ? (
                                    <Check size={15} className="text-emerald-600" />
                                  ) : (
                                    <Copy size={15} />
                                  )}
                                </button>

                                <div className="relative">
                                  <button
                                    type="button"
                                    aria-label="Thêm thao tác"
                                    title="Thêm thao tác"
                                    aria-expanded={actionMenuId === message.id}
                                    className="inline-flex rounded-md p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--surface-soft)] hover:text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
                                    onClick={() =>
                                      setActionMenuId((openId) =>
                                        openId === message.id ? null : message.id
                                      )
                                    }
                                  >
                                    <MoreHorizontal size={16} />
                                  </button>
                                  {actionMenuId === message.id && (
                                    <div
                                      role="menu"
                                      className="absolute bottom-full left-0 z-20 mb-1 min-w-44 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1 shadow-lg"
                                    >
                                      <button
                                        type="button"
                                        role="menuitem"
                                        disabled={busy}
                                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-soft)]"
                                        onClick={(e) => {
                                          caseOpenerRef.current = e.currentTarget;
                                          setActionMenuId(null);
                                          setCaseDraft({
                                            title:
                                              conversations.find((item) => item.id === current)
                                                ?.title ?? "Tình huống mới",
                                            description: "",
                                            selectedMessageIds: messages.map((m) => m.id)
                                          });
                                        }}
                                      >
                                        <BriefcaseBusiness size={14} aria-hidden="true" />
                                        <span>Tạo tình huống</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </>
                          ) : (
                            <div>
                              <p className="whitespace-pre-wrap font-chat-reading text-[16px] leading-[1.6] text-[var(--ink)] break-words">
                                {message.content}
                              </p>
                              {message.createdAt && (
                                <span
                                  data-testid="message-timestamp"
                                  className="mt-1 block text-[11px] text-[var(--muted)]"
                                >
                                  {formatMessageTime(message.createdAt)}
                                </span>
                              )}
                            </div>
                          )}
                        </article>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {busy && draft && (
              <div
                data-testid="answer-draft"
                aria-live="polite"
                className="w-full rounded-xl border border-dashed border-[var(--line)] px-4 py-3"
              >
                <p className="mb-1 text-[11px] font-medium text-[var(--muted)]">
                  Bản nháp · đang đối chiếu nguồn, nội dung có thể thay đổi
                </p>
                <p className="whitespace-pre-wrap font-chat-reading text-[16px] leading-[1.6] text-[var(--muted)] break-words">
                  {draft}
                </p>
              </div>
            )}
            <div ref={messagesEndRef} className="h-1 scroll-mb-4" />
          </div>
        )}
      </div>

      {/* Sticky Composer at bottom of Chat Workspace - always accessible in all viewports */}
      <div className="chat-composer-area shrink-0 bg-gradient-to-t from-[var(--bg)] via-[var(--bg)] to-transparent px-4 pb-3 pt-2 sm:px-6 md:px-[26px] lg:px-8 sm:pb-4">
        <form
          onSubmit={submit}
          data-testid="chat-composer"
          className="chat-composer mx-auto w-full max-w-[var(--reading-width,760px)] rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-[0_4px_18px_rgba(16,45,92,0.06)] transition-[border-color,box-shadow] focus-within:border-[var(--blue)] focus-within:ring-2 focus-within:ring-[var(--blue)]/20"
        >
          {/* Processing / Streaming indicator */}
          {busy && (
            <div
              role="status"
              className="mb-1.5 flex items-center justify-between px-1 text-[11px] text-[var(--blue)]"
            >
              <div className="flex items-center gap-2 font-medium">
                <AIOrb
                  state={processingInfo[phase]?.state ?? "thinking"}
                  size="sm"
                  className="h-5 w-5 shadow-none"
                />
                <span>{processingInfo[phase]?.label ?? "Đang xử lý…"}</span>
              </div>
              <button
                type="button"
                className="text-xs font-semibold text-[var(--brand-red)] hover:underline"
                onClick={() => abort.current?.abort()}
              >
                Hủy
              </button>
            </div>
          )}

          {error && (
            <p role="alert" className="mb-2 text-xs font-semibold text-[var(--error)]">
              {error}
            </p>
          )}

          {attachments.map((a) => (
            <div
              key={a.id}
              className="mb-2 inline-flex items-center gap-1.5 rounded-md bg-[var(--surface-soft)] px-2.5 py-1 text-xs text-[var(--ink)]"
            >
              <Paperclip size={12} className="text-[var(--blue)]" />
              <span className="font-medium">{a.fileName}</span>
              <span className="text-[10px] text-[var(--muted)]">({a.extractionStatus})</span>
            </div>
          ))}

          {/* Prompt textarea: Be Vietnam Pro 16px, 400, line-height 1.6 */}
          <textarea
            ref={composerRef}
            aria-label="Câu hỏi"
            name="question"
            autoComplete="off"
            value={query}
            onChange={handleTextareaInput}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || e.isPropagationStopped()) return;
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (!busy && query.trim()) {
                  void submit(e);
                }
              }
            }}
            maxLength={6000}
            rows={1}
            placeholder="Hỏi Trợ lý VAB…"
            className="font-chat-reading min-h-[36px] max-h-40 w-full resize-none overflow-hidden border-0 bg-transparent px-1 py-1 text-[16px] leading-[1.6] text-[var(--ink)] focus:outline-none focus:ring-0 placeholder:text-[var(--muted)]"
          />

          {/* Action toolbar */}
          <div className="mt-1 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <label
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)] transition-colors focus-within:ring-2 focus-within:ring-[var(--focus)] focus-within:outline-none"
                title="Đính kèm tài liệu"
              >
                <Paperclip size={16} />
                <input
                  type="file"
                  className="sr-only"
                  aria-label="Đính kèm"
                  disabled={busy || attachments.length >= 4}
                  accept=".pdf,.docx,.xlsx,.txt,.png,.jpg,.jpeg,.webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void upload(file);
                    e.target.value = "";
                  }}
                />
              </label>

              <button
                type="button"
                disabled
                aria-disabled="true"
                title="Nghiên cứu sâu (Chưa khả dụng)"
                aria-label="Nghiên cứu sâu: Chưa khả dụng"
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[var(--muted)] opacity-50 cursor-not-allowed hover:bg-transparent"
              >
                <Sparkles size={14} className="text-[var(--muted)]" />
                <span className="hidden sm:inline">Nghiên cứu sâu</span>
              </button>
            </div>

            {busy ? (
              <button
                type="button"
                className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--surface-soft)] text-[var(--ink)] border border-[var(--border)] hover:bg-[var(--border)] transition active:scale-95"
                onClick={() => abort.current?.abort()}
                aria-label="Dừng câu trả lời"
              >
                <Square size={13} fill="currentColor" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!query.trim()}
                className="chat-send inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--blue)] text-[var(--on-blue)] shadow-sm transition hover:bg-[var(--blue-hover)] active:scale-95 disabled:opacity-40"
                aria-label="Gửi câu hỏi"
              >
                <ArrowUp size={18} />
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Case Creation Modal Dialog */}
      {caseDraft && current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tạo tình huống từ hội thoại"
          className="fixed inset-0 z-50 grid place-items-center bg-[var(--ink)]/40 p-4 backdrop-blur-sm"
        >
          <form
            ref={caseModalRef}
            tabIndex={-1}
            className="w-full max-w-lg rounded-2xl bg-[var(--surface)] text-[var(--ink)] p-6 shadow-2xl border border-[var(--border)] outline-none"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              try {
                const created = await api("/api/cases", "POST", {
                  ...caseDraft,
                  conversationId: current
                });
                closeCaseModal();
                setBusy(false);
                router.push(`/app/cases?case=${created.id}`);
              } catch {
                setError("Không thể tạo tình huống từ hội thoại.");
                closeCaseModal();
                setBusy(false);
              }
            }}
          >
            <h2 className="text-lg font-bold text-[var(--ink)]">Tạo tình huống từ hội thoại</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Tin nhắn, tệp và nguồn trích dẫn được liên kết bằng tham chiếu.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink)]">
                  Tiêu đề tình huống
                </label>
                <input
                  ref={caseTitleInputRef}
                  className="form-input"
                  required
                  value={caseDraft.title}
                  onChange={(event) => setCaseDraft({ ...caseDraft, title: event.target.value })}
                  aria-label="Tiêu đề tình huống"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink)]">
                  Mô tả tình huống
                </label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={caseDraft.description}
                  onChange={(event) =>
                    setCaseDraft({ ...caseDraft, description: event.target.value })
                  }
                  aria-label="Mô tả tình huống"
                  placeholder="Mô tả tình huống nghiệp vụ…"
                />
              </div>
            </div>

            <fieldset className="mt-4 max-h-36 overflow-y-auto rounded-lg border border-[var(--border)] p-2.5">
              <legend className="px-1 text-xs font-semibold text-[var(--ink)]">
                Tin nhắn liên kết
              </legend>
              {messages.map((message) => (
                <label
                  key={message.id}
                  className="flex gap-2 border-b border-[var(--border)]/50 py-1.5 text-xs last:border-0"
                >
                  <input
                    type="checkbox"
                    checked={caseDraft.selectedMessageIds.includes(message.id)}
                    onChange={(event) =>
                      setCaseDraft({
                        ...caseDraft,
                        selectedMessageIds: event.target.checked
                          ? [...caseDraft.selectedMessageIds, message.id]
                          : caseDraft.selectedMessageIds.filter((id) => id !== message.id)
                      })
                    }
                  />
                  <span className="line-clamp-2 text-[var(--ink)]">
                    <strong>{message.role === "USER" ? "Người dùng" : "Trợ lý"}</strong>:{" "}
                    {message.content}
                  </span>
                </label>
              ))}
            </fieldset>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className="btn-secondary text-xs px-3 py-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-soft)]"
                onClick={closeCaseModal}
              >
                Hủy
              </button>
              <button
                type="submit"
                className="btn-primary text-xs px-3 py-1.5 rounded-lg bg-[var(--blue)] text-[var(--on-blue)] hover:bg-[var(--blue-hover)]"
              >
                Tạo tình huống
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Secondary Source Drawer (Nguồn tham khảo) */}
      <SourceViewer source={source} onClose={() => setSource(undefined)} />
    </div>
  );
}
