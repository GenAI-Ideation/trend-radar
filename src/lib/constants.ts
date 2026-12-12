import type {
  EditionSlot,
  SignalStrength,
  SourcePlatform,
  TrendCategory,
} from "@/db/schema";

export const SITE_NAME = "TREND RADAR";
export const SITE_TAGLINE = "로컬 에이전트가 직접 읽고 골라낸 AI · 기술 트렌드 브리핑";
export const SITE_DESCRIPTION =
  "GeekNews, Hacker News, X, Threads의 핵심 AI·개발·인프라 신호를 로컬 에이전트가 직접 읽고 한국어로 큐레이션하는 데일리 테크 브리핑 서비스.";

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

export const EDITION_SLOTS: Record<
  EditionSlot,
  { label: string; timeLabel: string; shortLabel: string }
> = {
  morning: { label: "모닝 에디션", timeLabel: "오전 08:00", shortLabel: "오전" },
  midday: { label: "미드데이 에디션", timeLabel: "정오 12:00", shortLabel: "정오" },
  evening: { label: "이브닝 에디션", timeLabel: "저녁 18:00", shortLabel: "저녁" },
  night: { label: "나이트 에디션", timeLabel: "심야 22:00", shortLabel: "심야" },
  special: { label: "스페셜 리포트", timeLabel: "특별판", shortLabel: "특집" },
};

export const CATEGORY_META: Record<
  TrendCategory,
  { label: string; shortLabel: string; description: string }
> = {
  "ai-models": {
    label: "AI 모델",
    shortLabel: "AI 모델",
    description: "프론티어 모델, 오픈 웨이트, 추론·멀티모달 연구",
  },
  agents: {
    label: "에이전트",
    shortLabel: "에이전트",
    description: "코딩 에이전트, MCP, 워크플로 오케스트레이션",
  },
  "dev-tools": {
    label: "개발도구",
    shortLabel: "개발도구",
    description: "에디터, 프레임워크, CLI, 테스트·빌드 도구",
  },
  infra: {
    label: "인프라",
    shortLabel: "인프라",
    description: "클라우드, GPU, DB, 런타임, 분산 시스템",
  },
  product: {
    label: "프로덕트",
    shortLabel: "프로덕트",
    description: "신규 런칭, UX 혁신, 실전 AI 제품 사례",
  },
  "open-source": {
    label: "오픈소스",
    shortLabel: "오픈소스",
    description: "주목받는 OSS 릴리즈, 라이브러리, 생태계 이슈",
  },
  industry: {
    label: "업계",
    shortLabel: "업계",
    description: "투자, 정책, 조직 변화, 빅테크 전략",
  },
};

export const CATEGORY_LIST = Object.keys(CATEGORY_META) as TrendCategory[];

export const SOURCE_META: Record<
  SourcePlatform,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  geeknews: {
    label: "GeekNews",
    shortLabel: "GN",
    badgeClass:
      "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
  },
  hackernews: {
    label: "Hacker News",
    shortLabel: "HN",
    badgeClass:
      "bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/70",
  },
  x: {
    label: "X",
    shortLabel: "X",
    badgeClass:
      "bg-zinc-100 text-zinc-800 border-zinc-300 dark:bg-zinc-800/80 dark:text-zinc-200 dark:border-zinc-700",
  },
  threads: {
    label: "Threads",
    shortLabel: "Threads",
    badgeClass:
      "bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70",
  },
  web: {
    label: "Web",
    shortLabel: "Web",
    badgeClass:
      "bg-stone-100 text-stone-700 border-stone-200 dark:bg-stone-800/70 dark:text-stone-300 dark:border-stone-700",
  },
};

export const SOURCE_LIST: SourcePlatform[] = [
  "geeknews",
  "hackernews",
  "x",
  "threads",
  "web",
];

export const SIGNAL_META: Record<
  SignalStrength,
  { label: string; dotClass: string; badgeClass: string }
> = {
  breaking: {
    label: "속보",
    dotClass: "bg-rose-600 dark:bg-rose-400",
    badgeClass:
      "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70",
  },
  trending: {
    label: "급상승",
    dotClass: "bg-amber-500 dark:bg-amber-400",
    badgeClass:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
  },
  notable: {
    label: "주목",
    dotClass: "bg-emerald-600 dark:bg-emerald-400",
    badgeClass:
      "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
  },
  "deep-read": {
    label: "심층 읽기",
    dotClass: "bg-sky-600 dark:bg-sky-400",
    badgeClass:
      "bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70",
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
