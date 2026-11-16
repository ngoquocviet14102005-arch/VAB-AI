"use client";

import React, { useState, useEffect, useRef } from "react";
import { VabLogo } from "@/components/brand/vab-logo";
import { AssistantIcon } from "@/components/icons/v-line-icons";
import { useMotionPreference } from "@/lib/use-reduced-motion";
import { useTheme, type Theme } from "@/components/theme-provider";
import { LoginGreeting } from "./login-greeting";
import { LoginForm } from "./login-form";

export interface LoginSceneProps {
  returnTo: string;
  error?: string;
}

export function LoginScene({ returnTo, error }: LoginSceneProps) {
  const { isReducedMotion, setUserReducedMotion } = useMotionPreference();
  const { theme, setTheme } = useTheme();
  const [forwardExit, setForwardExit] = useState(false);
  const screenRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<Animation | null>(null);
  const shouldAnimateRef = useRef<boolean | null>(null);
  const animatedOnceRef = useRef(false);

  // Listen to forward transition start from LoginForm
  useEffect(() => {
    const handleForwardStart = () => {
      setForwardExit(true);
    };
    window.addEventListener("vab:forward-transition-start", handleForwardStart);
    return () => {
      window.removeEventListener("vab:forward-transition-start", handleForwardStart);
    };
  }, []);

  // Incoming slide-in from left animation when entering login after logout (600ms, 0ms if reduced motion)
  useEffect(() => {
    if (animatedOnceRef.current) return;

    if (typeof window === "undefined") return;

    // Detect intent on first check and consume query flag from URL immediately so reload/back is clean
    if (shouldAnimateRef.current === null) {
      const isLogout =
        window.location.search.includes("transition=logout") ||
        window.location.search.includes("logout=1");
      shouldAnimateRef.current = isLogout;
      if (isLogout) {
        try {
          const url = new URL(window.location.href);
          url.searchParams.delete("transition");
          url.searchParams.delete("logout");
          window.history.replaceState({}, "", url.pathname + (url.search ? url.search : ""));
        } catch {}
      }
    }

    if (!shouldAnimateRef.current) {
      animatedOnceRef.current = true;
      return;
    }

    if (typeof window !== "undefined" && (window as unknown as { __vabTransitionCancelled?: boolean }).__vabTransitionCancelled) {
      animatedOnceRef.current = true;
      return;
    }

    const osReduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (isReducedMotion || osReduce) {
      animatedOnceRef.current = true;
      return;
    }

    let rafId: number | null = null;
    let localCancelled = false;

    const handleCancelled = () => {
      localCancelled = true;
      animatedOnceRef.current = true;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (animRef.current) {
        animRef.current.cancel();
        animRef.current = null;
      }
    };
    window.addEventListener("vab:transition-cancelled", handleCancelled);

    const startIncomingAnimation = () => {
      if (localCancelled || animatedOnceRef.current) return;
      if (typeof window !== "undefined" && (window as unknown as { __vabTransitionCancelled?: boolean }).__vabTransitionCancelled) {
        animatedOnceRef.current = true;
        return;
      }
      if (screenRef.current && typeof screenRef.current.animate === "function") {
        const anim = screenRef.current.animate(
          [
            { transform: "translateX(-100%)", opacity: 0.9 },
            { transform: "translateX(0)", opacity: 1 }
          ],
          {
            duration: 600,
            easing: "cubic-bezier(0.22, 0.8, 0.25, 1)",
            fill: "both"
          }
        );
        animRef.current = anim;
        anim.onfinish = () => {
          animatedOnceRef.current = true;
          animRef.current = null;
        };
      }
    };

    // Signal destination readiness so SceneCoordinator starts outgoing transition simultaneously
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("vab:destination-ready"));
    }

    if (localCancelled || (typeof window !== "undefined" && (window as unknown as { __vabTransitionCancelled?: boolean }).__vabTransitionCancelled)) {
      animatedOnceRef.current = true;
      return () => {
        window.removeEventListener("vab:transition-cancelled", handleCancelled);
      };
    }

    rafId = requestAnimationFrame(() => {
      rafId = null;
      if (localCancelled || animatedOnceRef.current) return;
      if (typeof window !== "undefined" && (window as unknown as { __vabTransitionCancelled?: boolean }).__vabTransitionCancelled) {
        animatedOnceRef.current = true;
        return;
      }
      startIncomingAnimation();
    });

    return () => {
      // In React StrictMode dev replay, cleanup runs immediately.
      // We cancel the first instance, but keep shouldAnimateRef=true so Mount 2 recreates the live animation.
      window.removeEventListener("vab:transition-cancelled", handleCancelled);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      animRef.current?.cancel();
      animRef.current = null;
    };
  }, [isReducedMotion]);

  useEffect(() => {
    if (isReducedMotion && animRef.current) {
      animRef.current.cancel();
      animRef.current = null;
      animatedOnceRef.current = true;
    }
  }, [isReducedMotion]);

  return (
    <div
      ref={screenRef}
      id={forwardExit ? undefined : "login-screen"}
      className="login-screen relative flex min-h-dvh flex-col justify-between overflow-x-hidden bg-[var(--bg)] text-[var(--ink)]"
    >
      {/* Ambient background geometry */}
      <div className="ambient" aria-hidden="true">
        <div className="halo" />
        <div className="halo second" />
        <svg className="art" viewBox="0 0 1320 850">
          <path d="M40 135h210l410 580 410-580h210" />
          <path d="M100 135 660 770l560-635" />
          <path d="m170 80 490 635 490-635" />
          <path d="M0 400h240l105-145h630l105 145h240" opacity=".6" />
          <path d="M0 480h205l125 180h660l125-180h205" opacity=".6" />
          <circle className="node" cx="240" cy="400" r="5" />
          <circle className="node" cx="1080" cy="400" r="5" />
          <circle className="node" cx="330" cy="660" r="4" />
          <circle className="node" cx="990" cy="660" r="4" />
          <path className="strong" d="m110 135 50 65m1040-65-50 65" />
        </svg>
        <div className="ambient-tile tile-left">
          <svg viewBox="0 0 32 34">
            <path d="M6 27V5h13l5 5v5M19 5v6h5M10 12h5M10 17h5M10 22h3m6 0 3 3 6-8" />
          </svg>
          <span>Tri thức nội bộ</span>
        </div>
        <div className="ambient-tile tile-right">
          <svg viewBox="0 0 32 34">
            <path d="M5 7h7v6H5ZM20 7h7v6h-7ZM12 22h8v6h-8ZM8.5 13v5h15v-5M16 18v4m-2.5-13.5 2.5 5 2.5-5" />
          </svg>
          <span>Kết nối công việc</span>
        </div>
        <span className="ambient-kicker">V-Line / Intelligence</span>
        <i className="dot one" />
        <i className="dot two" />
      </div>

      {/* Top bar with controls matching reference */}
      <header className="topbar">
        <div className="product">
          <svg viewBox="0 0 32 34" className="w-[22px] h-[24px] shrink-0 fill-none stroke-[var(--blue)] stroke-[1.6]" aria-hidden="true">
            <path d="M5 8h7l4 9 4-9h7l-11 19Z" />
            <path d="m5 8 11 19M20 8h7l-5 9" />
          </svg>
          <span>VAB Intelligence</span>
        </div>
        <div className="top-controls">
          <button
            className="motion-toggle"
            id="motion-toggle"
            type="button"
            onClick={() => setUserReducedMotion(!isReducedMotion)}
            aria-label="Tạm dừng chuyển động nền"
            aria-pressed={isReducedMotion}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path id="motion-glyph" d={isReducedMotion ? "M6 5l8 5-8 5z" : "M7 5v10M13 5v10"} />
            </svg>
          </button>
          <label className="sr-only" htmlFor="theme">
            Giao diện
          </label>
          <select
            className="theme-select"
            id="theme"
            value={theme}
            onChange={(e) => setTheme(e.target.value as Theme)}
          >
            <option value="system">Theo hệ thống</option>
            <option value="light">Sáng</option>
            <option value="dark">Tối</option>
          </select>
        </div>
      </header>

      {/* Main centered stage */}
      <main className="stage">
        <section
          className="login-card rounded-[21px] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow)]"
          style={{ width: "432px", maxWidth: "min(432px, calc(100vw - 32px))", padding: "26px 32px 23px" }}
          aria-labelledby="login-title"
        >
          {/* Brand header */}
          <div className="brand text-center mb-5">
            <VabLogo
              className="bank-logo"
              style={{ width: "132px", height: "92.8px", margin: "0 auto 14px" }}
              ariaLabel="VietABank"
            />
            <p className="eyebrow text-[10px] tracking-[0.14em] uppercase font-semibold text-[var(--blue)] mb-2">
              Không gian làm việc AI nội bộ
            </p>
            <LoginGreeting />
          </div>

          {/* Form */}
          <LoginForm
            returnTo={returnTo}
            initialError={error}
            onTransitionStart={() => setForwardExit(true)}
          />

          {/* Supporting sections */}
          <p className="secure-note mt-3.5 flex items-center justify-center gap-1.5 text-[10px] text-[var(--muted)]">
            <svg viewBox="0 0 20 22" className="w-3.5 h-3.5 fill-none stroke-current" strokeWidth="1.5" aria-hidden="true">
              <path d="m10 2 7 3v6c0 5-7 9-7 9S3 16 3 11V5Z" />
              <path d="m6.5 10.5 2.5 2.5 4.5-5" />
            </svg>
            <span>Dành cho cán bộ nhân viên VietABank</span>
          </p>
          <p className="card-bottom mt-3 pt-3 border-t border-[var(--line)] text-center text-[10px] text-[var(--muted)]">
            Tri thức nội bộ. Kết nối công việc.
          </p>
        </section>
      </main>

      {/* Footer legal note */}
      <footer className="footer text-center text-[10px] text-[var(--muted)] pb-4">
        © 2026 Ngân hàng TMCP Việt Á
      </footer>
    </div>
  );
}
