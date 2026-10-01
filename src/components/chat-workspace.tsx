"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUp,
  BriefcaseBusiness,
  Check,
  Copy,
  FileSearch,
  FileText,
  History,
  Layers,
  MessageSquare,
  MoreHorizontal,
  Paperclip,
  Plus,
  Sparkles,
  Square,
  X
} from "lucide-react";
import { AIOrb } from "./ai-orb";
import { DynamicGreeting } from "./dynamic-greeting";
import type { Source } from "@/modules/rag/application/answer";
import type { AssistantResponse } from "@/modules/conversations/application/response";
import { SourceViewer, type SourceReference } from "./source-viewer";
import { AssistantResponseView } from "./assistant-response";
import { AssistantFeedback } from "./assistant-feedback";
import { formatMessageTime } from "@/lib/date-utils";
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

const quickActions = [
  {
    label: "Tra cứu quy trình",
    query: "Tra quy trình xác minh danh tính khách hàng",
    icon: FileSearch
  },
  { label: "Tóm tắt tài liệu", query: "Tóm tắt các quy định vận hành quan trọng", icon: FileText },
  {
    label: "Phân tích tình huống",
    query: "Phân tích trường hợp khóa thẻ hoặc tài khoản",
    icon: BriefcaseBusiness
  },
  { label: "So sánh 2 văn bản", query: "So sánh quy định hiện hành và bản cập nhật", icon: Layers }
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
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const conversationIdParam = searchParams.get("conversation");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [current, setCurrent] = useState<string>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("");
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
  const [historyOpen, setHistoryOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const abort = useRef<AbortController | null>(null);
  const currentRef = useRef<string | undefined>(current);
  const prevParamRef = useRef<string | null>(conversationIdParam);

  useEffect(() => {
    currentRef.current = current;
  }, [current]);

  async function refresh() {
    try {
      const list = await api("/api/conversations");
      setConversations(list);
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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  useEffect(() => {
    if (!historyOpen && !caseDraft) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setHistoryOpen(false);
      setCaseDraft(undefined);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [caseDraft, historyOpen]);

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
    abort.current = new AbortController();
    try {
      const id = await ensureConversation();
      const input = query;
      const nowIso = new Date().toISOString();
      setQuery("");
      if (composerRef.current) composerRef.current.style.height = "36px";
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
          const event = JSON.parse(line);
          if (event.type === "state") setPhase(event.data);
          if (event.type === "complete") {
            setMessages((rows) => [...rows, event.data]);
            setAttachments([]);
          }
          if (event.type === "error")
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

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-[#F5F8FC]">
      {/* Mobile Top Bar Action: Open History & New Chat */}
      <div className="flex shrink-0 items-center justify-between border-b border-[#E6EBF2] bg-white px-4 py-2 lg:hidden">
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6EBF2] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#102D5C] hover:bg-[#F5F8FC]"
          onClick={() => setHistoryOpen(true)}
          aria-label="Lịch sử hội thoại"
        >
          <History size={14} className="text-[#1756A9]" />
          <span>Lịch sử hội thoại</span>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setCurrent(undefined);
            setMessages([]);
            setSource(undefined);
            setAttachments([]);
          }}
          className="inline-flex items-center gap-1 rounded-lg bg-[#1756A9] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#102D5C]"
        >
          <Plus size={14} />
          <span>Mới</span>
        </button>
      </div>

      {/* History Slide-over Drawer / Complementary section for Playwright tests */}
      {historyOpen && (
        <button
          type="button"
          aria-label="Đóng lịch sử hội thoại"
          className="fixed inset-0 z-40 bg-[#102D5C]/30 backdrop-blur-sm lg:hidden"
          onClick={() => setHistoryOpen(false)}
        />
      )}
      <aside
        role="complementary"
        aria-label="Lịch sử hội thoại"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-[#E6EBF2] bg-white p-4 shadow-xl transition-transform lg:hidden",
          historyOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#E6EBF2]">
          <strong className="text-sm font-bold text-[#102D5C]">Lịch sử hội thoại</strong>
          <button
            type="button"
            className="rounded-lg p-1.5 text-[#667085] hover:bg-[#F5F8FC]"
            aria-label="Đóng"
            onClick={() => setHistoryOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <button
          className="btn-primary mt-3 w-full text-xs justify-center"
          disabled={busy}
          onClick={() => {
            setCurrent(undefined);
            setMessages([]);
            setSource(undefined);
            setAttachments([]);
            setHistoryOpen(false);
          }}
        >
          <Plus size={14} /> Cuộc hội thoại mới
        </button>

        <div className="mt-3 flex-1 space-y-1 overflow-y-auto">
          {conversations.map((c) => (
            <button
              key={c.id}
              disabled={busy}
              onClick={() => {
                void open(c.id);
                setHistoryOpen(false);
              }}
              className={cn(
                "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition",
                current === c.id
                  ? "bg-[#EBF3FC] text-[#1756A9] font-semibold"
                  : "text-[#14213D] hover:bg-[#F5F8FC]"
              )}
            >
              <MessageSquare size={13} className="shrink-0 text-[#1756A9]" />
              <span className="truncate">{c.title}</span>
            </button>
          ))}
          {!conversations.length && (
            <p className="py-6 text-center text-xs text-[#667085]">Chưa có hội thoại nào.</p>
          )}
        </div>
      </aside>

      {/* Main Conversation Canvas */}
      <div
        className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain"
        data-testid="chat-scroll-region"
      >
        {/* Loading Conversation State */}
        {loadingConversation && (
          <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-12 text-center">
            <AIOrb state="thinking" size="md" />
            <p className="mt-3 text-xs font-medium text-[#667085]">Đang tải cuộc hội thoại…</p>
          </div>
        )}

        {/* Empty Chat State: Claude/ChatGPT style */}
        {!loadingConversation && !messages.length && (
          <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-6">
            {showWelcome && (
              <div className="mb-4">
                <DynamicGreeting firstName={firstName} />
              </div>
            )}

            {/* Suggested Quick Actions */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.label}
                    type="button"
                    onClick={() => setQuery(action.query)}
                    className="group flex items-center gap-3 rounded-xl border border-[#E6EBF2] bg-white p-3 text-left shadow-sm transition hover:border-[#2588E8] hover:bg-[#F8FAFC]"
                  >
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#EBF3FC] text-[#1756A9] group-hover:bg-[#1756A9] group-hover:text-white transition">
                      <Icon size={16} />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-xs font-semibold text-[#14213D]">
                        {action.label}
                      </span>
                      <span className="block truncate text-[11px] text-[#667085]">
                        {action.query}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Chat Conversation: Message Flow */}
        {messages.length > 0 && (
          <div className="mx-auto flex w-full max-w-[820px] flex-1 flex-col space-y-7 px-4 py-6 sm:px-6">
            {messages.map((message) => {
              const isUser = message.role === "USER";
              return (
                <div key={message.id} className="w-full">
                  {isUser ? (
                    /* User Message: Clean bubble on right */
                    <div className="flex justify-end">
                      <div className="flex max-w-[88%] flex-col items-end sm:max-w-[72%]">
                        <article
                          aria-label="Câu hỏi của bạn"
                          className="rounded-2xl rounded-tr-md bg-[#EAF3FD] px-3.5 py-2.5 text-[14px] leading-relaxed text-[#14213D]"
                        >
                          <p className="whitespace-pre-wrap">{message.content}</p>
                          {message.attachments?.map((a) => (
                            <p key={a.id} className="mt-2 text-[11px] text-[#1756A9]">
                              📎 {a.fileName} · {a.extractionStatus}
                            </p>
                          ))}
                        </article>
                        <span className="mt-1 pr-1 text-[11px] text-[#667085]">
                          {formatMessageTime(message.createdAt)} ✓
                        </span>
                      </div>
                    </div>
                  ) : (
                    /* Assistant Message: Clean natural layout without heavy outer card */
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

                              {/* Quiet actions; secondary workflows stay in overflow. */}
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
                                  className="inline-flex items-center gap-1 rounded-md p-1.5 text-[#7C8B9D] transition-colors hover:bg-[#EEF3F8] hover:text-[#102D5C] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2588E8] focus-visible:ring-offset-1"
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
                                    className="inline-flex rounded-md p-1.5 text-[#7C8B9D] transition-colors hover:bg-[#EEF3F8] hover:text-[#102D5C] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2588E8] focus-visible:ring-offset-1"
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
                                      className="absolute bottom-full left-0 z-20 mb-1 min-w-44 rounded-lg border border-[#E6EBF2] bg-white p-1 shadow-lg"
                                    >
                                      <button
                                        type="button"
                                        role="menuitem"
                                        disabled={busy}
                                        className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-[#344054] hover:bg-[#F5F8FC]"
                                        onClick={() => {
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
                              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#14213D]">
                                {message.content}
                              </p>
                              {message.createdAt && (
                                <span
                                  data-testid="message-timestamp"
                                  className="mt-1 block text-[11px] text-[#98A2B3]"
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
            <div ref={messagesEndRef} className="h-1 scroll-mb-4" />
          </div>
        )}
      </div>

      {/* Sticky Composer at bottom of Chat Workspace */}
      <div className="shrink-0 bg-gradient-to-t from-[#F5F8FC] via-[#F5F8FC] to-transparent px-3 pb-3 pt-2 sm:px-6 sm:pb-4">
        <form
          onSubmit={submit}
          data-testid="chat-composer"
          className="mx-auto w-full max-w-[820px] rounded-2xl border border-[#DCE3EC] bg-white px-3 py-2 shadow-[0_4px_18px_rgba(16,45,92,0.08)] transition-[border-color,box-shadow] focus-within:border-[#2588E8] focus-within:ring-2 focus-within:ring-[#2588E8]/20 focus-within:shadow-[0_4px_16px_rgba(37,136,232,0.12)]"
        >
          {/* Processing / Streaming indicator */}
          {busy && (
            <div
              role="status"
              className="mb-1.5 flex items-center justify-between px-1 text-[11px] text-[#1756A9]"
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
                className="text-xs font-semibold text-[#EC2938] hover:underline"
                onClick={() => abort.current?.abort()}
              >
                Hủy
              </button>
            </div>
          )}

          {error && (
            <p role="alert" className="mb-2 text-xs font-semibold text-[#EC2938]">
              {error}
            </p>
          )}

          {attachments.map((a) => (
            <div
              key={a.id}
              className="mb-2 inline-flex items-center gap-1.5 rounded-md bg-[#F0F4FA] px-2 py-1 text-xs text-[#102D5C]"
            >
              <Paperclip size={12} />
              <span>{a.fileName}</span>
              <span className="text-[10px] text-[#667085]">({a.extractionStatus})</span>
            </div>
          ))}

          {/* Prompt textarea */}
          <textarea
            ref={composerRef}
            aria-label="Câu hỏi"
            name="question"
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              e.currentTarget.style.height = "0px";
              e.currentTarget.style.height = `${Math.min(e.currentTarget.scrollHeight, 128)}px`;
              e.currentTarget.style.overflowY =
                e.currentTarget.scrollHeight > 128 ? "auto" : "hidden";
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void submit(e);
              }
            }}
            maxLength={6000}
            rows={1}
            placeholder="Hỏi Trợ lý VAB…"
            style={{ outline: "none", boxShadow: "none" }}
            className="min-h-9 max-h-32 w-full resize-none overflow-hidden border-0 bg-transparent px-1 py-1.5 text-sm leading-6 text-[#14213D] focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 placeholder:text-[#94A3B8]"
          />

          {/* Action toolbar */}
          <div className="mt-1 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <label
                className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg p-1.5 text-[#667085] hover:bg-[#F5F8FC] hover:text-[#102D5C]"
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
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[#8090A5] opacity-60 cursor-not-allowed hover:bg-transparent"
              >
                <Sparkles size={14} className="text-[#8090A5]" />
                <span className="hidden sm:inline">Nghiên cứu sâu</span>
              </button>
            </div>

            {busy ? (
              <button
                type="button"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-slate-700 hover:bg-slate-300"
                onClick={() => abort.current?.abort()}
                aria-label="Dừng câu trả lời"
              >
                <Square size={12} fill="currentColor" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!query.trim()}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#1756A9] text-white shadow-sm transition hover:bg-[#102D5C] disabled:opacity-40"
                aria-label="Gửi câu hỏi"
              >
                <ArrowUp size={15} />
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
          className="fixed inset-0 z-50 grid place-items-center bg-[#102D5C]/40 p-4 backdrop-blur-sm"
        >
          <form
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-[#E6EBF2]"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              try {
                const created = await api("/api/cases", "POST", {
                  ...caseDraft,
                  conversationId: current
                });
                setCaseDraft(undefined);
                setBusy(false);
                router.push(`/app/cases?case=${created.id}`);
              } catch {
                setError("Không thể tạo tình huống từ hội thoại.");
                setCaseDraft(undefined);
                setBusy(false);
              }
            }}
          >
            <h2 className="text-lg font-bold text-[#102D5C]">Tạo tình huống từ hội thoại</h2>
            <p className="mt-1 text-xs text-[#667085]">
              Tin nhắn, tệp và nguồn trích dẫn được liên kết bằng tham chiếu.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#14213D]">
                  Tiêu đề tình huống
                </label>
                <input
                  className="form-input"
                  required
                  value={caseDraft.title}
                  onChange={(event) => setCaseDraft({ ...caseDraft, title: event.target.value })}
                  aria-label="Tiêu đề tình huống"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#14213D]">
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

            <fieldset className="mt-4 max-h-36 overflow-y-auto rounded-lg border border-[#E6EBF2] p-2.5">
              <legend className="px-1 text-xs font-semibold text-[#102D5C]">
                Tin nhắn liên kết
              </legend>
              {messages.map((message) => (
                <label
                  key={message.id}
                  className="flex gap-2 border-b border-[#F0F4FA] py-1.5 text-xs last:border-0"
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
                  <span className="line-clamp-2 text-[#14213D]">
                    <strong>{message.role === "USER" ? "Người dùng" : "Trợ lý"}</strong>:{" "}
                    {message.content}
                  </span>
                </label>
              ))}
            </fieldset>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className="btn-secondary text-xs"
                onClick={() => setCaseDraft(undefined)}
              >
                Hủy
              </button>
              <button type="submit" className="btn-primary text-xs">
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
