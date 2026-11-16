"use client";

import { useEffect, useState, useRef, useCallback, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Download, FileText, FileWarning, X } from "lucide-react";
import { useMotionPreference } from "@/lib/use-reduced-motion";

export type SourceReference = {
  kind: "citation" | "chunk";
  id: string;
  versionId?: string;
  opener?: HTMLElement | null;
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

export function SourceViewer({
  source,
  onClose,
  triggerRef
}: {
  source?: SourceReference;
  onClose(): void;
  triggerRef?: React.RefObject<HTMLElement | null>;
}) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [data, setData] = useState<SourceContext>();
  const [state, setState] = useState<"loading" | "ready" | "unavailable">("loading");
  const [activeTab, setActiveTab] = useState<"surrounding" | "info">("surrounding");
  const [renderedSource, setRenderedSource] = useState<SourceReference | undefined>(source);
  const [isOpen, setIsOpen] = useState(false);
  const [prevSourceProp, setPrevSourceProp] = useState<SourceReference | undefined>(source);

  // Sync renderedSource during render pass when source prop changes
  if (source !== prevSourceProp) {
    setPrevSourceProp(source);
    if (source) {
      setRenderedSource(source);
    }
  }

  const { isReducedMotion } = useMotionPreference();

  const drawerRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const entryRafRef = useRef<number | null>(null);
  const isExitingRef = useRef(false);
  const lastAnimatedSourceRef = useRef<SourceReference | undefined>(undefined);

  const surroundingTabRef = useRef<HTMLButtonElement>(null);
  const infoTabRef = useRef<HTMLButtonElement>(null);
  const [underlineStyle, setUnderlineStyle] = useState<{ left: number; width: number }>({
    left: 0,
    width: 64
  });

  // Focus restoration helper
  const restoreFocus = useCallback(() => {
    if (openerRef.current && document.contains(openerRef.current)) {
      try {
        openerRef.current.focus();
        return;
      } catch {}
    }
    // Fallback if trigger was unmounted or missing
    const fallback = document.querySelector<HTMLElement>("main") || document.body;
    try {
      if (fallback && typeof fallback.focus === "function") {
        fallback.focus();
      }
    } catch {}
  }, []);

  // Finalize close helper
  const finalizeClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (entryRafRef.current) {
      cancelAnimationFrame(entryRafRef.current);
      entryRafRef.current = null;
    }
    isExitingRef.current = false;
    setIsOpen(false);
    setRenderedSource(undefined);
    lastAnimatedSourceRef.current = undefined;
    onClose();
    restoreFocus();
  }, [onClose, restoreFocus]);

  // Handle animated close
  const handleClose = useCallback(() => {
    if (isExitingRef.current) return;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (entryRafRef.current) {
      cancelAnimationFrame(entryRafRef.current);
      entryRafRef.current = null;
    }

    setIsOpen(false);

    if (isReducedMotion) {
      finalizeClose();
      return;
    }

    isExitingRef.current = true;
    closeTimerRef.current = setTimeout(() => {
      finalizeClose();
    }, 320);
  }, [isReducedMotion, finalizeClose]);

  // Synchronize with external source prop changes
  useEffect(() => {
    if (!mounted) return;

    if (source) {
      if (source === lastAnimatedSourceRef.current) return;
      const prev = lastAnimatedSourceRef.current;
      lastAnimatedSourceRef.current = source;

      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      isExitingRef.current = false;

      // Capture opener
      openerRef.current =
        source.opener || triggerRef?.current || (document.activeElement as HTMLElement | null);

      if (entryRafRef.current) {
        cancelAnimationFrame(entryRafRef.current);
        entryRafRef.current = null;
      }

      if (isReducedMotion) {
        queueMicrotask(() => setIsOpen(true));
      } else {
        if (!prev || !isOpen) {
          queueMicrotask(() => setIsOpen(false));
          entryRafRef.current = requestAnimationFrame(() => {
            entryRafRef.current = null;
            setIsOpen(true);
          });
        } else {
          queueMicrotask(() => setIsOpen(true));
        }
      }
    } else {
      // Parent cleared source prop
      if (entryRafRef.current) {
        cancelAnimationFrame(entryRafRef.current);
        entryRafRef.current = null;
      }

      if (!lastAnimatedSourceRef.current) return;
      lastAnimatedSourceRef.current = undefined;

      if (!isOpen) {
        // Cleared before entry frame completed
        if (closeTimerRef.current) {
          clearTimeout(closeTimerRef.current);
          closeTimerRef.current = null;
        }
        isExitingRef.current = false;
        queueMicrotask(() => setRenderedSource(undefined));
        restoreFocus();
        return;
      }

      queueMicrotask(() => handleClose());
    }
  }, [mounted, source, isReducedMotion, isOpen, triggerRef, handleClose, restoreFocus]);

  // Handle mid-flight reduced motion changes
  useEffect(() => {
    if (isReducedMotion) {
      if (isExitingRef.current) {
        finalizeClose();
      } else if (entryRafRef.current) {
        cancelAnimationFrame(entryRafRef.current);
        entryRafRef.current = null;
        setIsOpen(true);
      }
    }
  }, [isReducedMotion, finalizeClose]);

  // Update dynamic underline position when tab or readiness changes
  useEffect(() => {
    const activeEl = activeTab === "surrounding" ? surroundingTabRef.current : infoTabRef.current;
    if (activeEl) {
      setUnderlineStyle({
        left: activeEl.offsetLeft,
        width: activeEl.offsetWidth
      });
    }
  }, [activeTab, state]);

  // Handle Tab navigation & keyboard roving focus
  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const nextTab = activeTab === "surrounding" ? "info" : "surrounding";
      setActiveTab(nextTab);
      const targetRef = nextTab === "surrounding" ? surroundingTabRef : infoTabRef;
      targetRef.current?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveTab("surrounding");
      surroundingTabRef.current?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveTab("info");
      infoTabRef.current?.focus();
    }
  };

  // Handle focus containment and Escape key
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        handleClose();
        return;
      }

      if (event.key === "Tab" && drawerRef.current) {
        const focusableElements = drawerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const focusable = Array.from(focusableElements).filter(
          (el) => !el.hasAttribute("disabled") && el.offsetParent !== null
        );

        if (focusable.length === 0) return;

        const firstElement = focusable[0];
        const lastElement = focusable[focusable.length - 1];

        if (event.shiftKey) {
          if (document.activeElement === firstElement) {
            event.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            event.preventDefault();
            firstElement.focus();
          }
        }
      }
    },
    [handleClose]
  );

  useEffect(() => {
    if (!renderedSource) return;
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [renderedSource, handleKeyDown]);

  // Lock body scroll while open and restore on close / unmount
  useEffect(() => {
    if (!renderedSource) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [renderedSource]);

  // Focus the drawer or initial focusable element on open
  useEffect(() => {
    if (renderedSource && isOpen && drawerRef.current) {
      const closeBtn = drawerRef.current.querySelector<HTMLElement>(
        'button[aria-label="Đóng nguồn"]'
      );
      if (closeBtn) {
        closeBtn.focus();
      } else {
        drawerRef.current.focus();
      }
    }
  }, [renderedSource, isOpen]);

  // Fetch source data with AbortController to handle rapid source switching safely
  useEffect(() => {
    if (!renderedSource) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setState("loading");
        setData(undefined);
        setActiveTab("surrounding");
      }
    });

    const path =
      renderedSource.kind === "citation"
        ? `/api/sources/citations/${renderedSource.id}`
        : `/api/sources/chunks/${renderedSource.id}${renderedSource.versionId ? `?versionId=${renderedSource.versionId}` : ""}`;

    fetch(path, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("NOT_FOUND");
        return response.json();
      })
      .then((value: SourceContext) => {
        if (!controller.signal.aborted) {
          setData(value);
          setState("ready");
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted && err.name !== "AbortError") {
          setState("unavailable");
        }
      });

    return () => {
      controller.abort();
    };
  }, [renderedSource]);

  // Cleanup timers and rAF on unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      if (entryRafRef.current) {
        cancelAnimationFrame(entryRafRef.current);
        entryRafRef.current = null;
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, []);

  if (typeof document === "undefined" || !mounted || !renderedSource) return null;

  return createPortal(
    <aside
      role="complementary"
      data-testid="source-viewer"
      aria-label="Trình xem nguồn"
      className="fixed inset-0 z-[60] overflow-hidden"
    >
      {/* Backdrop with 320ms fade in/out */}
      <button
        type="button"
        aria-label="Đóng ngăn nguồn tham khảo"
        className={`fixed inset-0 z-[60] bg-[var(--ink)]/20 backdrop-blur-[1px] transition-opacity ${
          isReducedMotion ? "duration-0" : "duration-320"
        } ${isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
        onClick={handleClose}
      />

      {/* Slide-over Drawer Panel with 320ms slide in/out (max-w-[440px] matching reference) */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Nguồn tham khảo"
        tabIndex={-1}
        className={`fixed inset-y-0 right-0 z-[70] flex w-full max-w-[440px] flex-col border-l border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] shadow-2xl transition-transform ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isReducedMotion ? "duration-0" : "duration-320"
        } ${isOpen ? "translate-x-0" : "translate-x-full"} outline-none`}
      >
        {/* Header matching workspace-drawer-header */}
        <header className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-6 py-5 bg-[var(--surface)]">
          <div>
            <small className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Căn cứ trích dẫn
            </small>
            <h2
              id="chat-source-title"
              className="text-lg font-bold tracking-tight text-[var(--ink)]"
            >
              Nguồn tham khảo
            </h2>
          </div>
          <button
            type="button"
            className="flex h-[35px] w-[35px] items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] text-[var(--ink)] transition hover:bg-[var(--line)] focus:outline-none focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
            onClick={handleClose}
            aria-label="Đóng nguồn"
          >
            <X size={18} aria-hidden />
          </button>
        </header>

        {/* Loading State */}
        {state === "loading" && (
          <div role="status" className="space-y-4 p-5" aria-label="Đang xác thực nguồn">
            <div className="rounded-lg border border-[var(--blue)]/20 bg-[var(--halo)]/30 px-3.5 py-2.5 text-xs font-medium text-[var(--blue)]">
              Đang xác thực quyền và tải đúng phiên bản nguồn…
            </div>
            <div className="skeleton h-6 w-3/4 rounded" />
            <div className="skeleton h-24 w-full rounded" />
            <div className="skeleton h-32 w-full rounded" />
          </div>
        )}

        {/* Unavailable State */}
        {state === "unavailable" && (
          <div
            className="m-5 rounded-xl border border-amber-300/60 bg-amber-50/60 dark:bg-amber-950/20 p-5 text-center"
            role="alert"
          >
            <FileWarning size={28} className="mx-auto text-amber-600 dark:text-amber-400" />
            <h3 className="mt-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
              Nguồn không khả dụng
            </h3>
            <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
              Nguồn không tồn tại hoặc bạn không còn quyền truy cập.
            </p>
          </div>
        )}

        {/* Ready State */}
        {state === "ready" && data && (
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {/* Historical Version Warning */}
            {data.historical && (
              <div
                className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200"
                role="status"
              >
                <strong>Lưu ý:</strong> Đây là phiên bản tài liệu tại thời điểm câu trả lời được
                tạo, có thể khác với phiên bản hiện hành.
              </div>
            )}

            {/* Document Header Card */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-4">
              <div className="flex items-start gap-3">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[var(--surface)] text-[var(--blue)] shadow-sm">
                  <FileText size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold leading-tight text-[var(--ink)]">
                    {data.document?.title || "Tài liệu"}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
                    <span className="rounded bg-[var(--surface)] px-1.5 py-0.5 font-medium border border-[var(--border)]">
                      {data.version?.fileName
                        ? data.version.fileName.split(".").pop()?.toUpperCase()
                        : "DOC"}
                    </span>
                    <span>•</span>
                    <span>v{data.version?.version ?? 1}</span>
                    {data.chunk?.sheetName && (
                      <>
                        <span>•</span>
                        <span>Sheet: {data.chunk.sheetName}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* WAI-ARIA Tabs Pattern: Trích đoạn / Thông tin tài liệu */}
            <div>
              <div
                role="tablist"
                aria-label="Chế độ xem nguồn"
                className="relative flex border-b border-[var(--border)] text-xs font-semibold"
              >
                <button
                  ref={surroundingTabRef}
                  role="tab"
                  id="tab-surrounding"
                  type="button"
                  aria-selected={activeTab === "surrounding"}
                  aria-controls="tabpanel-surrounding"
                  tabIndex={activeTab === "surrounding" ? 0 : -1}
                  onClick={() => setActiveTab("surrounding")}
                  onKeyDown={handleTabKeyDown}
                  className={`pb-2.5 transition-colors focus:outline-none focus-visible:text-[var(--blue)] ${
                    activeTab === "surrounding"
                      ? "text-[var(--blue)]"
                      : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  Trích đoạn
                </button>
                <button
                  ref={infoTabRef}
                  role="tab"
                  id="tab-info"
                  type="button"
                  aria-selected={activeTab === "info"}
                  aria-controls="tabpanel-info"
                  tabIndex={activeTab === "info" ? 0 : -1}
                  onClick={() => setActiveTab("info")}
                  onKeyDown={handleTabKeyDown}
                  className={`ml-5 pb-2.5 transition-colors focus:outline-none focus-visible:text-[var(--blue)] ${
                    activeTab === "info"
                      ? "text-[var(--blue)]"
                      : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  Thông tin tài liệu
                </button>

                {/* Sliding underline indicator dynamically calculated */}
                <span
                  className={`absolute bottom-0 h-0.5 bg-[var(--blue)] ${
                    isReducedMotion
                      ? "transition-none"
                      : "transition-[left,width] duration-300 ease-[cubic-bezier(0.22,0.8,0.25,1)]"
                  }`}
                  style={{
                    left: `${underlineStyle.left}px`,
                    width: `${underlineStyle.width}px`
                  }}
                  aria-hidden="true"
                />
              </div>

              {activeTab === "info" ? (
                <div
                  role="tabpanel"
                  id="tabpanel-info"
                  aria-labelledby="tab-info"
                  tabIndex={0}
                  className="mt-3 divide-y divide-[var(--border)] text-xs outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus)]"
                >
                  <div className="flex justify-between py-2">
                    <span className="text-[var(--muted)]">Phiên bản</span>
                    <span className="font-semibold text-[var(--ink)]">
                      v{data.version?.version ?? 1}
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-[var(--muted)]">Ngày hiệu lực</span>
                    <span className="font-semibold text-[var(--ink)]">
                      {data.document?.effectiveAt
                        ? new Intl.DateTimeFormat("vi-VN").format(
                            new Date(data.document.effectiveAt)
                          )
                        : "Chưa có thông tin"}
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-[var(--muted)]">Phòng ban</span>
                    <span className="font-semibold text-[var(--ink)]">
                      {data.document?.department ?? "Chưa có thông tin"}
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-[var(--muted)]">Phân loại</span>
                    <span className="font-semibold text-[var(--ink)]">
                      {data.document?.classification === "INTERNAL"
                        ? "Nội bộ"
                        : (data.document?.classification ?? "Chưa có thông tin")}
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  role="tabpanel"
                  id="tabpanel-surrounding"
                  aria-labelledby="tab-surrounding"
                  tabIndex={0}
                  className="mt-3 space-y-3 text-xs outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus)]"
                >
                  {(data.chunk?.pageNumber || data.chunk?.section || data.chunk?.heading) && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--muted)]">
                      {data.chunk.pageNumber && <span>Trang {data.chunk.pageNumber}</span>}
                      {data.chunk.pageNumber && data.chunk.section && <span>•</span>}
                      {data.chunk.section && <span>Mục {data.chunk.section}</span>}
                      {data.chunk.heading && (
                        <strong className="block w-full text-xs font-semibold text-[var(--ink)] mt-1">
                          {data.chunk.heading}
                        </strong>
                      )}
                    </div>
                  )}

                  <blockquote className="border-l-2 border-[var(--blue)] pl-3 font-chat-reading text-[16px] leading-[1.6] italic text-[var(--ink)] break-words">
                    “{data.chunk?.content ?? ""}”
                  </blockquote>

                  {data.surrounding &&
                    data.surrounding.filter((p) => p.id !== data.chunk?.id).length > 0 && (
                      <div className="mt-3 space-y-2 border-t border-[var(--border)] pt-3">
                        <p className="text-[11px] font-medium text-[var(--muted)]">
                          Ngữ cảnh xung quanh:
                        </p>
                        {data.surrounding
                          .filter((p) => p.id !== data.chunk?.id)
                          .map((part) => (
                            <p
                              key={part.id}
                              className="rounded-lg p-3 font-chat-reading text-[15px] leading-[1.6] bg-[var(--surface-soft)] text-[var(--muted)] break-words"
                            >
                              {part.content}
                            </p>
                          ))}
                      </div>
                    )}
                </div>
              )}
            </div>

            {/* Download Action with WCAG AA/AAA semantic on-blue color */}
            {data.downloadUrl && (
              <div className="pt-2">
                <a
                  href={data.downloadUrl}
                  style={{ color: "var(--on-blue)" }}
                  className="btn-primary source-download-link w-full text-xs font-medium justify-center inline-flex items-center gap-1.5 py-2.5 rounded-lg bg-[var(--blue)] !text-[var(--on-blue)] hover:bg-[var(--blue-hover)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                >
                  <Download size={14} />
                  <span>Tải đúng phiên bản nguồn</span>
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>,
    document.body
  );
}
