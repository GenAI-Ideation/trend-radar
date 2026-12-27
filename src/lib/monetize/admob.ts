import {
  getRuntimeEnvironment,
  monetizeConfig,
  type AdMobConfig,
  type RuntimeEnvironment,
  type RuntimePlatform,
} from "./config";
import { trackMonetizeEvent } from "./analytics";
import {
  detectRuntimePlatform,
  isNativeCapacitorApp,
  type CapacitorGlobalLike,
} from "./native-shell";

export type NativeAdFormat = "banner" | "interstitial" | "rewarded";
export type BannerPosition = "top" | "bottom";
export type AttAuthorizationStatus =
  | "authorized"
  | "denied"
  | "restricted"
  | "not_determined"
  | "not_applicable";
export type UmpConsentStatus =
  | "obtained"
  | "not_required"
  | "required"
  | "unknown"
  | "not_applicable";

/**
 * Official Google AdMob test App IDs and Ad Unit IDs.
 * Enforced in all non-production builds when forceTestAdsInNonProd is true.
 */
export const GOOGLE_TEST_APP_IDS = {
  ios: "ca-app-pub-3940256099942544~1458002511",
  android: "ca-app-pub-3940256099942544~3347511713",
} as const;

export const GOOGLE_TEST_AD_UNITS = {
  ios: {
    banner: "ca-app-pub-3940256099942544/2934735716",
    interstitial: "ca-app-pub-3940256099942544/4411468910",
    rewarded: "ca-app-pub-3940256099942544/1712485313",
  },
  android: {
    banner: "ca-app-pub-3940256099942544/6300978111",
    interstitial: "ca-app-pub-3940256099942544/1033173712",
    rewarded: "ca-app-pub-3940256099942544/5224354917",
  },
} as const;

export interface CapacitorAdMobPluginLike {
  initialize(options?: Record<string, unknown>): Promise<void>;
  trackingAuthorizationStatus?(): Promise<{ status: string }>;
  requestTrackingAuthorization?(): Promise<void>;
  requestConsentInfo?(
    options?: Record<string, unknown>
  ): Promise<{ status?: string; isConsentFormAvailable?: boolean }>;
  showConsentForm?(): Promise<{ status?: string }>;
  showBanner(options: Record<string, unknown>): Promise<void>;
  hideBanner(): Promise<void>;
  prepareInterstitial(options: Record<string, unknown>): Promise<void>;
  showInterstitial(): Promise<void>;
}

export interface AdMobInitResult {
  initialized: boolean;
  skippedReason?: "disabled" | "web_fallback" | "plugin_unavailable";
  attStatus: AttAuthorizationStatus;
  umpStatus: UmpConsentStatus;
  isTestMode: boolean;
  sequence: string[];
}

export interface ResolvedAdUnit {
  adUnitId: string;
  isTestAd: boolean;
  reason:
    | "production_unit"
    | "non_prod_guard"
    | "web_fallback"
    | "missing_or_placeholder_unit";
}

const VALID_AD_UNIT_REGEX = /^ca-app-pub-\d{16}\/\d{10}$/;

function isPlaceholderOrInvalidUnit(unitId: string | undefined): boolean {
  if (!unitId) return true;
  if (
    /YOUR_|EXAMPLE|PLACEHOLDER|0000000000|1234567890123456|3940256099942544/i.test(
      unitId
    )
  ) {
    return true;
  }
  return !VALID_AD_UNIT_REGEX.test(unitId);
}

function getRuntimeCapacitorAdMobPlugin(): CapacitorAdMobPluginLike | null {
  const win = globalThis as unknown as { Capacitor?: CapacitorGlobalLike };
  const plugin = win.Capacitor?.Plugins?.AdMob as
    | CapacitorAdMobPluginLike
    | undefined;
  if (!plugin || typeof plugin.initialize !== "function") {
    return null;
  }
  return plugin;
}

export class AdMobBridgeController {
  private readonly config: AdMobConfig;
  private readonly platform: RuntimePlatform;
  private readonly environment: RuntimeEnvironment;
  private readonly isNativeBuild: boolean;
  private readonly interstitialCooldownMs: number;
  private readonly pluginOverride?: CapacitorAdMobPluginLike | null;

  private initialized = false;
  private lastInterstitialShownAt: number | null = null;

  constructor(options?: {
    config?: AdMobConfig;
    platform?: RuntimePlatform;
    environment?: RuntimeEnvironment;
    isNativeBuild?: boolean;
    plugin?: CapacitorAdMobPluginLike | null;
  }) {
    this.config = options?.config ?? monetizeConfig.monetization.admob;
    this.platform = options?.platform ?? detectRuntimePlatform();
    this.isNativeBuild =
      options?.isNativeBuild ??
      (this.platform !== "web" && isNativeCapacitorApp());
    this.environment = options?.environment ?? getRuntimeEnvironment();
    this.interstitialCooldownMs =
      (this.config.interstitialCooldownSec ?? 120) * 1000;
    this.pluginOverride = options?.plugin;
  }

  private getPlugin(): CapacitorAdMobPluginLike | null {
    if (this.pluginOverride !== undefined) return this.pluginOverride;
    return getRuntimeCapacitorAdMobPlugin();
  }

  /**
   * Safety guard: forces Google official test ad IDs in non-production builds
   * to prevent AdMob invalid-traffic account suspension during dev/QA.
   */
  isUsingTestAds(): boolean {
    if (this.platform === "web" || !this.isNativeBuild) {
      return true;
    }
    if (this.environment !== "production") {
      return (
        this.config.forceTestAdsInNonProd !== false ||
        this.environment === "development" ||
        this.environment === "test"
      );
    }
    return false;
  }

  resolveAdUnitId(format: NativeAdFormat): ResolvedAdUnit {
    const testPlatform = this.platform === "ios" ? "ios" : "android";
    const testUnitId = GOOGLE_TEST_AD_UNITS[testPlatform][format];

    if (this.platform === "web" || !this.isNativeBuild) {
      return { adUnitId: testUnitId, isTestAd: true, reason: "web_fallback" };
    }
    if (this.isUsingTestAds()) {
      return { adUnitId: testUnitId, isTestAd: true, reason: "non_prod_guard" };
    }

    const pair = this.config.units[format];
    const configuredUnitId =
      this.platform === "ios" ? pair?.ios : pair?.android;
    if (isPlaceholderOrInvalidUnit(configuredUnitId)) {
      return {
        adUnitId: testUnitId,
        isTestAd: true,
        reason: "missing_or_placeholder_unit",
      };
    }

    return {
      adUnitId: configuredUnitId!,
      isTestAd: false,
      reason: "production_unit",
    };
  }

  /**
   * Enforced native consent & init sequence:
   * 1) iOS ATT (App Tracking Transparency)
   * 2) Google UMP (GDPR / EEA consent)
   * 3) AdMob SDK initialize
   *
   * On regular web browsers this is a guaranteed safe no-op.
   */
  async initialize(): Promise<AdMobInitResult> {
    const sequence: string[] = [];
    const isTestMode = this.isUsingTestAds();

    if (!this.config.enabled) {
      return {
        initialized: false,
        skippedReason: "disabled",
        attStatus: "not_applicable",
        umpStatus: "not_applicable",
        isTestMode,
        sequence,
      };
    }

    if (this.platform === "web" || !this.isNativeBuild) {
      return {
        initialized: false,
        skippedReason: "web_fallback",
        attStatus: "not_applicable",
        umpStatus: "not_applicable",
        isTestMode: true,
        sequence,
      };
    }

    const plugin = this.getPlugin();
    if (!plugin) {
      return {
        initialized: false,
        skippedReason: "plugin_unavailable",
        attStatus: "not_applicable",
        umpStatus: "not_applicable",
        isTestMode,
        sequence,
      };
    }

    if (this.initialized) {
      return {
        initialized: true,
        attStatus: this.platform === "ios" ? "authorized" : "not_applicable",
        umpStatus: "obtained",
        isTestMode,
        sequence: ["already_initialized"],
      };
    }

    let attStatus: AttAuthorizationStatus = "not_applicable";
    if (this.platform === "ios" && plugin.requestTrackingAuthorization) {
      sequence.push("ios_att");
      try {
        await plugin.requestTrackingAuthorization();
        if (plugin.trackingAuthorizationStatus) {
          const res = await plugin.trackingAuthorizationStatus();
          const normalized = res.status.toLowerCase();
          if (
            normalized === "authorized" ||
            normalized === "denied" ||
            normalized === "restricted"
          ) {
            attStatus = normalized;
          } else {
            attStatus = "not_determined";
          }
        }
      } catch {
        attStatus = "not_determined";
      }
    }

    let umpStatus: UmpConsentStatus = "not_applicable";
    if (plugin.requestConsentInfo) {
      sequence.push("google_ump_update");
      try {
        const info = await plugin.requestConsentInfo();
        const raw = (info.status ?? "").toLowerCase();
        umpStatus =
          raw === "obtained" || raw === "not_required" || raw === "required"
            ? raw
            : "unknown";
        if (
          info.isConsentFormAvailable &&
          umpStatus === "required" &&
          plugin.showConsentForm
        ) {
          sequence.push("google_ump_form");
          const formRes = await plugin.showConsentForm();
          umpStatus =
            (formRes.status ?? "").toLowerCase() === "obtained"
              ? "obtained"
              : "unknown";
        }
      } catch {
        umpStatus = "unknown";
      }
    }

    sequence.push("admob_initialize");
    await plugin.initialize({
      initializeForTesting: isTestMode,
      testingDevices: [],
      tagForUnderAgeOfConsent: false,
    });
    this.initialized = true;

    return {
      initialized: true,
      attStatus,
      umpStatus,
      isTestMode,
      sequence,
    };
  }

  async showBanner(position: BannerPosition = "bottom", margin = 0): Promise<boolean> {
    if (!this.config.enabled || this.platform === "web" || !this.isNativeBuild) {
      return false;
    }
    const plugin = this.getPlugin();
    if (!plugin) return false;

    const resolved = this.resolveAdUnitId("banner");
    try {
      if (!this.initialized) {
        await this.initialize();
      }
      await plugin.showBanner({
        adId: resolved.adUnitId,
        isTesting: resolved.isTestAd,
        position: position === "top" ? "TOP_CENTER" : "BOTTOM_CENTER",
        margin,
      });
      trackMonetizeEvent("ad_impression", {
        format: "banner",
        adUnitId: resolved.adUnitId,
        isTestAd: resolved.isTestAd,
        platform: this.platform,
      });
      return true;
    } catch {
      return false;
    }
  }

  async hideBanner(): Promise<void> {
    if (!this.config.enabled || this.platform === "web" || !this.isNativeBuild) {
      return;
    }
    const plugin = this.getPlugin();
    if (!plugin) return;
    try {
      await plugin.hideBanner();
    } catch {
      // Ignore hide errors.
    }
  }

  async showInterstitial(): Promise<boolean> {
    if (!this.config.enabled || this.platform === "web" || !this.isNativeBuild) {
      return false;
    }
    const plugin = this.getPlugin();
    if (!plugin) return false;

    const now = Date.now();
    if (
      this.lastInterstitialShownAt !== null &&
      now - this.lastInterstitialShownAt < this.interstitialCooldownMs
    ) {
      return false;
    }

    const resolved = this.resolveAdUnitId("interstitial");
    try {
      if (!this.initialized) {
        await this.initialize();
      }
      await plugin.prepareInterstitial({
        adId: resolved.adUnitId,
        isTesting: resolved.isTestAd,
      });
      await plugin.showInterstitial();
      this.lastInterstitialShownAt = now;
      trackMonetizeEvent("ad_impression", {
        format: "interstitial",
        adUnitId: resolved.adUnitId,
        isTestAd: resolved.isTestAd,
        platform: this.platform,
      });
      return true;
    } catch {
      return false;
    }
  }
}

let singletonAdMob: AdMobBridgeController | null = null;

export function getAdMobClient(): AdMobBridgeController {
  if (!singletonAdMob) {
    singletonAdMob = new AdMobBridgeController();
  }
  return singletonAdMob;
}
