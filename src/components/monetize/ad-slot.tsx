"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import {
  getAdSenseClientId,
  getAdSenseSlotId,
  isNativeCapacitorApp,
  trackMonetizeEvent,
  type AdPlacement,
} from "@/lib/monetize";

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

export interface AdSlotProps {
  placement: AdPlacement;
  slotId?: string;
  format?: "auto" | "horizontal" | "rectangle";
  className?: string;
}

const emptySubscribe = () => () => {};
const getIsWebBrowserClient = () => !isNativeCapacitorApp();
const getServerSnapshot = () => false;

/**
 * Web AdSense display slot with strict zero-footprint fallback.
 * Renders NOTHING (`null`) when:
 *  - NEXT_PUBLIC_ADSENSE_CLIENT_ID is unset or a placeholder/test value
 *  - The placement's slot ID is unset or invalid
 *  - Running inside the native Capacitor iOS/Android app (AdMob handles native ads)
 */
export function AdSlot({
  placement,
  slotId,
  format = "auto",
  className = "",
}: AdSlotProps) {
  const clientId = getAdSenseClientId();
  const resolvedSlotId = getAdSenseSlotId(placement, slotId);
  const isWebBrowser = useSyncExternalStore(
    emptySubscribe,
    getIsWebBrowserClient,
    getServerSnapshot
  );
  const pushedRef = useRef(false);

  const shouldRender = Boolean(clientId && resolvedSlotId && isWebBrowser);

  useEffect(() => {
    if (!shouldRender || !clientId || !resolvedSlotId) return;
    if (pushedRef.current) return;
    pushedRef.current = true;

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      trackMonetizeEvent("ad_impression", {
        format: "web_display",
        adUnitId: `${clientId}/${resolvedSlotId}`,
        isTestAd: false,
        platform: "web",
        placement,
      });
    } catch {
      // Ad blockers or script timing errors must never affect page rendering.
    }
  }, [shouldRender, clientId, resolvedSlotId, placement]);

  if (!shouldRender || !clientId || !resolvedSlotId) {
    return null;
  }

  return (
    <aside
      aria-label="광고"
      data-ad-placement={placement}
      className={`obs-panel overflow-hidden rounded-2xl px-4 py-3 ${className}`.trim()}
    >
      <div className="mb-2 flex items-center justify-between text-[10px] font-mono tracking-[0.14em] text-[var(--ink-muted)]">
        <span>SPONSORED</span>
        <span>AD</span>
      </div>
      <ins
        className="adsbygoogle block min-h-[90px] w-full"
        style={{ display: "block" }}
        data-ad-client={clientId}
        data-ad-slot={resolvedSlotId}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </aside>
  );
}
