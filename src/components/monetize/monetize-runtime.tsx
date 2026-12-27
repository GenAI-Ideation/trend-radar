"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Script from "next/script";
import {
  detectRuntimePlatform,
  getAdMobClient,
  getAdSenseClientId,
  getGaMeasurementId,
  getNativeShell,
  isNativeCapacitorApp,
  trackMonetizeEvent,
} from "@/lib/monetize";

const emptySubscribe = () => () => {};
const getIsWebBrowserClient = () => !isNativeCapacitorApp();
const getServerSnapshot = () => false;

export function MonetizeRuntime() {
  const gaId = getGaMeasurementId();
  const adsenseClientId = getAdSenseClientId();
  const isWebBrowser = useSyncExternalStore(
    emptySubscribe,
    getIsWebBrowserClient,
    getServerSnapshot
  );
  const bootedRef = useRef(false);

  useEffect(() => {
    if (bootedRef.current) return;
    bootedRef.current = true;

    const shell = getNativeShell();
    shell.applySafeAreaCssVars();

    const platform = detectRuntimePlatform();
    const isNative = isNativeCapacitorApp();

    trackMonetizeEvent("app_open", {
      platform,
    });

    if (isNative) {
      const admob = getAdMobClient();
      void admob.initialize().then((result) => {
        if (result.initialized) {
          void admob.showBanner("bottom", 0);
        }
      });
    }
  }, []);

  return (
    <>
      {gaId && (
        <>
          <Script
            id="trend-radar-ga4-src"
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`}
            strategy="afterInteractive"
          />
          <Script id="trend-radar-ga4-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', ${JSON.stringify(gaId)}, { anonymize_ip: true });`}
          </Script>
        </>
      )}

      {isWebBrowser && adsenseClientId && (
        <Script
          id="trend-radar-adsense"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsenseClientId)}`}
          strategy="afterInteractive"
          crossOrigin="anonymous"
        />
      )}
    </>
  );
}
