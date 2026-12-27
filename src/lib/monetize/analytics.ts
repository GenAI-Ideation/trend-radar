import {
  getGaMeasurementId,
  isConsoleAnalyticsEnabled,
  monetizeConfig,
  type RuntimePlatform,
} from "./config";

export type AdFormat = "banner" | "interstitial" | "rewarded" | "web_display";

export interface AnalyticsEventMap {
  app_open: {
    platform: RuntimePlatform;
    appVersion?: string;
    isFirstLaunch?: boolean;
  };
  core_action: {
    actionName: string;
    screen?: string;
    value?: number;
  };
  ad_impression: {
    format: AdFormat;
    adUnitId: string;
    isTestAd: boolean;
    platform: RuntimePlatform;
    placement?: string;
  };
  ad_reward_earned: {
    adUnitId: string;
    rewardType: string;
    rewardAmount: number;
    isTestAd: boolean;
    platform: RuntimePlatform;
  };
  paywall_view: {
    placement: string;
    offeringId?: string;
  };
  purchase_started: {
    productId: string;
    provider: string;
    currency?: string;
    amount?: number;
  };
  purchase_completed: {
    productId: string;
    provider: string;
    currency: string;
    amount: number;
    entitlementId?: string;
  };
}

export type AnalyticsEventName = keyof AnalyticsEventMap;

export interface AnalyticsAdapter {
  readonly name: string;
  track<K extends AnalyticsEventName>(
    name: K,
    properties: AnalyticsEventMap[K] & Record<string, unknown>
  ): void;
}

export class ConsoleAnalyticsAdapter implements AnalyticsAdapter {
  readonly name = "console";

  track<K extends AnalyticsEventName>(
    name: K,
    properties: AnalyticsEventMap[K] & Record<string, unknown>
  ): void {
    if (typeof console !== "undefined" && typeof console.info === "function") {
      console.info(`[trend-radar:analytics] ${name}`, properties);
    }
  }
}

interface GtagWindowLike {
  gtag?: (
    command: string,
    eventName: string,
    params?: Record<string, unknown>
  ) => void;
}

export class GA4AnalyticsAdapter implements AnalyticsAdapter {
  readonly name = "ga4";
  private readonly measurementId: string;

  constructor(measurementId: string) {
    this.measurementId = measurementId;
  }

  track<K extends AnalyticsEventName>(
    name: K,
    properties: AnalyticsEventMap[K] & Record<string, unknown>
  ): void {
    const win = globalThis as unknown as GtagWindowLike;
    if (typeof win.gtag === "function") {
      win.gtag("event", name, {
        ...properties,
        send_to: this.measurementId,
      });
    }
  }
}

export class AnalyticsTracker {
  private readonly adapters: AnalyticsAdapter[];
  private readonly defaultProperties: Record<string, unknown>;

  constructor(
    adapters: AnalyticsAdapter[],
    defaultProperties: Record<string, unknown> = {}
  ) {
    this.adapters = adapters;
    this.defaultProperties = defaultProperties;
  }

  track<K extends AnalyticsEventName>(
    name: K,
    properties: AnalyticsEventMap[K]
  ): void {
    if (this.adapters.length === 0) return;
    const merged = {
      ...this.defaultProperties,
      ...properties,
    } as AnalyticsEventMap[K] & Record<string, unknown>;

    for (const adapter of this.adapters) {
      try {
        adapter.track(name, merged);
      } catch {
        // Analytics must never interrupt editorial reading or app UX.
      }
    }
  }
}

let singletonTracker: AnalyticsTracker | null = null;

export function getMonetizeAnalytics(): AnalyticsTracker {
  if (singletonTracker) return singletonTracker;

  const adapters: AnalyticsAdapter[] = [];
  const gaId = getGaMeasurementId();
  if (gaId) {
    adapters.push(new GA4AnalyticsAdapter(gaId));
  }
  if (isConsoleAnalyticsEnabled()) {
    adapters.push(new ConsoleAnalyticsAdapter());
  }

  singletonTracker = new AnalyticsTracker(adapters, {
    app_slug: monetizeConfig.app.slug,
    monetize_track: monetizeConfig.track,
  });

  return singletonTracker;
}

export function trackMonetizeEvent<K extends AnalyticsEventName>(
  name: K,
  properties: AnalyticsEventMap[K]
): void {
  getMonetizeAnalytics().track(name, properties);
}
