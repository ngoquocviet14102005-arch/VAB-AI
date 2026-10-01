"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  getDayPeriod,
  getGreeting,
  secondaryGreetingCopy
} from "@/modules/users/application/greetings";
import { motionTokens } from "@/design-system/motion";

export function DynamicGreeting({ firstName }: { firstName: string }) {
  const reduced = useReducedMotion();
  const [copyIndex, setCopyIndex] = useState(0);
  const copy = secondaryGreetingCopy[getDayPeriod(new Date().getHours())];

  useEffect(() => {
    if (reduced) return;
    const timer = window.setInterval(
      () => setCopyIndex((value) => (value + 1) % copy.length),
      6500
    );
    return () => window.clearInterval(timer);
  }, [copy.length, reduced]);

  return (
    <motion.div initial={false} className="text-center sm:text-left">
      <h1 className="text-2xl font-bold tracking-tight text-[#102D5C] sm:text-3xl">
        {getGreeting(firstName)}
      </h1>
      <div className="mt-1.5 min-h-5 overflow-hidden text-sm text-[#667085]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={copyIndex}
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -4 }}
            transition={motionTokens.micro}
          >
            {copy[copyIndex]}
          </motion.p>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
