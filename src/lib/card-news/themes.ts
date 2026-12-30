export type CardNewsThemeId =
  | "fluted-glass"
  | "liquid-glass"
  | "liquid-chrome"
  | "glass-block";

export interface CardNewsThemeSpec {
  id: CardNewsThemeId;
  label: string;
  shortLabel: string;
  tagline: string;
  isDark: boolean;
  studioImage: string;
  bg: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderSubtle: string;
  specularTop: string;
  innerHighlight: string;
  textPrimary: string;
  textMuted: string;
  textSubtle: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  accentBorder: string;
  ctaBg: string;
  ctaGradient?: string;
  ctaInk: string;
  error: string;
  errorSoft: string;
  errorBorder: string;
  coverScrim: string;
  innerScrim: string;
  closerScrim: string;
  canvasCoverStops: Array<[number, string]>;
  canvasInnerStops: Array<[number, string]>;
  swatchColors: [string, string, string];
}

export const DEFAULT_CARD_NEWS_THEME: CardNewsThemeId = "fluted-glass";

export const CARD_NEWS_THEMES: Record<CardNewsThemeId, CardNewsThemeSpec> = {
  "fluted-glass": {
    id: "fluted-glass",
    label: "리브드 글래스",
    shortLabel: "Fluted",
    tagline: "Fluted Glass Aurora",
    isDark: true,
    studioImage: "/studio/fluted-glass.jpg",
    bg: "#070E24",
    surface: "rgba(9, 18, 44, 0.68)",
    surfaceElevated: "rgba(12, 24, 58, 0.82)",
    border: "rgba(191, 219, 254, 0.30)",
    borderSubtle: "rgba(191, 219, 254, 0.18)",
    specularTop: "rgba(255, 255, 255, 0.48)",
    innerHighlight: "inset 0 1px 0 rgba(255, 255, 255, 0.34)",
    textPrimary: "#FFFFFF",
    textMuted: "#E4EFFD",
    textSubtle: "#C6D8EF",
    accent: "#7DD3FC",
    accentInk: "#0B1430",
    accentSoft: "rgba(125, 211, 252, 0.16)",
    accentBorder: "rgba(125, 211, 252, 0.56)",
    ctaBg: "#FFFFFF",
    ctaInk: "#0B1430",
    error: "#FB7185",
    errorSoft: "rgba(251, 113, 133, 0.18)",
    errorBorder: "rgba(251, 113, 133, 0.56)",
    coverScrim:
      "linear-gradient(180deg, rgba(6, 12, 32, 0.84) 0%, rgba(7, 14, 38, 0.62) 40%, rgba(8, 16, 42, 0.18) 66%, rgba(6, 12, 32, 0.72) 100%)",
    innerScrim:
      "linear-gradient(180deg, rgba(6, 12, 32, 0.74) 0%, rgba(7, 15, 40, 0.54) 50%, rgba(6, 12, 32, 0.76) 100%)",
    closerScrim:
      "linear-gradient(180deg, rgba(6, 12, 32, 0.82) 0%, rgba(7, 15, 40, 0.54) 48%, rgba(6, 12, 32, 0.78) 100%)",
    canvasCoverStops: [
      [0, "rgba(6, 12, 32, 0.84)"],
      [0.4, "rgba(7, 14, 38, 0.62)"],
      [0.68, "rgba(8, 16, 42, 0.18)"],
      [1, "rgba(6, 12, 32, 0.76)"],
    ],
    canvasInnerStops: [
      [0, "rgba(6, 12, 32, 0.76)"],
      [0.5, "rgba(7, 15, 40, 0.56)"],
      [1, "rgba(6, 12, 32, 0.78)"],
    ],
    swatchColors: ["#070E24", "#7DD3FC", "#6366F1"],
  },
  "liquid-glass": {
    id: "liquid-glass",
    label: "리퀴드 글래스",
    shortLabel: "Liquid",
    tagline: "Pearl Silver Optical",
    isDark: false,
    studioImage: "/studio/liquid-glass.jpg",
    bg: "#E8EEF6",
    surface: "rgba(255, 255, 255, 0.72)",
    surfaceElevated: "rgba(255, 255, 255, 0.86)",
    border: "rgba(255, 255, 255, 0.94)",
    borderSubtle: "rgba(13, 21, 38, 0.14)",
    specularTop: "rgba(255, 255, 255, 1)",
    innerHighlight: "inset 0 1px 0 rgba(255, 255, 255, 0.96)",
    textPrimary: "#0D1526",
    textMuted: "#1E293B",
    textSubtle: "#334155",
    accent: "#1D4ED8",
    accentInk: "#FFFFFF",
    accentSoft: "rgba(29, 78, 216, 0.10)",
    accentBorder: "rgba(29, 78, 216, 0.44)",
    ctaBg: "#0D1526",
    ctaInk: "#FFFFFF",
    error: "#BE123C",
    errorSoft: "rgba(190, 18, 60, 0.10)",
    errorBorder: "rgba(190, 18, 60, 0.46)",
    coverScrim:
      "linear-gradient(180deg, rgba(244, 248, 253, 0.76) 0%, rgba(244, 248, 253, 0.44) 40%, rgba(244, 248, 253, 0.06) 66%, rgba(236, 243, 251, 0.62) 100%)",
    innerScrim:
      "linear-gradient(180deg, rgba(241, 246, 252, 0.68) 0%, rgba(241, 246, 252, 0.46) 52%, rgba(237, 243, 251, 0.66) 100%)",
    closerScrim:
      "linear-gradient(180deg, rgba(244, 248, 253, 0.78) 0%, rgba(241, 246, 252, 0.46) 48%, rgba(236, 243, 251, 0.66) 100%)",
    canvasCoverStops: [
      [0, "rgba(244, 248, 253, 0.78)"],
      [0.42, "rgba(244, 248, 253, 0.44)"],
      [0.68, "rgba(244, 248, 253, 0.08)"],
      [1, "rgba(236, 243, 251, 0.68)"],
    ],
    canvasInnerStops: [
      [0, "rgba(241, 246, 252, 0.70)"],
      [0.5, "rgba(241, 246, 252, 0.48)"],
      [1, "rgba(237, 243, 251, 0.70)"],
    ],
    swatchColors: ["#E8EEF6", "#93C5FD", "#1D4ED8"],
  },
  "liquid-chrome": {
    id: "liquid-chrome",
    label: "리퀴드 크롬",
    shortLabel: "Chrome",
    tagline: "Midnight Velvet Metallic",
    isDark: true,
    studioImage: "/studio/liquid-chrome.jpg",
    bg: "#0B0917",
    surface: "rgba(15, 12, 32, 0.64)",
    surfaceElevated: "rgba(22, 18, 46, 0.80)",
    border: "rgba(226, 232, 240, 0.28)",
    borderSubtle: "rgba(226, 232, 240, 0.16)",
    specularTop: "rgba(248, 250, 252, 0.52)",
    innerHighlight: "inset 0 1px 0 rgba(248, 250, 252, 0.36)",
    textPrimary: "#F8FAFC",
    textMuted: "#E6E2F6",
    textSubtle: "#C8C1DF",
    accent: "#C4B5FD",
    accentInk: "#0F0C20",
    accentSoft: "rgba(196, 181, 253, 0.16)",
    accentBorder: "rgba(196, 181, 253, 0.52)",
    ctaBg: "#E2E8F0",
    ctaGradient:
      "linear-gradient(135deg, #FFFFFF 0%, #D8E0F0 45%, #F8FAFC 72%, #C4B5FD 100%)",
    ctaInk: "#0F0C20",
    error: "#FB7185",
    errorSoft: "rgba(251, 113, 133, 0.16)",
    errorBorder: "rgba(251, 113, 133, 0.55)",
    coverScrim:
      "linear-gradient(180deg, rgba(10, 8, 22, 0.72) 0%, rgba(12, 9, 26, 0.44) 40%, rgba(12, 9, 26, 0.08) 68%, rgba(10, 8, 22, 0.76) 100%)",
    innerScrim:
      "linear-gradient(180deg, rgba(10, 8, 22, 0.70) 0%, rgba(13, 10, 28, 0.52) 52%, rgba(10, 8, 22, 0.74) 100%)",
    closerScrim:
      "linear-gradient(180deg, rgba(10, 8, 22, 0.78) 0%, rgba(13, 10, 28, 0.52) 48%, rgba(10, 8, 22, 0.76) 100%)",
    canvasCoverStops: [
      [0, "rgba(10, 8, 22, 0.74)"],
      [0.4, "rgba(12, 9, 26, 0.44)"],
      [0.68, "rgba(12, 9, 26, 0.10)"],
      [1, "rgba(10, 8, 22, 0.80)"],
    ],
    canvasInnerStops: [
      [0, "rgba(10, 8, 22, 0.72)"],
      [0.5, "rgba(13, 10, 28, 0.54)"],
      [1, "rgba(10, 8, 22, 0.76)"],
    ],
    swatchColors: ["#0B0917", "#E2E8F0", "#C4B5FD"],
  },
  "glass-block": {
    id: "glass-block",
    label: "글래스 블록",
    shortLabel: "Block",
    tagline: "Architectural Crystal",
    isDark: false,
    studioImage: "/studio/glass-block.jpg",
    bg: "#EAF1FA",
    surface: "rgba(255, 255, 255, 0.76)",
    surfaceElevated: "rgba(255, 255, 255, 0.88)",
    border: "rgba(255, 255, 255, 0.95)",
    borderSubtle: "rgba(11, 18, 33, 0.14)",
    specularTop: "rgba(255, 255, 255, 1)",
    innerHighlight: "inset 0 1px 0 rgba(255, 255, 255, 0.98)",
    textPrimary: "#0B1221",
    textMuted: "#1E293B",
    textSubtle: "#334155",
    accent: "#2563EB",
    accentInk: "#FFFFFF",
    accentSoft: "rgba(37, 99, 235, 0.11)",
    accentBorder: "rgba(37, 99, 235, 0.46)",
    ctaBg: "#1D4ED8",
    ctaInk: "#FFFFFF",
    error: "#DC2626",
    errorSoft: "rgba(220, 38, 38, 0.10)",
    errorBorder: "rgba(220, 38, 38, 0.48)",
    coverScrim:
      "linear-gradient(180deg, rgba(246, 250, 255, 0.88) 0%, rgba(244, 248, 255, 0.74) 40%, rgba(240, 247, 255, 0.16) 68%, rgba(240, 247, 255, 0.70) 100%)",
    innerScrim:
      "linear-gradient(180deg, rgba(245, 249, 255, 0.74) 0%, rgba(241, 247, 255, 0.56) 52%, rgba(241, 247, 255, 0.72) 100%)",
    closerScrim:
      "linear-gradient(180deg, rgba(246, 250, 255, 0.86) 0%, rgba(242, 248, 255, 0.58) 48%, rgba(240, 247, 255, 0.72) 100%)",
    canvasCoverStops: [
      [0, "rgba(246, 250, 255, 0.88)"],
      [0.4, "rgba(244, 248, 255, 0.74)"],
      [0.68, "rgba(240, 247, 255, 0.18)"],
      [1, "rgba(240, 247, 255, 0.74)"],
    ],
    canvasInnerStops: [
      [0, "rgba(245, 249, 255, 0.76)"],
      [0.5, "rgba(241, 247, 255, 0.58)"],
      [1, "rgba(241, 247, 255, 0.76)"],
    ],
    swatchColors: ["#EAF1FA", "#60A5FA", "#2563EB"],
  },
};

export const CARD_NEWS_THEME_LIST: CardNewsThemeSpec[] = [
  CARD_NEWS_THEMES["fluted-glass"],
  CARD_NEWS_THEMES["liquid-glass"],
  CARD_NEWS_THEMES["liquid-chrome"],
  CARD_NEWS_THEMES["glass-block"],
];

export function isCardNewsThemeId(value: string): value is CardNewsThemeId {
  return value in CARD_NEWS_THEMES;
}
