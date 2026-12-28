import type { TrendCategory } from "@/db/schema";
import type { CardNewsThemeId } from "./themes";

export interface PatternGlow {
  x: number; // 0..100 (%)
  y: number; // 0..100 (%)
  radius: number; // 32..68 (%)
  color: string;
}

export interface FlutedPatternLayer {
  ribPitchPx: number;
  ribAngleDeg: number;
  ribOpacity: number;
  prismBandX: number; // 12..84 (%)
  prismBandWidth: number; // 12..26 (%)
  prismAngleDeg: number; // -18..18 deg
  prismColor: string;
  secondaryBandX: number; // 14..86 (%)
}

export interface LiquidOrb {
  cx: number; // 0..400 (viewBox 400x500)
  cy: number; // 0..500
  r: number; // 28..96
  ringWidth: number;
  opacity: number;
  tint: string;
}

export interface LiquidPatternLayer {
  orbs: LiquidOrb[];
  sweepAngleDeg: number;
  sweepOffset: number; // 18..76 (%)
}

export interface ChromeWave {
  yBase: number; // 120..440 (viewBox 400x500)
  amp: number; // 18..58
  phase: number; // 0..Math.PI*2
  strokeWidth: number;
  opacity: number;
  color: string;
}

export interface ChromePatternLayer {
  waves: ChromeWave[];
  highlightX: number; // 18..82 (%)
  highlightY: number; // 22..82 (%)
}

export interface GlassBlockLitCell {
  col: number;
  row: number;
  tint: string;
  opacity: number;
}

export interface BlockPatternLayer {
  tileW: number; // 36..84 (viewBox 400x500 units)
  tileH: number; // 36..84
  offsetX: number;
  offsetY: number;
  litCells: GlassBlockLitCell[];
}

export interface CardVisualPattern {
  seed: number;
  themeId: CardNewsThemeId;
  paletteName: string;
  // 1. Artwork framing & orientation
  objectPositionX: number; // 12..88 (%)
  objectPositionY: number; // 10..90 (%)
  zoom: number; // 1.14..1.52
  flipX: 1 | -1;
  flipY: 1 | -1;
  imgRotateDeg: number; // -3.5..3.5 (0 for glass-block)
  // 2. Curated non-neon refractive palette shift
  hueRotateDeg: number;
  saturate: number;
  accentColor: string;
  accentSoft: string;
  accentBorder: string;
  glowA: PatternGlow;
  glowB: PatternGlow;
  conicCenterX: number;
  conicCenterY: number;
  conicAngleDeg: number;
  conicColors: [string, string, string];
  sheenAngleDeg: number;
  // 3. Procedural material-specific optical layer
  fluted: FlutedPatternLayer;
  liquid: LiquidPatternLayer;
  chrome: ChromePatternLayer;
  block: BlockPatternLayer;
}

interface CuratedOpticalPalette {
  name: string;
  hueRotateDeg: number;
  saturate: number;
  accentColor: string;
  accentSoft: string;
  accentBorder: string;
  glowAColor: string;
  glowBColor: string;
  conicColors: [string, string, string];
  prismColor: string;
}

// Curated luxury dark studio glass palettes (zero neon lime, zero beige/terracotta)
const DARK_OPTICAL_PALETTES: CuratedOpticalPalette[] = [
  {
    name: "Deep Cobalt Ice",
    hueRotateDeg: 0,
    saturate: 1.06,
    accentColor: "#7DD3FC",
    accentSoft: "rgba(125, 211, 252, 0.18)",
    accentBorder: "rgba(125, 211, 252, 0.56)",
    glowAColor: "rgba(56, 189, 248, 0.34)",
    glowBColor: "rgba(99, 102, 241, 0.28)",
    conicColors: ["rgba(125, 211, 252, 0.24)", "rgba(99, 102, 241, 0.12)", "rgba(224, 242, 254, 0.20)"],
    prismColor: "rgba(125, 211, 252, 0.34)",
  },
  {
    name: "Sapphire Amethyst",
    hueRotateDeg: 28,
    saturate: 1.12,
    accentColor: "#C4B5FD",
    accentSoft: "rgba(196, 181, 253, 0.18)",
    accentBorder: "rgba(196, 181, 253, 0.56)",
    glowAColor: "rgba(167, 139, 250, 0.34)",
    glowBColor: "rgba(59, 130, 246, 0.26)",
    conicColors: ["rgba(196, 181, 253, 0.24)", "rgba(59, 130, 246, 0.14)", "rgba(237, 233, 254, 0.18)"],
    prismColor: "rgba(196, 181, 253, 0.34)",
  },
  {
    name: "Glacial Emerald Teal",
    hueRotateDeg: -34,
    saturate: 1.08,
    accentColor: "#5EEAD4",
    accentSoft: "rgba(94, 234, 212, 0.18)",
    accentBorder: "rgba(94, 234, 212, 0.54)",
    glowAColor: "rgba(45, 212, 191, 0.32)",
    glowBColor: "rgba(14, 165, 233, 0.26)",
    conicColors: ["rgba(94, 234, 212, 0.22)", "rgba(14, 165, 233, 0.14)", "rgba(204, 251, 241, 0.18)"],
    prismColor: "rgba(94, 234, 212, 0.32)",
  },
  {
    name: "Midnight Champagne Silver",
    hueRotateDeg: -14,
    saturate: 0.72,
    accentColor: "#E2E8F0",
    accentSoft: "rgba(226, 232, 240, 0.18)",
    accentBorder: "rgba(226, 232, 240, 0.52)",
    glowAColor: "rgba(226, 232, 240, 0.26)",
    glowBColor: "rgba(148, 163, 184, 0.24)",
    conicColors: ["rgba(248, 250, 252, 0.24)", "rgba(148, 163, 184, 0.12)", "rgba(203, 213, 225, 0.20)"],
    prismColor: "rgba(241, 245, 249, 0.30)",
  },
  {
    name: "Indigo Rose Quartz",
    hueRotateDeg: 52,
    saturate: 1.04,
    accentColor: "#F9A8D4",
    accentSoft: "rgba(249, 168, 212, 0.18)",
    accentBorder: "rgba(249, 168, 212, 0.54)",
    glowAColor: "rgba(244, 114, 182, 0.30)",
    glowBColor: "rgba(129, 140, 248, 0.28)",
    conicColors: ["rgba(249, 168, 212, 0.22)", "rgba(129, 140, 248, 0.14)", "rgba(252, 231, 243, 0.18)"],
    prismColor: "rgba(249, 168, 212, 0.30)",
  },
  {
    name: "Abyssal Arctic Cyan",
    hueRotateDeg: -22,
    saturate: 1.14,
    accentColor: "#67E8F9",
    accentSoft: "rgba(103, 232, 249, 0.18)",
    accentBorder: "rgba(103, 232, 249, 0.56)",
    glowAColor: "rgba(34, 211, 238, 0.34)",
    glowBColor: "rgba(37, 99, 235, 0.28)",
    conicColors: ["rgba(103, 232, 249, 0.24)", "rgba(37, 99, 235, 0.14)", "rgba(207, 250, 254, 0.20)"],
    prismColor: "rgba(103, 232, 249, 0.34)",
  },
  {
    name: "Obsidian Periwinkle",
    hueRotateDeg: 18,
    saturate: 0.94,
    accentColor: "#93C5FD",
    accentSoft: "rgba(147, 197, 253, 0.18)",
    accentBorder: "rgba(147, 197, 253, 0.56)",
    glowAColor: "rgba(96, 165, 250, 0.32)",
    glowBColor: "rgba(192, 132, 252, 0.24)",
    conicColors: ["rgba(147, 197, 253, 0.24)", "rgba(192, 132, 252, 0.12)", "rgba(219, 234, 254, 0.18)"],
    prismColor: "rgba(147, 197, 253, 0.32)",
  },
  {
    name: "Deep Slate Aquamarine",
    hueRotateDeg: -46,
    saturate: 0.96,
    accentColor: "#6EE7B7",
    accentSoft: "rgba(110, 231, 183, 0.18)",
    accentBorder: "rgba(110, 231, 183, 0.52)",
    glowAColor: "rgba(52, 211, 153, 0.28)",
    glowBColor: "rgba(56, 189, 248, 0.26)",
    conicColors: ["rgba(110, 231, 183, 0.22)", "rgba(56, 189, 248, 0.12)", "rgba(209, 250, 229, 0.18)"],
    prismColor: "rgba(110, 231, 183, 0.30)",
  },
];

// Curated luxury light architectural crystal/pearl palettes (high-contrast deep ink accents)
const LIGHT_OPTICAL_PALETTES: CuratedOpticalPalette[] = [
  {
    name: "Pearl Cobalt",
    hueRotateDeg: 0,
    saturate: 1.06,
    accentColor: "#1D4ED8",
    accentSoft: "rgba(29, 78, 216, 0.11)",
    accentBorder: "rgba(29, 78, 216, 0.40)",
    glowAColor: "rgba(59, 130, 246, 0.22)",
    glowBColor: "rgba(14, 165, 233, 0.16)",
    conicColors: ["rgba(59, 130, 246, 0.18)", "rgba(255, 255, 255, 0.22)", "rgba(99, 102, 241, 0.14)"],
    prismColor: "rgba(37, 99, 235, 0.22)",
  },
  {
    name: "Ice Mint Teal",
    hueRotateDeg: -30,
    saturate: 1.1,
    accentColor: "#0F766E",
    accentSoft: "rgba(15, 118, 110, 0.11)",
    accentBorder: "rgba(15, 118, 110, 0.40)",
    glowAColor: "rgba(20, 184, 166, 0.22)",
    glowBColor: "rgba(56, 189, 248, 0.18)",
    conicColors: ["rgba(20, 184, 166, 0.18)", "rgba(255, 255, 255, 0.22)", "rgba(14, 165, 233, 0.14)"],
    prismColor: "rgba(13, 148, 136, 0.22)",
  },
  {
    name: "Crystal Iris Indigo",
    hueRotateDeg: 32,
    saturate: 1.08,
    accentColor: "#4338CA",
    accentSoft: "rgba(67, 56, 202, 0.11)",
    accentBorder: "rgba(67, 56, 202, 0.40)",
    glowAColor: "rgba(129, 140, 248, 0.24)",
    glowBColor: "rgba(167, 139, 250, 0.18)",
    conicColors: ["rgba(129, 140, 248, 0.20)", "rgba(255, 255, 255, 0.20)", "rgba(167, 139, 250, 0.16)"],
    prismColor: "rgba(79, 70, 229, 0.22)",
  },
  {
    name: "Frosted Steel Blue",
    hueRotateDeg: -12,
    saturate: 0.84,
    accentColor: "#1E40AF",
    accentSoft: "rgba(30, 64, 175, 0.11)",
    accentBorder: "rgba(30, 64, 175, 0.38)",
    glowAColor: "rgba(100, 116, 139, 0.20)",
    glowBColor: "rgba(96, 165, 250, 0.18)",
    conicColors: ["rgba(148, 163, 184, 0.20)", "rgba(255, 255, 255, 0.24)", "rgba(96, 165, 250, 0.16)"],
    prismColor: "rgba(51, 65, 85, 0.20)",
  },
  {
    name: "Glacier Cerulean",
    hueRotateDeg: -18,
    saturate: 1.12,
    accentColor: "#0369A1",
    accentSoft: "rgba(3, 105, 161, 0.11)",
    accentBorder: "rgba(3, 105, 161, 0.40)",
    glowAColor: "rgba(14, 165, 233, 0.22)",
    glowBColor: "rgba(99, 102, 241, 0.14)",
    conicColors: ["rgba(14, 165, 233, 0.18)", "rgba(255, 255, 255, 0.22)", "rgba(56, 189, 248, 0.16)"],
    prismColor: "rgba(2, 132, 199, 0.22)",
  },
  {
    name: "Silver Amethyst",
    hueRotateDeg: 46,
    saturate: 1.02,
    accentColor: "#6D28D9",
    accentSoft: "rgba(109, 40, 217, 0.11)",
    accentBorder: "rgba(109, 40, 217, 0.40)",
    glowAColor: "rgba(192, 132, 252, 0.22)",
    glowBColor: "rgba(96, 165, 250, 0.16)",
    conicColors: ["rgba(192, 132, 252, 0.18)", "rgba(255, 255, 255, 0.22)", "rgba(96, 165, 250, 0.15)"],
    prismColor: "rgba(124, 58, 237, 0.20)",
  },
];

const FLUTED_RIB_PITCHES = [10, 14, 18, 24, 32, 40];
const FLUTED_RIB_ANGLES = [90, 84, 96, 78, 102, 87, 93];
const BLOCK_TILE_SIZES: Array<[number, number]> = [
  [38, 38],
  [50, 50],
  [64, 64],
  [80, 80],
  [62, 44],
  [46, 66],
];

/**
 * Deterministic FNV-1a 32-bit hash for stable SSR/CSR slug seeding.
 */
export function hashSlugToUint32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Deterministic Mulberry32 PRNG returning floats in [0, 1).
 */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function range(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length) % list.length];
}

const CATEGORY_PALETTE_OFFSET: Partial<Record<TrendCategory, number>> = {
  "ai-models": 1,
  agents: 2,
  "dev-tools": 0,
  "open-source": 3,
  infra: 5,
  product: 4,
  industry: 6,
};

/**
 * Builds a deterministic, visually unmistakable per-card optical pattern
 * seeded from `slug` + `themeId`. Ensures even cards sharing the exact same
 * studio texture and template exhibit distinct framing, refractive lighting,
 * and procedural optical geometry across DOM and Canvas 2D export.
 */
export function getCardVisualPattern(
  slug: string,
  themeId: CardNewsThemeId,
  category?: TrendCategory
): CardVisualPattern {
  const seed = hashSlugToUint32(`${slug}::${themeId}`);
  const rng = createSeededRng(seed);
  const isDark = themeId === "fluted-glass" || themeId === "liquid-chrome";
  const palettePool = isDark ? DARK_OPTICAL_PALETTES : LIGHT_OPTICAL_PALETTES;

  const catBias = category ? (CATEGORY_PALETTE_OFFSET[category] ?? 0) : 0;
  const paletteIdx =
    (Math.floor(rng() * palettePool.length) + catBias) % palettePool.length;
  const palette = palettePool[paletteIdx];

  // 1. Artwork framing & orientation
  const objectPositionX = Math.round(range(rng, 12, 88));
  const objectPositionY = Math.round(range(rng, 10, 90));
  const zoom = round1(range(rng, 1.15, 1.52));
  const flipX: 1 | -1 = rng() < 0.5 ? 1 : -1;
  // Vertical mirroring looks great on fluted-glass, glass-block, and occasional liquid waves
  const flipY: 1 | -1 =
    themeId === "liquid-chrome"
      ? rng() < 0.35
        ? -1
        : 1
      : rng() < 0.45
        ? -1
        : 1;
  const imgRotateDeg =
    themeId === "glass-block" ? 0 : round1(range(rng, -3.5, 3.5));

  // 2. Multi-point caustic light gradients & subtle per-card tint variation
  const hueJitter = Math.round(range(rng, -10, 10));
  const satJitter = round1(range(rng, -0.06, 0.08));

  const glowA: PatternGlow = {
    x: Math.round(range(rng, 12, 88)),
    y: Math.round(range(rng, 14, 52)),
    radius: Math.round(range(rng, 44, 68)),
    color: palette.glowAColor,
  };
  const glowB: PatternGlow = {
    x: Math.round(range(rng, 14, 86)),
    y: Math.round(range(rng, 54, 92)),
    radius: Math.round(range(rng, 42, 66)),
    color: palette.glowBColor,
  };

  const conicCenterX = Math.round(range(rng, 18, 82));
  const conicCenterY = Math.round(range(rng, 20, 80));
  const conicAngleDeg = Math.round(range(rng, 0, 359));
  const sheenAngleDeg = Math.round(range(rng, 108, 162));

  // 3a. Fluted glass procedural optical ribs & prism band
  const fluted: FlutedPatternLayer = {
    ribPitchPx: pick(rng, FLUTED_RIB_PITCHES),
    ribAngleDeg: pick(rng, FLUTED_RIB_ANGLES),
    ribOpacity: round1(range(rng, 0.24, 0.44)),
    prismBandX: Math.round(range(rng, 14, 78)),
    prismBandWidth: Math.round(range(rng, 14, 28)),
    prismAngleDeg: Math.round(range(rng, -16, 16)),
    prismColor: palette.prismColor,
    secondaryBandX: Math.round(range(rng, 12, 86)),
  };

  // 3b. Liquid glass procedural refraction orbs & caustic rings
  const orbCount = 3 + Math.floor(rng() * 2); // 3..4 orbs
  const orbs: LiquidOrb[] = [];
  for (let i = 0; i < orbCount; i += 1) {
    orbs.push({
      cx: Math.round(range(rng, 48, 352)),
      cy: Math.round(range(rng, 68, 435)),
      r: Math.round(range(rng, 32, 92)),
      ringWidth: round1(range(rng, 1.2, 2.4)),
      opacity: round1(range(rng, 0.34, 0.62)),
      tint: i % 2 === 0 ? palette.glowAColor : palette.glowBColor,
    });
  }
  const liquid: LiquidPatternLayer = {
    orbs,
    sweepAngleDeg: Math.round(range(rng, 114, 158)),
    sweepOffset: Math.round(range(rng, 22, 74)),
  };

  // 3c. Liquid chrome procedural fluid contour ribbons
  const waveCount = 3 + Math.floor(rng() * 2); // 3..4 contour curves
  const waves: ChromeWave[] = [];
  for (let i = 0; i < waveCount; i += 1) {
    waves.push({
      yBase: Math.round(135 + i * 78 + range(rng, -24, 24)),
      amp: Math.round(range(rng, 22, 58)),
      phase: round1(range(rng, 0, Math.PI * 2)),
      strokeWidth: round1(range(rng, 1.4, 3.0)),
      opacity: round1(range(rng, 0.22, 0.44)),
      color: i % 2 === 0 ? palette.accentColor : "#F8FAFC",
    });
  }
  const chrome: ChromePatternLayer = {
    waves,
    highlightX: Math.round(range(rng, 18, 82)),
    highlightY: Math.round(range(rng, 20, 78)),
  };

  // 3d. Glass block procedural architectural grid & asymmetric lit crystal cells
  const [tileW, tileH] = pick(rng, BLOCK_TILE_SIZES);
  const offsetX = Math.round(range(rng, 0, tileW - 1));
  const offsetY = Math.round(range(rng, 0, tileH - 1));
  const maxCols = Math.max(4, Math.floor(400 / tileW));
  const maxRows = Math.max(5, Math.floor(500 / tileH));
  const litCellCount = 4 + Math.floor(rng() * 3); // 4..6 cells
  const litCells: GlassBlockLitCell[] = [];
  const usedCells = new Set<string>();
  for (let i = 0; i < litCellCount * 2 && litCells.length < litCellCount; i += 1) {
    const col = Math.floor(rng() * maxCols);
    const row = Math.floor(rng() * maxRows);
    const key = `${col}:${row}`;
    if (usedCells.has(key)) continue;
    usedCells.add(key);
    litCells.push({
      col,
      row,
      tint: litCells.length % 2 === 0 ? palette.glowAColor : palette.glowBColor,
      opacity: round1(range(rng, 0.45, 0.85)),
    });
  }
  const block: BlockPatternLayer = {
    tileW,
    tileH,
    offsetX,
    offsetY,
    litCells,
  };

  return {
    seed,
    themeId,
    paletteName: palette.name,
    objectPositionX,
    objectPositionY,
    zoom,
    flipX,
    flipY,
    imgRotateDeg,
    hueRotateDeg: palette.hueRotateDeg + hueJitter,
    saturate: Math.max(0.68, Math.min(1.22, round1(palette.saturate + satJitter))),
    accentColor: palette.accentColor,
    accentSoft: palette.accentSoft,
    accentBorder: palette.accentBorder,
    glowA,
    glowB,
    conicCenterX,
    conicCenterY,
    conicAngleDeg,
    conicColors: palette.conicColors,
    sheenAngleDeg,
    fluted,
    liquid,
    chrome,
    block,
  };
}
