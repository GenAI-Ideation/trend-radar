"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { getNativeShell, trackMonetizeEvent } from "@/lib/monetize";
import { useToast } from "@/components/ui/toast-provider";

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
  const { pushToast } = useToast();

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
      const label = result.method === "clipboard" ? "링크 복사됨" : "공유 완료";
      setStatusLabel(label);
      pushToast({
        title:
          result.method === "clipboard"
            ? "브리핑 링크를 클립보드에 복사했습니다"
            : "브리핑 공유를 완료했습니다",
        tone: "success",
      });
      window.setTimeout(() => setStatusLabel(null), 2000);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleShare()}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13.5px] font-semibold text-[var(--ink-secondary)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 sm:text-sm ${className}`.trim()}
      aria-label={`${title} 공유하기`}
    >
      {statusLabel ? (
        <Check className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
      ) : (
        <Share2 className="h-4 w-4 text-sky-600 dark:text-sky-300" />
      )}
      <span>{statusLabel ?? "링크 공유"}</span>
    </button>
  );
}
