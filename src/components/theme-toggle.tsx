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
      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300/60 bg-white/75 px-2.5 text-xs font-medium text-slate-800 backdrop-blur-md transition-all hover:border-sky-500/60 hover:text-sky-700 dark:border-slate-700/70 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:border-sky-400/60 dark:hover:text-sky-300"
    >
      <Sun className="hidden h-3.5 w-3.5 text-sky-300 dark:block" />
      <Moon className="block h-3.5 w-3.5 text-sky-700 dark:hidden" />
      <span className="hidden font-mono text-[10px] uppercase tracking-wider sm:inline dark:hidden">
        Light
      </span>
      <span className="hidden font-mono text-[10px] uppercase tracking-wider dark:sm:inline">
        Dark
      </span>
    </button>
  );
}
