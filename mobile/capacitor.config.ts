import type { CapacitorConfig } from "@capacitor/cli";
import { generatedCapacitorConfig } from "./generated/native/capacitor.config.generated";

/**
 * Default mode wraps the deployed HTTPS Trend Radar web service (`server.url`)
 * so hourly briefings and UI updates ship immediately without app re-submission.
 * Set `MONETIZE_BUNDLE_MODE=static` if you ever want to bundle static assets directly.
 */
const isStaticBundle = process.env.MONETIZE_BUNDLE_MODE === "static";

const config: CapacitorConfig = {
  appId: generatedCapacitorConfig.appId,
  appName: generatedCapacitorConfig.appName,
  webDir: isStaticBundle
    ? (process.env.MONETIZE_WEB_DIR ?? "dist")
    : generatedCapacitorConfig.webDir,
  ...(isStaticBundle
    ? {}
    : {
        server: {
          url: generatedCapacitorConfig.server.url,
          cleartext: false,
          errorPath: generatedCapacitorConfig.server.errorPath,
        },
      }),
  ios: {
    contentInset: generatedCapacitorConfig.ios.contentInset,
    backgroundColor: generatedCapacitorConfig.ios.backgroundColor,
  },
  android: {
    backgroundColor: generatedCapacitorConfig.android.backgroundColor,
    allowMixedContent: false,
  },
  plugins: {
    StatusBar: {
      style: generatedCapacitorConfig.plugins.StatusBar.style,
      backgroundColor: generatedCapacitorConfig.plugins.StatusBar.backgroundColor,
    },
    SplashScreen: {
      launchAutoHide: generatedCapacitorConfig.plugins.SplashScreen.launchAutoHide,
      backgroundColor:
        generatedCapacitorConfig.plugins.SplashScreen.backgroundColor,
      showSpinner: generatedCapacitorConfig.plugins.SplashScreen.showSpinner,
    },
  },
};

export default config;
