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
      aria-label="테마 전환 (라이트/다크 모드)"
      title="라이트 / 다크 모드 전환"
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6E4DE] bg-white text-[#111318] transition-colors hover:bg-[#F3F1EC] dark:border-[#252A35] dark:bg-[#15181F] dark:text-[#F3F2EE] dark:hover:bg-[#1C2029]"
    >
      <Sun className="hidden h-4 w-4 dark:block" />
      <Moon className="block h-4 w-4 dark:hidden" />
    </button>
  );
}
