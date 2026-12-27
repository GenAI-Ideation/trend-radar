import type { RuntimePlatform } from "./config";

export type HapticStyle =
  | "light"
  | "medium"
  | "heavy"
  | "selection"
  | "success"
  | "warning"
  | "error";

export interface SharePayload {
  title?: string;
  text?: string;
  url?: string;
  dialogTitle?: string;
}

export interface ShareResult {
  shared: boolean;
  method: "native" | "web_share" | "clipboard" | "unsupported";
}

export interface NetworkStatus {
  connected: boolean;
  connectionType: "wifi" | "cellular" | "none" | "unknown";
}

export interface SafeAreaInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface NativeShellPlugins {
  share?: {
    share(payload: SharePayload): Promise<void>;
  };
  haptics?: {
    impact(options: { style: "LIGHT" | "MEDIUM" | "HEAVY" }): Promise<void>;
    notification?(options: {
      type: "SUCCESS" | "WARNING" | "ERROR";
    }): Promise<void>;
    selectionChanged?(): Promise<void>;
  };
  network?: {
    getStatus(): Promise<NetworkStatus>;
    addListener(
      eventName: "networkStatusChange",
      listener: (status: NetworkStatus) => void
    ): Promise<{ remove: () => Promise<void> }>;
  };
}

export interface CapacitorGlobalLike {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    Share?: NativeShellPlugins["share"];
    Haptics?: NativeShellPlugins["haptics"];
    Network?: NativeShellPlugins["network"];
    AdMob?: Record<string, unknown>;
  };
}

function getCapacitorGlobal(): CapacitorGlobalLike | undefined {
  const win = globalThis as unknown as { Capacitor?: CapacitorGlobalLike };
  return win.Capacitor;
}

export function isNativeCapacitorApp(): boolean {
  return Boolean(getCapacitorGlobal()?.isNativePlatform?.());
}

export function detectRuntimePlatform(): RuntimePlatform {
  const platform = getCapacitorGlobal()?.getPlatform?.();
  if (platform === "ios") return "ios";
  if (platform === "android") return "android";
  return "web";
}

function discoverRuntimePlugins(): NativeShellPlugins {
  const plugins = getCapacitorGlobal()?.Plugins;
  if (!plugins) return {};
  return {
    share: plugins.Share,
    haptics: plugins.Haptics,
    network: plugins.Network,
  };
}

export class NativeShellBridge {
  private readonly explicitPlugins?: NativeShellPlugins;

  constructor(plugins?: NativeShellPlugins) {
    this.explicitPlugins = plugins;
  }

  private getPlugins(): NativeShellPlugins {
    return this.explicitPlugins ?? discoverRuntimePlugins();
  }

  getPlatform(): RuntimePlatform {
    return detectRuntimePlatform();
  }

  isNative(): boolean {
    return isNativeCapacitorApp();
  }

  /**
   * Native Capacitor Share -> Web Share API -> Clipboard copy fallback.
   */
  async share(payload: SharePayload): Promise<ShareResult> {
    const plugins = this.getPlugins();
    if (this.isNative() && plugins.share?.share) {
      try {
        await plugins.share.share(payload);
        return { shared: true, method: "native" };
      } catch {
        // User canceled native sheet or plugin unavailable.
      }
    }

    const nav = typeof navigator !== "undefined" ? navigator : undefined;
    if (nav && typeof nav.share === "function") {
      try {
        await nav.share({
          title: payload.title,
          text: payload.text,
          url: payload.url,
        });
        return { shared: true, method: "web_share" };
      } catch {
        // User canceled or browser disallowed Web Share.
      }
    }

    const fallbackText = payload.url ?? payload.text ?? payload.title;
    if (
      fallbackText &&
      nav?.clipboard &&
      typeof nav.clipboard.writeText === "function"
    ) {
      try {
        await nav.clipboard.writeText(fallbackText);
        return { shared: true, method: "clipboard" };
      } catch {
        return { shared: false, method: "unsupported" };
      }
    }

    return { shared: false, method: "unsupported" };
  }

  /**
   * Native Capacitor Haptics -> Web Vibration API -> safe no-op.
   */
  async haptic(style: HapticStyle = "light"): Promise<boolean> {
    const plugins = this.getPlugins();
    if (this.isNative() && plugins.haptics) {
      try {
        if (style === "selection" && plugins.haptics.selectionChanged) {
          await plugins.haptics.selectionChanged();
          return true;
        }
        if (
          (style === "success" || style === "warning" || style === "error") &&
          plugins.haptics.notification
        ) {
          await plugins.haptics.notification({
            type: style.toUpperCase() as "SUCCESS" | "WARNING" | "ERROR",
          });
          return true;
        }
        const impactStyle =
          style === "heavy" ? "HEAVY" : style === "medium" ? "MEDIUM" : "LIGHT";
        await plugins.haptics.impact({ style: impactStyle });
        return true;
      } catch {
        return false;
      }
    }

    const nav = typeof navigator !== "undefined" ? navigator : undefined;
    if (nav && typeof nav.vibrate === "function") {
      try {
        const duration = style === "heavy" ? 35 : style === "medium" ? 20 : 10;
        nav.vibrate(duration);
        return true;
      } catch {
        return false;
      }
    }

    return false;
  }

  async getNetworkStatus(): Promise<NetworkStatus> {
    const plugins = this.getPlugins();
    if (this.isNative() && plugins.network?.getStatus) {
      return plugins.network.getStatus();
    }
    const nav = typeof navigator !== "undefined" ? navigator : undefined;
    if (nav && typeof nav.onLine === "boolean") {
      return {
        connected: nav.onLine,
        connectionType: nav.onLine ? "unknown" : "none",
      };
    }
    return { connected: true, connectionType: "unknown" };
  }

  applySafeAreaCssVars(insets?: SafeAreaInsets): Record<string, string> {
    const vars = insets
      ? {
          "--mk-safe-top": `${insets.top}px`,
          "--mk-safe-right": `${insets.right}px`,
          "--mk-safe-bottom": `${insets.bottom}px`,
          "--mk-safe-left": `${insets.left}px`,
        }
      : {
          "--mk-safe-top": "env(safe-area-inset-top, 0px)",
          "--mk-safe-right": "env(safe-area-inset-right, 0px)",
          "--mk-safe-bottom": "env(safe-area-inset-bottom, 0px)",
          "--mk-safe-left": "env(safe-area-inset-left, 0px)",
        };

    if (typeof document !== "undefined") {
      const root = document.documentElement;
      for (const [key, value] of Object.entries(vars)) {
        root.style.setProperty(key, value);
      }
    }
    return vars;
  }
}

let singletonShell: NativeShellBridge | null = null;

export function getNativeShell(): NativeShellBridge {
  if (!singletonShell) {
    singletonShell = new NativeShellBridge();
  }
  return singletonShell;
}
