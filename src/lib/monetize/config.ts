import rawConfig from "../../../monetize.config.json";

export type Locale = "ko" | "en";
export type MonetizationTrack = "ads" | "freemium" | "saas";
export type RuntimePlatform = "ios" | "android" | "web";
export type RuntimeEnvironment =
  | "development"
  | "staging"
  | "production"
  | "test";
export type AdPlacement = "home" | "briefing" | "trend";

export interface AdUnitPair {
  ios?: string;
  android?: string;
}

export interface AdMobConfig {
  enabled: boolean;
  publisherId: string;
  iosAppId: string;
  androidAppId: string;
  units: {
    banner?: AdUnitPair;
    interstitial?: AdUnitPair;
    rewarded?: AdUnitPair;
  };
  forceTestAdsInNonProd: boolean;
  interstitialCooldownSec?: number;
}

export interface AdSenseConfig {
  enabled: boolean;
  publisherId?: string;
  clientId?: string;
}

export interface NativeTabConfig {
  id: string;
  label: string;
  path: string;
  icon?: string;
}

export interface MonetizeConfig {
  app: {
    name: string;
    slug: string;
    bundleId: string;
    domain: string;
    webUrl: string;
    supportEmail: string;
    makerName: string;
    defaultLocale: Locale;
  };
  track: MonetizationTrack;
  monetization: {
    admob: AdMobConfig;
    adsense?: AdSenseConfig;
    payments?: {
      web?: { provider: string };
      iap?: { provider: string };
    };
    analytics?: {
      provider: "ga4" | "posthog" | "console" | "none";
      measurementId?: string;
    };
  };
  compliance: {
    collectsPersonalData: boolean;
    hasUserAccounts: boolean;
    hasAds: boolean;
    privacyEffectiveDate: string;
    accountDeletePath: string;
    attUsageDescriptionKo?: string;
    attUsageDescriptionEn?: string;
    dataCollectedTypes?: string[];
  };
  shell: {
    nativeTabs: NativeTabConfig[];
    offlineTitle: string;
    offlineMessage: string;
    enableHaptics: boolean;
    enableShare: boolean;
    enablePush: boolean;
    backgroundColor?: string;
    statusBarStyle?: "light" | "dark" | "default";
  };
  release: {
    iosTeamId: string;
    ascAppId: string;
    androidPackageName: string;
    playTrack: string;
  };
}

export const monetizeConfig = rawConfig as MonetizeConfig;

const ADSENSE_CLIENT_REGEX = /^ca-pub-\d{16}$/;
const ADSENSE_SLOT_REGEX = /^\d{6,16}$/;
const GA4_ID_REGEX = /^G-[A-Z0-9]{6,16}$/i;
const PLACEHOLDER_REGEX =
  /YOUR_|EXAMPLE|PLACEHOLDER|TODO|0000000000|1234567890123456|3940256099942544/i;

export function isValidAdSenseClientId(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!ADSENSE_CLIENT_REGEX.test(trimmed)) return false;
  if (PLACEHOLDER_REGEX.test(trimmed)) return false;
  return true;
}

export function isValidAdSenseSlotId(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!ADSENSE_SLOT_REGEX.test(trimmed)) return false;
  if (/^0+$/.test(trimmed)) return false;
  return true;
}

export function isValidGaMeasurementId(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!GA4_ID_REGEX.test(trimmed)) return false;
  if (/EXAMPLE|XXXX|PLACEHOLDER/i.test(trimmed)) return false;
  return true;
}

/**
 * Web AdSense only activates when NEXT_PUBLIC_ADSENSE_CLIENT_ID is explicitly set
 * to a real publisher client ID (ca-pub-xxxxxxxxxxxxxxxx).
 * Unset or Google sample test IDs safely disable web ad script loading.
 */
export function getAdSenseClientId(): string | null {
  if (!monetizeConfig.monetization.adsense?.enabled) return null;
  const envClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim();
  if (isValidAdSenseClientId(envClient)) {
    return envClient;
  }
  return null;
}

export function getAdSenseSlotId(
  placement: AdPlacement,
  explicitSlotId?: string
): string | null {
  if (isValidAdSenseSlotId(explicitSlotId)) {
    return explicitSlotId.trim();
  }
  const envMap: Record<AdPlacement, string | undefined> = {
    home: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME,
    briefing: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BRIEFING,
    trend: process.env.NEXT_PUBLIC_ADSENSE_SLOT_TREND,
  };
  const candidate = envMap[placement]?.trim();
  return isValidAdSenseSlotId(candidate) ? candidate : null;
}

export function getGaMeasurementId(): string | null {
  const fromEnv = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  if (isValidGaMeasurementId(fromEnv)) return fromEnv;
  const fromConfig = monetizeConfig.monetization.analytics?.measurementId?.trim();
  if (isValidGaMeasurementId(fromConfig)) return fromConfig;
  return null;
}

export function isConsoleAnalyticsEnabled(): boolean {
  return process.env.NEXT_PUBLIC_MONETIZE_ANALYTICS_CONSOLE === "true";
}

export function getRuntimeEnvironment(): RuntimeEnvironment {
  const raw = (
    process.env.NEXT_PUBLIC_VERCEL_ENV ??
    process.env.NODE_ENV ??
    "development"
  ).toLowerCase();
  if (raw === "production") return "production";
  if (raw === "preview" || raw === "staging") return "staging";
  if (raw === "test") return "test";
  return "development";
}
