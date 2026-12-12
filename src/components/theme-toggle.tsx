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
      aria-label="테마 전환 (Obsidian Observatory / Bright Horizon Lab)"
      title="Obsidian Observatory / Bright Horizon Lab 전환"
      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300/60 bg-white/75 px-2.5 text-xs font-medium text-slate-800 backdrop-blur-md transition-all hover:border-cyan-500/60 hover:text-cyan-700 dark:border-slate-700/70 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:border-cyan-400/60 dark:hover:text-cyan-300"
    >
      <Sun className="hidden h-3.5 w-3.5 text-amber-400 dark:block" />
      <Moon className="block h-3.5 w-3.5 text-cyan-700 dark:hidden" />
      <span className="hidden font-mono text-[10px] uppercase tracking-wider sm:inline dark:hidden">
        Horizon
      </span>
      <span className="hidden font-mono text-[10px] uppercase tracking-wider dark:sm:inline">
        Void
      </span>
    </button>
  );
}
