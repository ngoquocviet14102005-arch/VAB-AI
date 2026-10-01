"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type AIOrbState =
  | "idle"
  | "thinking"
  | "grounding"
  | "streaming"
  | "done"
  | "error"
  // Legacy aliases
  | "searching"
  | "success";

export function AIOrb({
  state = "idle",
  size = "md",
  className
}: {
  state?: AIOrbState;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const reduced = useReducedMotion();

  // Normalize legacy state aliases
  const normalizedState =
    state === "searching" ? "grounding" : state === "success" ? "done" : state;

  const dimensions = {
    sm: "h-6 w-6",
    md: "h-12 w-12",
    lg: "h-20 w-20"
  }[size];

  // Motion variants for each state
  const animateVariants = {
    idle: reduced ? { scale: 1, rotate: 0 } : { scale: [1, 1.02, 1], rotate: 0 },
    thinking: reduced
      ? { scale: 1, rotate: 0 }
      : {
          rotate: [0, 360],
          scale: [0.98, 1.025, 0.98]
        },
    grounding: reduced
      ? { scale: 1, rotate: 0 }
      : {
          rotate: [0, 360],
          scale: [0.99, 1.03, 0.99]
        },
    streaming: reduced
      ? { scale: 1, rotate: 0 }
      : {
          rotate: 0,
          scale: [1, 1.02, 1]
        },
    done: { scale: 1, rotate: 0 },
    error: { scale: 1, rotate: 0 }
  };

  const transitions = {
    idle: { duration: 3.5, repeat: Infinity, ease: "easeInOut" },
    thinking: {
      rotate: { duration: 3.2, repeat: Infinity, ease: "linear" },
      scale: { duration: 2.0, repeat: Infinity, ease: "easeInOut" }
    },
    grounding: {
      rotate: { duration: 2.8, repeat: Infinity, ease: "linear" },
      scale: { duration: 1.8, repeat: Infinity, ease: "easeInOut" }
    },
    streaming: {
      scale: { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
    },
    done: { duration: 0.3, ease: "easeOut" },
    error: { duration: 0.2 }
  } as const;

  // State-specific glow and rings
  const glowStyle =
    normalizedState === "thinking"
      ? "filter drop-shadow(0 0 6px rgba(56, 198, 244, 0.45)) drop-shadow(0 0 12px rgba(23, 86, 169, 0.3))"
      : normalizedState === "grounding"
        ? "filter drop-shadow(0 0 8px rgba(56, 198, 244, 0.7)) drop-shadow(0 0 14px rgba(37, 136, 232, 0.4))"
        : normalizedState === "error"
          ? "filter drop-shadow(0 0 6px rgba(236, 41, 56, 0.5))"
          : "filter drop-shadow(0 2px 6px rgba(16, 45, 92, 0.12))";

  return (
    <div
      aria-label={`AI status: ${normalizedState}`}
      role="img"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center",
        dimensions,
        className
      )}
    >
      {/* Grounding trace ring (indicates internal knowledge cross-referencing) */}
      {normalizedState === "grounding" && !reduced && (
        <motion.span
          className="absolute inset-[-3px] rounded-full border border-cyan-400/60"
          animate={{ scale: [1, 1.15, 1], opacity: [0.4, 0.9, 0.4] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      {/* Main Canonical AI Orb Avatar */}
      <motion.div
        className={cn("relative h-full w-full rounded-full overflow-hidden", glowStyle)}
        animate={animateVariants[normalizedState]}
        transition={transitions[normalizedState]}
      >
        <Image
          src="/brand/vab-ai-orb.png"
          alt="Trợ lý VAB"
          width={80}
          height={80}
          priority
          className="h-full w-full object-contain pointer-events-none select-none"
        />
      </motion.div>

      {/* Error state indicator */}
      {normalizedState === "error" && (
        <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-white bg-[#EC2938]" />
      )}
    </div>
  );
}
