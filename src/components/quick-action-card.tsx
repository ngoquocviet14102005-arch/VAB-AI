"use client";

import { ArrowUpRight, FileCheck2, ListChecks, Search, Waypoints } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

const icons = { file: FileCheck2, process: ListChecks, situation: Waypoints, search: Search };

export function QuickActionCard({
  title,
  description,
  icon
}: {
  title: string;
  description: string;
  icon: keyof typeof icons;
}) {
  const reduced = useReducedMotion();
  const Icon = icons[icon];
  return (
    <motion.button
      type="button"
      whileHover={reduced ? undefined : { y: -3 }}
      whileTap={reduced ? undefined : { scale: 0.99 }}
      className="group angular-cut min-h-36 rounded-2xl border border-[#DCE8F4] bg-white p-5 text-left shadow-[var(--shadow-card)] transition hover:border-[#9BCBF4] hover:shadow-[0_14px_38px_rgba(16,45,92,.12)]"
    >
      <div className="flex items-start justify-between">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EAF3FC] text-[#1756A9] group-hover:bg-[#1756A9] group-hover:text-white">
          <Icon size={20} />
        </span>
        <ArrowUpRight size={17} className="text-[#A0AEC0] transition group-hover:text-[#EC2938]" />
      </div>
      <h3 className="mt-5 font-semibold">{title}</h3>
      <p className="mt-1 text-xs leading-5 text-[#65758B]">{description}</p>
    </motion.button>
  );
}
