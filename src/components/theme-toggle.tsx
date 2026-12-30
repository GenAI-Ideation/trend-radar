"use client";

import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "trend-radar-theme";

export function ThemeToggle() {
  function toggleTheme() {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem(STORAGE_KEY, nextDark ? "dark" : "light");
    } catch {
      // ignore storage restrictions
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="테마 전환 (다크 / 라이트)"
      title="다크 / 라이트 테마 전환"
      className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-[var(--ink-secondary)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
    >
      <Sun className="hidden h-3.5 w-3.5 text-sky-300 dark:block" />
      <Moon className="block h-3.5 w-3.5 text-slate-700 dark:hidden" />
      <span className="hidden font-mono text-[10.5px] tracking-wide sm:inline dark:hidden">
        라이트
      </span>
      <span className="hidden font-mono text-[10.5px] tracking-wide dark:sm:inline">
        다크
      </span>
    </button>
  );
}
