"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { getNativeShell, trackMonetizeEvent } from "@/lib/monetize";

export interface NativeShareButtonProps {
  title: string;
  text?: string;
  path: string;
  screen: string;
  className?: string;
}

export function NativeShareButton({
  title,
  text,
  path,
  screen,
  className = "",
}: NativeShareButtonProps) {
  const [statusLabel, setStatusLabel] = useState<string | null>(null);

  async function handleShare() {
    const shell = getNativeShell();
    void shell.haptic("selection");

    const url =
      typeof window !== "undefined"
        ? new URL(path, window.location.origin).toString()
        : path;

    const result = await shell.share({
      title,
      text: text ?? title,
      url,
      dialogTitle: "브리핑 공유",
    });

    if (result.shared) {
      trackMonetizeEvent("core_action", {
        actionName: "share_content",
        screen,
      });
      setStatusLabel(result.method === "clipboard" ? "링크 복사됨" : "공유 완료");
      window.setTimeout(() => setStatusLabel(null), 2000);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleShare()}
      className={`inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-cyan-400/50 hover:text-[var(--ink-primary)] ${className}`.trim()}
      aria-label={`${title} 공유하기`}
    >
      {statusLabel ? (
        <Check className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
      ) : (
        <Share2 className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
      )}
      <span>{statusLabel ?? "공유"}</span>
    </button>
  );
}
