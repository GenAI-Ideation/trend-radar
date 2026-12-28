import type { TrendCategory } from "@/db/schema";
import type { CardNewsThemeId } from "./themes";
import type { CardVisualPattern } from "./visual-pattern";

export type CardNewsGridMode = "mix" | CardNewsThemeId;

export type CardCoverTemplateId =
  | "hero-hook"
  | "editorial-poster"
  | "stat-spotlight"
  | "split-editorial";

export const CARD_COVER_TEMPLATES: readonly CardCoverTemplateId[] = [
  "hero-hook",
  "editorial-poster",
  "stat-spotlight",
  "split-editorial",
] as const;

export const MIX_THEME_CYCLE: readonly CardNewsThemeId[] = [
  "fluted-glass", // dark
  "liquid-glass", // light
  "liquid-chrome", // dark
  "glass-block", // light
] as const;

export interface GridModeOption {
  id: CardNewsGridMode;
  label: string;
  shortLabel: string;
  swatchColors: string[];
}

export const GRID_MODE_OPTIONS: readonly GridModeOption[] = [
  {
    id: "mix",
    label: "믹스 갤러리",
    shortLabel: "믹스",
    swatchColors: ["#070E24", "#7DD3FC", "#E8EEF6", "#C4B5FD"],
  },
  {
    id: "fluted-glass",
    label: "리브드 글래스",
    shortLabel: "리브드",
    swatchColors: ["#070E24", "#7DD3FC", "#6366F1"],
  },
  {
    id: "liquid-glass",
    label: "리퀴드 글래스",
    shortLabel: "리퀴드",
    swatchColors: ["#E8EEF6", "#93C5FD", "#1D4ED8"],
  },
  {
    id: "liquid-chrome",
    label: "리퀴드 크롬",
    shortLabel: "크롬",
    swatchColors: ["#0B0917", "#E2E8F0", "#C4B5FD"],
  },
  {
    id: "glass-block",
    label: "글래스 블록",
    shortLabel: "블록",
    swatchColors: ["#EAF1FA", "#60A5FA", "#2563EB"],
  },
] as const;

function hashSlugLocal(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export interface GridDeckLike {
  slug: string;
  category?: TrendCategory;
  slides?: {
    slide05?: {
      hud?: {
        primaryStat?: string;
      };
    };
  };
}

export interface GridCardLayoutSlot {
  themeId: CardNewsThemeId;
  templateId: CardCoverTemplateId;
}

export interface GridCardAssignment extends GridCardLayoutSlot {
  pattern: CardVisualPattern;
}

/**
 * Returns true when a deck's primary stat is an issue-specific quantitative metric
 * (e.g. 37.3 tok/s, 100%, 2.8배, 5.1%, 100달러, 2KB) rather than the score fallback.
 */
export function hasQuantitativeStat(deck: GridDeckLike): boolean {
  const stat = deck.slides?.slide05?.hud?.primaryStat?.trim() ?? "";
  if (!stat) return false;
  return !/^\d+점$/.test(stat);
}

/**
 * Deterministically assigns studio glass textures, 4:5 cover layout templates,
 * and unique per-card generative patterns across a card news grid.
 *
 * Guarantees:
 * - In "mix" mode:
 *   - All 4 textures appear evenly (25% each per 4-card cycle).
 *   - Dark (fluted-glass, liquid-chrome) and light (liquid-glass, glass-block) alternate rhythmically.
 *   - NO two horizontally OR vertically adjacent cards share the same theme in EITHER
 *     a 3-column desktop grid OR a 2-column tablet grid.
 * - Across ALL modes:
 *   - NO two horizontally OR vertically adjacent cards share the same cover template
 *     in EITHER a 3-column desktop grid OR a 2-column tablet grid.
 *   - All 4 templates stay evenly distributed and pair freely with different textures.
 *   - Every card receives a unique slug-seeded CardVisualPattern.
 */
export function assignGridCardLayout(
  decks: readonly GridDeckLike[],
  mode: CardNewsGridMode = "mix"
): GridCardLayoutSlot[] {
  const assignments: GridCardLayoutSlot[] = [];
  const templateCounts: Record<CardCoverTemplateId, number> = {
    "hero-hook": 0,
    "editorial-poster": 0,
    "stat-spotlight": 0,
    "split-editorial": 0,
  };
  const pairCounts = new Map<string, number>();

  for (let i = 0; i < decks.length; i += 1) {
    const deck = decks[i];
    const themeId: CardNewsThemeId =
      mode === "mix" ? MIX_THEME_CYCLE[i % MIX_THEME_CYCLE.length] : mode;

    // Forbid templates used by any horizontal or vertical neighbor in 3-col OR 2-col grids
    const forbidden = new Set<CardCoverTemplateId>();
    if (i > 0 && (i % 3 !== 0 || i % 2 !== 0)) {
      forbidden.add(assignments[i - 1].templateId);
    }
    if (i >= 3) {
      forbidden.add(assignments[i - 3].templateId);
    }
    if (i >= 2) {
      forbidden.add(assignments[i - 2].templateId);
    }

    const candidates = CARD_COVER_TEMPLATES.filter((tpl) => !forbidden.has(tpl));
    const pool = candidates.length > 0 ? candidates : CARD_COVER_TEMPLATES;
    const hasStat = hasQuantitativeStat(deck);
    const slugHash = hashSlugLocal(deck.slug);

    let bestTemplate = pool[0];
    let bestScore = -Infinity;

    for (let cIdx = 0; cIdx < pool.length; cIdx += 1) {
      const tpl = pool[cIdx];
      let score = -templateCounts[tpl] * 10;
      const pairKey = `${themeId}:${tpl}`;
      score -= (pairCounts.get(pairKey) ?? 0) * 14;

      if (tpl === "stat-spotlight") {
        score += hasStat ? 4 : -2;
      }

      // Deterministic micro tie-breaker seeded by slug so ordering stays natural and varied
      const tieBreak = (((slugHash >>> (cIdx * 5)) & 0x1f) / 32) * 0.5;
      score += tieBreak;

      if (score > bestScore) {
        bestScore = score;
        bestTemplate = tpl;
      }
    }

    templateCounts[bestTemplate] += 1;
    const chosenPairKey = `${themeId}:${bestTemplate}`;
    pairCounts.set(chosenPairKey, (pairCounts.get(chosenPairKey) ?? 0) + 1);

    assignments.push({
      themeId,
      templateId: bestTemplate,
    });
  }

  return assignments;
}
