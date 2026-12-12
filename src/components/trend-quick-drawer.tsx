"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Lightbulb,
  MessageCircle,
  X,
} from "lucide-react";
import type { PublishedTrendItem } from "@/lib/queries";
import {
  CategoryBadge,
  CrossChannelBadge,
  SignalBadge,
  SourceBadge,
} from "./badges";
import { SignalArtwork } from "./signal-artwork";
import { SignalIntensityRing } from "./signal-intensity-ring";

export function TrendQuickDrawer({
  item,
  onClose,
}: {
  item: PublishedTrendItem | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!item) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [item, onClose]);

  return (
    <AnimatePresence>
      {item && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={item.title}
          className="fixed inset-0 z-[70] flex justify-end"
        >
          {/* Dimmed Glass Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/65 backdrop-blur-sm"
          />

          {/* Slide-Over Sheet */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="obs-panel-strong relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[var(--border-hairline)] shadow-[-24px_0_80px_-24px_rgba(0,0,0,0.6)]"
          >
            {/* Sticky Top Bar */}
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <SignalBadge signal={item.signalStrength} />
                <CategoryBadge category={item.category} />
                <CrossChannelBadge count={item.crossSourceCount} />
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="빠른 보기 닫기"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto">
              <SignalArtwork
                slug={item.slug}
                category={item.category}
                signalStrength={item.signalStrength}
                importanceScore={item.importanceScore}
                crossSourceCount={item.crossSourceCount}
                variant="banner"
                className="h-36 w-full"
              />
              <div className="space-y-6 px-6 py-6">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2.5">
                  <h2 className="break-keep text-xl font-bold leading-snug tracking-tight text-[var(--ink-primary)]">
                    {item.title}
                  </h2>
                  {item.originalTitle && (
                    <p className="font-mono text-xs text-[var(--ink-muted)]">
                      {item.originalTitle}
                    </p>
                  )}
                </div>
                <SignalIntensityRing score={item.importanceScore} />
              </div>

              <p className="break-keep text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                {item.oneLiner}
              </p>

              {/* Why It Matters */}
              <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/8 p-4 sm:p-5">
                <div className="flex items-center gap-2 text-xs font-bold text-cyan-700 dark:text-cyan-300">
                  <Lightbulb className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                  <span>왜 주목해야 하나</span>
                </div>
                <p className="mt-2 break-keep text-sm leading-7 text-[var(--ink-primary)]">
                  {item.whyItMatters}
                </p>
              </div>

              {/* Community Pulse Preview */}
              {item.communityPulse && (
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                    <MessageCircle className="h-4 w-4" />
                    <span>커뮤니티 반응</span>
                  </div>
                  <p className="mt-2 break-keep text-sm leading-7 text-[var(--ink-secondary)]">
                    {item.communityPulse}
                  </p>
                </div>
              )}

              {/* Linked Sources */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[var(--ink-muted)]">
                  출처 및 토론 ({item.sources.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {item.sources.map((src, idx) => (
                    <a
                      key={`${src.platform}-${idx}`}
                      href={src.discussionUrl || src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs transition-colors hover:border-cyan-400/50"
                    >
                      <SourceBadge source={src.platform} compact />
                      <span className="max-w-[180px] truncate text-[var(--ink-secondary)]">
                        {src.title || src.platform}
                      </span>
                      <ArrowUpRight className="h-3 w-3 text-[var(--ink-muted)]" />
                    </a>
                  ))}
                </div>
              </div>
              </div>
            </div>

            {/* Sticky Bottom CTA */}
            <div className="flex items-center gap-3 border-t border-[var(--border-hairline)] px-6 py-4">
              <Link
                href={`/trends/${item.slug}`}
                onClick={onClose}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition-transform hover:scale-[1.01]"
              >
                <span>심층 분석 전문 읽기</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={item.primaryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-cyan-400/50"
              >
                <span>원문</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
