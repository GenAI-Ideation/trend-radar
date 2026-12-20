import type {
  EditionSlot,
  SignalStrength,
  SourcePlatform,
  TrendCategory,
} from "@/db/schema";

export const SITE_NAME = "TREND RADAR";
export const SITE_TAGLINE = "지능 폭발의 최전선을 관측하는 AI · 기술 시그널 관측소";
export const SITE_DESCRIPTION =
  "GeekNews, Hacker News, Reddit, 아카라이브, X, Threads의 기술 소식을 매시간 살펴봅니다. 한국어 브리핑과 직접 검증한 실험 결과를 만나보세요.";

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}

const EDITION_SLOTS = {
  morning: {
    label: "모닝 에디션",
    timeLabel: "08:00 KST",
    shortLabel: "오전",
    code: "MORNING",
  },
  midday: {
    label: "미드데이 에디션",
    timeLabel: "12:00 KST",
    shortLabel: "정오",
    code: "MIDDAY",
  },
  evening: {
    label: "이브닝 에디션",
    timeLabel: "18:00 KST",
    shortLabel: "저녁",
    code: "EVENING",
  },
  night: {
    label: "나이트 에디션",
    timeLabel: "22:00 KST",
    shortLabel: "심야",
    code: "NIGHT",
  },
  special: {
    label: "스페셜 리포트",
    timeLabel: "SPECIAL",
    shortLabel: "특집",
    code: "SPECIAL",
  },
};

export function getEditionSlot(slot: EditionSlot) {
  if (slot in EDITION_SLOTS) return EDITION_SLOTS[slot as keyof typeof EDITION_SLOTS];
  const hour = slot.slice(1);
  return {
    label: `${hour}시 브리핑`,
    timeLabel: `${hour}:00 KST`,
    shortLabel: `${hour}시`,
    code: slot.toUpperCase(),
  };
}

export const CATEGORY_META: Record<
  TrendCategory,
  {
    label: string;
    shortLabel: string;
    description: string;
    color: string;
    glow: string;
  }
> = {
  "ai-models": {
    label: "AI 모델",
    shortLabel: "AI 모델",
    description: "프론티어 모델, 오픈 웨이트, 추론·멀티모달 연구",
    color: "#22D3EE",
    glow: "rgba(34, 211, 238, 0.35)",
  },
  agents: {
    label: "에이전트",
    shortLabel: "에이전트",
    description: "코딩 에이전트, MCP, 워크플로 오케스트레이션",
    color: "#FBBF24",
    glow: "rgba(251, 191, 36, 0.35)",
  },
  "dev-tools": {
    label: "개발도구",
    shortLabel: "개발도구",
    description: "에디터, 프레임워크, CLI, 테스트·빌드 도구",
    color: "#38BDF8",
    glow: "rgba(56, 189, 248, 0.35)",
  },
  infra: {
    label: "인프라",
    shortLabel: "인프라",
    description: "클라우드, GPU, DB, 런타임, 분산 시스템",
    color: "#34D399",
    glow: "rgba(52, 211, 153, 0.35)",
  },
  product: {
    label: "프로덕트",
    shortLabel: "프로덕트",
    description: "신규 런칭, UX 혁신, 실전 AI 제품 사례",
    color: "#FB7185",
    glow: "rgba(251, 113, 133, 0.35)",
  },
  "open-source": {
    label: "오픈소스",
    shortLabel: "오픈소스",
    description: "주목받는 OSS 릴리즈, 라이브러리, 생태계 이슈",
    color: "#2DD4BF",
    glow: "rgba(45, 212, 191, 0.35)",
  },
  industry: {
    label: "업계",
    shortLabel: "업계",
    description: "투자, 정책, 조직 변화, 빅테크 전략",
    color: "#F59E0B",
    glow: "rgba(245, 158, 11, 0.35)",
  },
};

export const CATEGORY_LIST = Object.keys(CATEGORY_META) as TrendCategory[];

export const SOURCE_META: Record<
  SourcePlatform,
  { label: string; shortLabel: string; color: string; badgeClass: string }
> = {
  geeknews: {
    label: "GeekNews",
    shortLabel: "GN",
    color: "#34D399",
    badgeClass:
      "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300",
  },
  hackernews: {
    label: "Hacker News",
    shortLabel: "HN",
    color: "#F59E0B",
    badgeClass:
      "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:border-amber-400/35 dark:bg-amber-400/10 dark:text-amber-300",
  },
  reddit: {
    label: "Reddit",
    shortLabel: "RD",
    color: "#FB923C",
    badgeClass:
      "border-orange-500/35 bg-orange-500/10 text-orange-700 dark:text-orange-300",
  },
  arcalive: {
    label: "아카라이브",
    shortLabel: "AR",
    color: "#818CF8",
    badgeClass:
      "border-indigo-500/35 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  },
  x: {
    label: "X",
    shortLabel: "X",
    color: "#22D3EE",
    badgeClass:
      "border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:border-cyan-400/30 dark:bg-cyan-400/10 dark:text-cyan-300",
  },
  threads: {
    label: "Threads",
    shortLabel: "TH",
    color: "#FB7185",
    badgeClass:
      "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:border-rose-400/30 dark:bg-rose-400/10 dark:text-rose-300",
  },
  web: {
    label: "Web",
    shortLabel: "WEB",
    color: "#94A3B8",
    badgeClass:
      "border-slate-400/35 bg-slate-500/10 text-slate-700 dark:border-slate-500/35 dark:bg-slate-500/10 dark:text-slate-300",
  },
};

export const SOURCE_LIST: SourcePlatform[] = [
  "geeknews",
  "hackernews",
  "reddit",
  "arcalive",
  "x",
  "threads",
  "web",
];

export const SIGNAL_META: Record<
  SignalStrength,
  {
    label: string;
    code: string;
    color: string;
    dotClass: string;
    badgeClass: string;
  }
> = {
  breaking: {
    label: "속보",
    code: "BREAKING",
    color: "#FB7185",
    dotClass: "bg-rose-500 dark:bg-rose-400",
    badgeClass:
      "border-rose-500/40 bg-rose-500/12 text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-300",
  },
  trending: {
    label: "급상승",
    code: "TRENDING",
    color: "#FBBF24",
    dotClass: "bg-amber-500 dark:bg-amber-400",
    badgeClass:
      "border-amber-500/40 bg-amber-500/12 text-amber-700 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300",
  },
  notable: {
    label: "주목",
    code: "NOTABLE",
    color: "#22D3EE",
    dotClass: "bg-cyan-500 dark:bg-cyan-400",
    badgeClass:
      "border-cyan-500/40 bg-cyan-500/12 text-cyan-700 dark:border-cyan-400/35 dark:bg-cyan-400/12 dark:text-cyan-300",
  },
  "deep-read": {
    label: "심층 읽기",
    code: "DEEP READ",
    color: "#34D399",
    dotClass: "bg-emerald-500 dark:bg-emerald-400",
    badgeClass:
      "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-400/12 dark:text-emerald-300",
  },
};

export const SIGNAL_LIST: SignalStrength[] = [
  "breaking",
  "trending",
  "notable",
  "deep-read",
];

export function formatKoreanDate(editionDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(editionDate);
  if (!match) return editionDate;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return `${year}년 ${month}월 ${day}일`;
}

export function formatCoordinateDate(editionDate: string): string {
  return editionDate.replaceAll("-", ".");
}

export function formatKstDateTime(value: Date | string | null | undefined): string {
  if (!value) return "미발행";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "미발행";
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function formatKstShortTime(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}
