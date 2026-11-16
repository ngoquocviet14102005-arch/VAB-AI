"use client";

import React, { useState, useEffect, useRef } from "react";
import { useMotionPreference } from "@/lib/use-reduced-motion";
import { VabLogo } from "@/components/brand/vab-logo";
import { AssistantIcon } from "@/components/icons/v-line-icons";

export function SceneCoordinator({ children }: { children: React.ReactNode }) {
  const { isReducedMotion } = useMotionPreference();
  const [outgoingLogout, setOutgoingLogout] = useState(false);
  const [animatingLogout, setAnimatingLogout] = useState(false);
  const [outgoingForward, setOutgoingForward] = useState(false);
  const [animatingForward, setAnimatingForward] = useState(false);

  const logoutOverlayRef = useRef<HTMLDivElement | null>(null);
  const forwardOverlayRef = useRef<HTMLDivElement | null>(null);
  const logoutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const forwardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Scene coordination lifecycle:
  // Both logout and forward transitions enter a waiting state when the transition starts,
  // holding the neutral public scene at translate-x-0 without animation.
  // When the destination scene mounts and signals readiness via vab:destination-ready,
  // the shared ~600ms transition timeline begins, separating network/route delays from motion.
  useEffect(() => {
    const cancelForwardTransition = () => {
      if (forwardTimerRef.current) clearTimeout(forwardTimerRef.current);
      if (typeof window !== "undefined") {
        (window as unknown as { __vabTransitionCancelled?: boolean }).__vabTransitionCancelled = true;
        window.dispatchEvent(new CustomEvent("vab:transition-cancelled"));
      }
      setOutgoingForward(false);
      setAnimatingForward(false);
    };

    const cancelLogoutTransition = () => {
      if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
      if (typeof window !== "undefined") {
        (window as unknown as { __vabTransitionCancelled?: boolean }).__vabTransitionCancelled = true;
        window.dispatchEvent(new CustomEvent("vab:transition-cancelled"));
      }
      setOutgoingLogout(false);
      setAnimatingLogout(false);
    };

    const handleLogoutTransition = () => {
      if (typeof window === "undefined") return;
      const osReduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (isReducedMotion || osReduce) {
        return;
      }
      (window as unknown as { __vabTransitionCancelled?: boolean }).__vabTransitionCancelled = false;
      setOutgoingLogout(true);
      setAnimatingLogout(false);

      // Safety timeout: if destination never signals ready, cancel intent cleanly without blind animation
      if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
      logoutTimerRef.current = setTimeout(() => {
        cancelLogoutTransition();
      }, 10000);
    };

    const handleForwardTransitionStart = () => {
      if (typeof window === "undefined") return;
      const osReduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (isReducedMotion || osReduce) {
        return;
      }
      (window as unknown as { __vabTransitionCancelled?: boolean }).__vabTransitionCancelled = false;
      setOutgoingForward(true);
      setAnimatingForward(false);

      // Safety timeout: if destination never signals ready (e.g. navigation aborted/network failure),
      // cancel the transition intent cleanly without running a blind exit animation.
      if (forwardTimerRef.current) clearTimeout(forwardTimerRef.current);
      forwardTimerRef.current = setTimeout(() => {
        cancelForwardTransition();
      }, 10000);
    };

    const handleDestinationReady = () => {
      // Trigger outgoing logout slide-out and begin completion timer from animation start
      setOutgoingLogout((curr) => {
        if (!curr) return curr;
        if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
        setAnimatingLogout(true);
        logoutTimerRef.current = setTimeout(() => {
          setOutgoingLogout(false);
          setAnimatingLogout(false);
        }, 700);
        return curr;
      });

      // Trigger outgoing forward slide-out and begin completion timer from animation start
      setOutgoingForward((curr) => {
        if (!curr) return curr;
        if (forwardTimerRef.current) clearTimeout(forwardTimerRef.current);
        setAnimatingForward(true);
        forwardTimerRef.current = setTimeout(() => {
          setOutgoingForward(false);
          setAnimatingForward(false);
        }, 700);
        return curr;
      });
    };

    const handlePopState = () => {
      cancelForwardTransition();
      cancelLogoutTransition();
    };

    window.addEventListener("vab:logout-transition", handleLogoutTransition);
    window.addEventListener("vab:forward-transition-start", handleForwardTransitionStart);
    window.addEventListener("vab:destination-ready", handleDestinationReady);
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("vab:logout-transition", handleLogoutTransition);
      window.removeEventListener("vab:forward-transition-start", handleForwardTransitionStart);
      window.removeEventListener("vab:destination-ready", handleDestinationReady);
      window.removeEventListener("popstate", handlePopState);
      if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
      if (forwardTimerRef.current) clearTimeout(forwardTimerRef.current);
    };
  }, [isReducedMotion]);

  // Dismiss active transitions immediately if reduced motion is enabled during transit
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mql) return;

    const handleMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setOutgoingLogout(false);
        setAnimatingLogout(false);
        setOutgoingForward(false);
        setAnimatingForward(false);
      }
    };

    mql.addEventListener?.("change", handleMotionChange);
    return () => {
      mql.removeEventListener?.("change", handleMotionChange);
    };
  }, []);

  const handleLogoutTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== logoutOverlayRef.current) return;
    if (e.propertyName && e.propertyName !== "transform" && e.propertyName !== "translate") return;
    setOutgoingLogout(false);
    setAnimatingLogout(false);
  };

  const handleForwardTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== forwardOverlayRef.current) return;
    if (e.propertyName && e.propertyName !== "transform" && e.propertyName !== "translate") return;
    setOutgoingForward(false);
    setAnimatingForward(false);
  };

  return (
    <>
      {children}

      {/* Outgoing Logout Overlay (public skeleton header, slides right: translate-x-full) */}
      {outgoingLogout && (
        <div
          ref={logoutOverlayRef}
          aria-hidden="true"
          onTransitionEnd={handleLogoutTransitionEnd}
          onTransitionCancel={handleLogoutTransitionEnd}
          className={`fixed inset-0 z-40 pointer-events-none flex h-dvh w-full overflow-hidden bg-[var(--bg)] text-[var(--ink)] transition-transform duration-600 ease-[cubic-bezier(0.22,0.8,0.25,1)] ${
            animatingLogout ? "translate-x-full opacity-90" : "translate-x-0"
          }`}
          style={{
            transitionDuration: isReducedMotion ? "0ms" : "600ms"
          }}
        >
          {/* Public neutral skeleton header — contains NO session data (F04-A) */}
          <div className="flex h-14 w-full items-center justify-between border-b border-[var(--border)] px-4 bg-[var(--surface)]">
            <div className="flex items-center gap-3">
              <VabLogo className="h-6 w-auto" />
              <span className="text-sm font-semibold tracking-wide text-[var(--ink)]">
                VAB Intelligence
              </span>
            </div>
            <div className="h-8 w-8 rounded-full bg-[var(--border)] animate-pulse" />
          </div>
        </div>
      )}

      {/* Outgoing Forward Overlay (public login screen, slides left: -translate-x-full) (F04-C) */}
      {outgoingForward && (
        <div
          ref={forwardOverlayRef}
          id="login-screen"
          aria-hidden="true"
          onTransitionEnd={handleForwardTransitionEnd}
          onTransitionCancel={handleForwardTransitionEnd}
          className={`fixed inset-0 z-40 pointer-events-none flex min-h-dvh flex-col justify-between overflow-x-hidden bg-[var(--bg)] text-[var(--ink)] transition-transform duration-600 ease-[cubic-bezier(0.22,0.8,0.25,1)] ${
            animatingForward ? "-translate-x-full opacity-90" : "translate-x-0"
          }`}
          style={{
            transitionDuration: isReducedMotion ? "0ms" : "600ms"
          }}
        >
          {/* Ambient background geometry */}
          <div className="ambient pointer-events-none fixed inset-0 overflow-hidden -z-10" aria-hidden="true">
            <div
              className="absolute -top-[100px] left-1/2 -translate-x-[600px] h-[580px] w-[580px] rounded-full blur-3xl opacity-60"
              style={{ background: "radial-gradient(ellipse, var(--halo), transparent 68%)" }}
            />
            <div
              className="absolute -bottom-[100px] right-1/2 translate-x-[600px] h-[580px] w-[580px] rounded-full blur-3xl opacity-60"
              style={{ background: "radial-gradient(ellipse, var(--halo-cyan), transparent 68%)" }}
            />
          </div>

          {/* Top bar */}
          <header className="relative z-10 mx-auto flex w-full max-w-[1500px] items-center justify-between px-6 py-5 sm:px-9">
            <div className="flex items-center gap-2 text-sm font-semibold tracking-tight text-[var(--ink)]">
              <AssistantIcon size={22} className="text-[var(--blue)] shrink-0" />
              <span>VAB Intelligence</span>
            </div>
            <div className="text-[11px] font-medium text-[var(--text-secondary)]">
              Bảo mật nội bộ
            </div>
          </header>

          {/* Main centered stage */}
          <main className="relative z-10 flex flex-1 items-center justify-center p-4 sm:p-6">
            <section className="login-card w-full max-w-[432px] rounded-[21px] border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8 shadow-[var(--shadow)]">
              <div className="text-center">
                <VabLogo
                  className="mx-auto mb-3.5 h-[56px] w-auto sm:h-[64px]"
                  ariaLabel="VietABank"
                />
                <h1 className="text-xl font-bold tracking-tight text-[var(--ink)] sm:text-2xl">
                  VAB Intelligence
                </h1>
                <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                  Hệ thống Trợ lý AI Nội bộ VietABank
                </p>
              </div>
              <div className="mt-5 space-y-4">
                <div className="h-10 w-full rounded-lg bg-[var(--surface-muted)] opacity-50" />
                <div className="h-10 w-full rounded-lg bg-[var(--surface-muted)] opacity-50" />
                <div className="h-10 w-full rounded-lg bg-[var(--blue)] opacity-40" />
              </div>
            </section>
          </main>

          {/* Footer */}
          <footer className="relative z-10 px-6 py-4 text-center text-[11px] text-[var(--text-secondary)]">
            Hệ thống Trợ lý AI Nội bộ VietABank · Lưu hành nội bộ
          </footer>
        </div>
      )}
    </>
  );
}
