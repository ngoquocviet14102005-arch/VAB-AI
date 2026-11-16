"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { sanitizeReturnTo } from "@/modules/auth/application/return-to";
import { useMotionPreference } from "@/lib/use-reduced-motion";
import { LoginHelpDialog } from "./login-help-dialog";

export interface LoginFormProps {
  returnTo?: string;
  initialError?: string;
  onTransitionStart?: () => void;
}

export function LoginForm({
  returnTo = "/app",
  initialError,
  onTransitionStart
}: LoginFormProps) {
  const router = useRouter();
  const { isReducedMotion } = useMotionPreference();
  const [show, setShow] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const helpButtonRef = useRef<HTMLButtonElement | null>(null);

  const [error, setError] = useState(
    initialError === "invalid_credentials"
      ? "Email hoặc mật khẩu không chính xác."
      : initialError === "rate_limited"
        ? "Quá nhiều lần thử đăng nhập. Vui lòng thử lại sau."
        : initialError === "invalid_input"
          ? "Vui lòng nhập email và mật khẩu hợp lệ."
          : initialError === "service_unavailable"
            ? "Dịch vụ xác thực tạm thời không khả dụng."
            : ""
  );
  const [pending, setPending] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === "function") {
      setCapsLock(e.getModifierState("CapsLock"));
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === "function") {
      setCapsLock(e.getModifierState("CapsLock"));
    }
  };

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || transitioning) return;

    setPending(true);
    setError("");
    const data = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: data.get("email"),
          password: data.get("password")
        })
      });

      if (!isMountedRef.current) return;

      if (!response.ok) {
        let errorMsg = "Đăng nhập không thành công. Vui lòng thử lại.";
        if (response.status === 401) {
          errorMsg = "Email hoặc mật khẩu không chính xác.";
        } else if (response.status === 403) {
          errorMsg = "Tài khoản không có quyền truy cập hệ thống.";
        } else if (response.status === 429) {
          errorMsg = "Quá nhiều lần thử đăng nhập. Vui lòng thử lại sau.";
        } else if (response.status === 400) {
          errorMsg = "Vui lòng nhập email và mật khẩu hợp lệ.";
        } else if (response.status >= 500) {
          errorMsg = "Dịch vụ xác thực tạm thời không khả dụng.";
        }
        setError(errorMsg);
        setPending(false);
        return;
      }

      // Successful authentication confirmed by server
      const safeReturnTo = sanitizeReturnTo(returnTo);

      if (isReducedMotion) {
        setPending(false);
        router.replace(safeReturnTo);
        router.refresh();
      } else {
        setTransitioning(true);
        if (onTransitionStart) {
          onTransitionStart();
        }
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("vab:forward-transition-start"));
        }
        // Coordinate forward scene transition:
        // Dispatch forward start event so SceneCoordinator mounts the public waiting overlay at translate-x-0.
        // When the destination route mounts and signals readiness via vab:destination-ready,
        // the shared ~600ms transition timeline starts simultaneously (F04-waiting).
        transitionTimerRef.current = setTimeout(() => {
          if (!isMountedRef.current) return;
          setPending(false);
          router.replace(safeReturnTo);
          router.refresh();
        }, 120);
      }
    } catch {
      setError("Không thể kết nối đến dịch vụ xác thực.");
      setPending(false);
    }
  }

  return (
    <>
      <form
        method="POST"
        action="/api/auth/login"
        onSubmit={submit}
        className="mt-5 space-y-4"
        noValidate
        aria-busy={pending || transitioning}
      >
        <input type="hidden" name="returnTo" value={returnTo} />

        {/* Email Field */}
        <div>
          <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
            Email nội bộ
          </label>
          <div className="relative flex items-center">
            <Mail
              className="pointer-events-none absolute left-3.5 text-[var(--subtle)]"
              size={17}
              aria-hidden
            />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              aria-label="Email nội bộ"
              placeholder="an.nguyen@vab.com.vn"
              disabled={pending || transitioning}
              className="w-full min-h-[46px] rounded-lg border border-[var(--input-line)] bg-[var(--surface-soft)] !pl-10 pr-3 text-sm text-[var(--ink)] placeholder:text-[var(--subtle)] transition hover:border-[var(--blue)] focus:border-[var(--focus)] focus:outline-none"
            />
          </div>
        </div>

        {/* Password Field */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="text-xs font-semibold text-[var(--ink)]">
              Mật khẩu
            </label>
            <button
              ref={helpButtonRef}
              id="help"
              type="button"
              onClick={() => setHelpOpen(true)}
              aria-label="Cần hỗ trợ?"
              className="inline-flex min-h-[24px] items-center rounded text-[11px] text-[var(--text-secondary)] transition hover:text-[var(--blue)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
            >
              Cần hỗ trợ?
            </button>
          </div>
          <div className="relative flex items-center">
            <LockKeyhole
              className="pointer-events-none absolute left-3.5 text-[var(--subtle)]"
              size={17}
              aria-hidden
            />
            <input
              id="password"
              name="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              required
              minLength={8}
              aria-label="Mật khẩu"
              placeholder="Nhập mật khẩu của bạn"
              disabled={pending || transitioning}
              onKeyDown={handleKeyDown}
              onKeyUp={handleKeyUp}
              onBlur={() => setCapsLock(false)}
              className="w-full min-h-[46px] rounded-lg border border-[var(--input-line)] bg-[var(--surface-soft)] !pl-10 pr-11 text-sm text-[var(--ink)] placeholder:text-[var(--subtle)] transition hover:border-[var(--blue)] focus:border-[var(--focus)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShow((value) => !value)}
              disabled={pending || transitioning}
              className="absolute right-2.5 flex min-h-[32px] min-w-[32px] items-center justify-center rounded-md p-1 text-[var(--text-secondary)] transition hover:bg-[var(--art-fill)] hover:text-[var(--blue)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
              aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              aria-pressed={show}
            >
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {capsLock && (
            <p id="caps-warning" className="mt-1 text-[11px] text-[var(--text-secondary)]" role="status">
              Caps Lock đang bật.
            </p>
          )}
        </div>

        {/* Error Alert / Feedback space */}
        <div className="feedback-space" id="feedback-space" style={{ minHeight: error ? "40px" : "0", margin: error ? "10px 0 4px" : "0" }}>
          {error && (
            <p
              id="login-error"
              role="alert"
              className="feedback w-full rounded-lg border border-[var(--error-line)] bg-[var(--error-bg)] p-2.5 text-xs text-[var(--error)]"
            >
              {error}
            </p>
          )}
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <button
            id="submit"
            type="submit"
            disabled={pending || transitioning}
            aria-label="Đăng nhập an toàn"
            className="submit flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--blue)] px-4 py-2 text-sm font-semibold text-[var(--on-blue)] shadow-sm transition hover:bg-[var(--blue-hover)] active:translate-y-px disabled:opacity-75 focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
          >
            {(pending || transitioning) && (
              <LoaderCircle id="spinner" className="animate-spin" size={16} aria-hidden />
            )}
            <span id="submit-label">{pending || transitioning ? "Đang xác thực…" : "Đăng nhập"}</span>
          </button>
        </div>
      </form>

      <LoginHelpDialog
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        triggerRef={helpButtonRef}
      />
    </>
  );
}
