"use client";

import { useState } from "react";
import {
  DEFAULT_CARD_NEWS_THEME,
  type CardNewsDeck,
  type CardNewsThemeId,
} from "@/lib/card-news";
import { SubscribeBanner } from "@/components/subscribe-banner";
import { CardNewsDeckViewer } from "./card-news-deck-viewer";
import { CardNewsHubFeed } from "./card-news-hub-feed";

export function CardNewsHubShell({
  featuredDeck,
  decks,
  telegramUrl,
}: {
  featuredDeck: CardNewsDeck;
  decks: CardNewsDeck[];
  telegramUrl?: string | null;
}) {
  const [themeId, setThemeId] = useState<CardNewsThemeId>(
    featuredDeck.defaultTheme ?? DEFAULT_CARD_NEWS_THEME
  );

  return (
    <div className="space-y-12 sm:space-y-14">
      {/* Featured Today's Top-1 Interactive 6-Slide Glass Deck */}
      <CardNewsDeckViewer
        deck={featuredDeck}
        initialTheme={themeId}
        mode="hero"
        screen="home_featured_deck"
        onThemeChange={setThemeId}
      />

      {/* Compact Glass Subscribe Strip (High-Intent Capture right after Top-1 Deck) */}
      <SubscribeBanner telegramUrl={telegramUrl} />

      {/* 4:5 Card News Feed Grid + Native In-Feed AdSlot + Quick Deck Modal */}
      <CardNewsHubFeed
        decks={decks}
        themeId={themeId}
        onThemeChange={setThemeId}
      />
    </div>
  );
}
