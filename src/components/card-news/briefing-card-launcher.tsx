"use client";

import { useEffect, useMemo, useState } from "react";
import { Layers, X } from "lucide-react";
import {
  DEFAULT_CARD_NEWS_THEME,
  assignGridCardStyles,
  type CardNewsDeck,
  type CardNewsThemeId,
} from "@/lib/card-news";
import { CardNewsCoverCard } from "./card-news-cover-card";
import { CardNewsDeckViewer } from "./card-news-deck-viewer";

export function BriefingCardStrip({ decks }: { decks: CardNewsDeck[] }) {
  const [modalState, setModalState] = useState<{
    deck: CardNewsDeck;
    initialTheme: CardNewsThemeId;
  } | null>(null);
  const stripDecks = useMemo(() => decks.slice(0, 3), [decks]);
  const stripAssignments = useMemo(
    () => assignGridCardStyles(stripDecks, "mix"),
    [stripDecks]
  );

  useEffect(() => {
    if (!modalState) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setModalState(null);
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [modalState]);

  if (decks.length === 0) return null;

  return (
    <section aria-label="이 브리핑의 카드뉴스" className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Layers className="h-4.5 w-4.5 text-sky-400" />
          <h2 className="font-display text-xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-2xl">
            카드뉴스로 빠르게 보기
          </h2>
        </div>
        <span className="font-mono text-[13.5px] text-[var(--ink-muted)]">
          {decks.length}개 덱 · 각 6장
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stripDecks.map((deck, idx) => {
          const assignment = stripAssignments[idx];
          return (
            <CardNewsCoverCard
              key={deck.slug}
              deck={deck}
              themeId={assignment?.themeId ?? DEFAULT_CARD_NEWS_THEME}
              templateId={assignment?.templateId ?? "hero-hook"}
              pattern={assignment?.pattern}
              onOpenDeck={(selectedDeck, assignedTheme) =>
                setModalState({ deck: selectedDeck, initialTheme: assignedTheme })
              }
            />
          );
        })}
      </div>

      {modalState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${modalState.deck.title} 6장 카드뉴스`}
          className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={() => setModalState(null)}
            className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
          />
          <div className="relative z-10 max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl">
            <button
              type="button"
              onClick={() => setModalState(null)}
              aria-label="카드뉴스 닫기"
              className="absolute top-3 right-3 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-slate-950/75 text-white backdrop-blur-md hover:bg-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
            <CardNewsDeckViewer
              key={`${modalState.deck.slug}-${modalState.initialTheme}`}
              deck={modalState.deck}
              initialTheme={modalState.initialTheme}
              mode="modal"
              screen="briefing_card_modal"
            />
          </div>
        </div>
      )}
    </section>
  );
}

export function BriefingInlineCardButton({ deck }: { deck: CardNewsDeck }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-400/10 px-3.5 py-2 text-[13.5px] font-bold text-sky-700 transition-colors hover:bg-sky-400/20 dark:text-sky-200"
      >
        <Layers className="h-4 w-4" />
        <span>카드뉴스 6장</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${deck.title} 6장 카드뉴스`}
          className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
          />
          <div className="relative z-10 max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="카드뉴스 닫기"
              className="absolute top-3 right-3 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-slate-950/75 text-white backdrop-blur-md hover:bg-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
            <CardNewsDeckViewer
              deck={deck}
              mode="modal"
              screen="briefing_item_modal"
            />
          </div>
        </div>
      )}
    </>
  );
}
