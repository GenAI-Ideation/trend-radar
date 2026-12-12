"use client";

import { motion } from "framer-motion";

export function SignalIntensityRing({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference * (1 - clamped / 100);

  const tierLabel =
    clamped >= 90 ? "CORE" : clamped >= 80 ? "VELOCITY" : "FRONTIER";

  return (
    <div
      className="relative inline-flex h-28 w-28 shrink-0 items-center justify-center"
      aria-label={`신호 강도 ${clamped}점 / 100점`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="intensity-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="55%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#FB7185" />
          </linearGradient>
        </defs>
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-slate-300/40 dark:text-slate-800"
          strokeWidth="6"
        />
        <motion.circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="url(#intensity-grad)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: targetOffset }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-2xl font-bold leading-none tabular-nums text-[var(--ink-primary)]">
          {clamped}
        </span>
        <span className="mt-1 font-mono text-[9px] font-bold tracking-[0.16em] text-cyan-600 dark:text-cyan-300">
          {tierLabel}
        </span>
      </div>
    </div>
  );
}
