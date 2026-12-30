"use client";

import { useState } from "react";
import {
  DEFAULT_CARD_NEWS_THEME,
  type CardNewsDeck,
  type CardNewsGridMode,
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
  const [heroThemeId, setHeroThemeId] = useState<CardNewsThemeId>(
    featuredDeck.defaultTheme ?? DEFAULT_CARD_NEWS_THEME
  );
  const [gridMode, setGridMode] = useState<CardNewsGridMode>("mix");

  return (
    <div className="space-y-14 sm:space-y-18">
      {/* Open Art-Directed Hero: Today's Top-1 Interactive 6-Slide Studio Deck */}
      <CardNewsDeckViewer
        deck={featuredDeck}
        initialTheme={heroThemeId}
        mode="hero"
        screen="home_featured_deck"
        onThemeChange={setHeroThemeId}
      />

      {/* Open Horizontal Editorial Subscribe Band */}
      <SubscribeBanner telegramUrl={telegramUrl} />

      {/* Asymmetric Magazine Mix Gallery + In-Feed AdSlot + Quick Deck Modal */}
      <CardNewsHubFeed
        decks={decks}
        featuredSlug={featuredDeck.slug}
        gridMode={gridMode}
        onGridModeChange={setGridMode}
      />
    </div>
  );
}
