"use client";

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "vab_reduced_motion";
let memoryFallback: boolean | null = null;
let isStorageBlocked = false;

function getOsReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

function getUserReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  if (isStorageBlocked && memoryFallback !== null) {
    return memoryFallback;
  }
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === "true";
  } catch {
    isStorageBlocked = true;
    return memoryFallback ?? false;
  }
}

function subscribeOsMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  try {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mql.addEventListener) {
      mql.addEventListener("change", callback);
      return () => mql.removeEventListener("change", callback);
    }
    mql.addListener(callback);
    return () => mql.removeListener(callback);
  } catch {
    return () => {};
  }
}

function subscribeUserMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || !e.key) {
      isStorageBlocked = false;
      memoryFallback = null;
      callback();
    }
  };
  const handleCustom = () => callback();

  window.addEventListener("storage", handleStorage);
  window.addEventListener("vab:motion-change", handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener("vab:motion-change", handleCustom);
  };
}

export interface MotionPreference {
  isReducedMotion: boolean;
  osReducedMotion: boolean;
  userReducedMotion: boolean;
  setUserReducedMotion: (value: boolean) => void;
}

export function useMotionPreference(): MotionPreference {
  const osReducedMotion = useSyncExternalStore(
    subscribeOsMotion,
    getOsReducedMotion,
    () => false
  );

  const userReducedMotion = useSyncExternalStore(
    subscribeUserMotion,
    getUserReducedMotion,
    () => false
  );

  const setUserReducedMotion = useCallback((value: boolean) => {
    try {
      localStorage.setItem(STORAGE_KEY, String(value));
      isStorageBlocked = false;
      memoryFallback = null;
    } catch {
      // Storage access blocked / private mode - in-memory fallback takes effect
      isStorageBlocked = true;
      memoryFallback = value;
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("vab:motion-change"));
    }
  }, []);

  // Motion is reduced if EITHER OS prefers reduced motion OR user explicitly enabled reduced motion.
  // When OS requires reduced motion, it is always honored.
  const isReducedMotion = osReducedMotion || userReducedMotion;

  return {
    isReducedMotion,
    osReducedMotion,
    userReducedMotion,
    setUserReducedMotion
  };
}
