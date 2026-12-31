import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getTrendMedia, type StoredMediaObject } from "@/lib/media-storage";
import {
  detectImageMagic,
  extractMediaSlugFromCoverUrl,
  isValidCoverAccentColor,
} from "@/lib/media-validation.mjs";

export const OG_IMAGE_SIZE = {
  width: 1200,
  height: 630,
};

interface CachedOgAssets {
  flutedBgSrc: string;
  fontBold: Buffer;
  fontMedium: Buffer;
}

let cachedAssetsPromise: Promise<CachedOgAssets> | null = null;

function loadOgAssets(): Promise<CachedOgAssets> {
  if (!cachedAssetsPromise) {
    cachedAssetsPromise = Promise.all([
      readFile(join(process.cwd(), "public", "studio", "fluted-glass.jpg")),
      readFile(
        join(
          process.cwd(),
          "src",
          "assets",
          "fonts",
          "Pretendard-Bold.subset.woff"
        )
      ),
      readFile(
        join(
          process.cwd(),
          "src",
          "assets",
          "fonts",
          "Pretendard-Medium.subset.woff"
        )
      ),
    ])
      .then(([bgBuf, fontBold, fontMedium]) => ({
        flutedBgSrc: `data:image/jpeg;base64,${bgBuf.toString("base64")}`,
        fontBold,
        fontMedium,
      }))
      .catch((error) => {
        cachedAssetsPromise = null;
        throw error;
      });
  }
  return cachedAssetsPromise;
}

export interface FlutedOgCardProps {
  kicker: string;
  badgeText: string;
  scoreLabel?: string;
  leadIn: string;
  headlineLines: string[];
  summary: string;
  footerLeft: string;
  footerRight: string;
  coverImageUrl?: string | null;
  accentColor?: string | null;
  /** Optional dependency injection for unit/integration tests */
  mediaLoader?: (
    slug: string
  ) => Promise<Pick<StoredMediaObject, "contentType" | "bytes"> | null>;
}

/**
 * Resolve an OG background data URI.
 * Note: next/og (@vercel/og resvg) silently drops data:image/webp, so ONLY
 * verified image/jpeg or image/png covers are accepted here; WebP or corrupt
 * bytes fall back safely to flutedBgSrc.
 */
export async function resolveOgBackgroundSrc(
  coverImageUrl: string | null | undefined,
  fallbackSrc: string,
  mediaLoader: (
    slug: string
  ) => Promise<Pick<StoredMediaObject, "contentType" | "bytes"> | null> = getTrendMedia
): Promise<{ src: string; isCustomCover: boolean }> {
  const mediaSlug = extractMediaSlugFromCoverUrl(coverImageUrl);
  if (!mediaSlug) {
    return { src: fallbackSrc, isCustomCover: false };
  }
  try {
    const media = await mediaLoader(mediaSlug);
    if (!media || !(media.bytes instanceof Uint8Array)) {
      return { src: fallbackSrc, isCustomCover: false };
    }
    const verifiedType = detectImageMagic(media.bytes);
    if (verifiedType === "image/jpeg" || verifiedType === "image/png") {
      const b64 = Buffer.from(media.bytes).toString("base64");
      return {
        src: `data:${verifiedType};base64,${b64}`,
        isCustomCover: true,
      };
    }
  } catch (error) {
    console.warn(`[og-renderer] Failed to load topic cover ${mediaSlug}:`, error);
  }
  return { src: fallbackSrc, isCustomCover: false };
}

function buildOgElement(params: {
  bgSrc: string;
  isCustomCover: boolean;
  accentHex: string;
  kicker: string;
  badgeText: string;
  scoreLabel?: string;
  cleanLeadIn: string;
  lines: string[];
  cleanSummary: string;
  footerLeft: string;
  footerRight: string;
}) {
  const {
    bgSrc,
    isCustomCover,
    accentHex,
    kicker,
    badgeText,
    scoreLabel,
    cleanLeadIn,
    lines,
    cleanSummary,
    footerLeft,
    footerRight,
  } = params;

  return (
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        position: "relative",
        backgroundColor: isCustomCover ? "#06070A" : "#070E24",
        fontFamily: "Pretendard",
        color: "#FFFFFF",
        overflow: "hidden",
      }}
    >
      {/* Full-bleed Topic 3D Artwork (JPEG/PNG) or Fluted Glass Studio Backdrop */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={bgSrc}
        alt=""
        width={1200}
        height={630}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "1200px",
          height: "630px",
          objectFit: "cover",
          objectPosition: isCustomCover ? "center 28%" : "center center",
        }}
      />

      {/* Deep Readability Scrim */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: "flex",
          background: isCustomCover
            ? "linear-gradient(125deg, rgba(5, 7, 12, 0.90) 0%, rgba(5, 7, 12, 0.72) 55%, rgba(5, 7, 12, 0.86) 100%)"
            : "linear-gradient(135deg, rgba(6, 12, 32, 0.88) 0%, rgba(7, 14, 38, 0.68) 52%, rgba(6, 12, 32, 0.86) 100%)",
        }}
      />

      {/* Main Content Frame */}
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "46px 56px",
        }}
      >
        {/* Top Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "9px 18px",
                borderRadius: "999px",
                backgroundColor: "rgba(9, 18, 44, 0.72)",
                border: "1.5px solid rgba(191, 219, 254, 0.34)",
                color: accentHex,
                fontSize: "19px",
                fontWeight: 700,
              }}
            >
              {kicker}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "9px 18px",
                borderRadius: "999px",
                backgroundColor: "rgba(125, 211, 252, 0.16)",
                border: "1.5px solid rgba(125, 211, 252, 0.52)",
                color: "#FFFFFF",
                fontSize: "19px",
                fontWeight: 700,
              }}
            >
              {badgeText}
            </div>
          </div>

          {scoreLabel && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "9px 20px",
                borderRadius: "999px",
                backgroundColor: "#FFFFFF",
                color: "#0B1430",
                fontSize: "20px",
                fontWeight: 700,
              }}
            >
              {scoreLabel}
            </div>
          )}
        </div>

        {/* Center Frosted Glass Hero Card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "36px 44px",
            borderRadius: "28px",
            backgroundColor: "rgba(9, 18, 44, 0.72)",
            border: "1.5px solid rgba(191, 219, 254, 0.32)",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "24px",
              fontWeight: 700,
              color: accentHex,
              marginBottom: "14px",
            }}
          >
            {cleanLeadIn}
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "6px",
            }}
          >
            {lines.map((line, idx) => {
              const maxLineLen = Math.max(...lines.map((l) => l.length), 0);
              const fontSize =
                lines.length === 1
                  ? maxLineLen > 18
                    ? "46px"
                    : "54px"
                  : maxLineLen > 19
                    ? "40px"
                    : maxLineLen > 15
                      ? "46px"
                      : "52px";
              return (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    fontSize,
                    fontWeight: 700,
                    lineHeight: 1.2,
                    letterSpacing: "-0.025em",
                    wordBreak: "keep-all",
                    color: idx === lines.length - 1 && lines.length > 1 ? accentHex : "#FFFFFF",
                  }}
                >
                  {line}
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: "flex",
              marginTop: "20px",
              fontSize: "23px",
              fontWeight: 500,
              lineHeight: 1.48,
              wordBreak: "keep-all",
              color: "#DDEAFD",
            }}
          >
            {cleanSummary}
          </div>
        </div>

        {/* Bottom Brand Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            paddingTop: "14px",
            borderTop: "1.5px solid rgba(191, 219, 254, 0.22)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                display: "flex",
                fontSize: "24px",
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: "#FFFFFF",
              }}
            >
              TREND RADAR
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "19px",
                fontWeight: 500,
                color: "#B3C9E8",
              }}
            >
              {footerLeft}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "20px",
              fontWeight: 700,
              color: accentHex,
            }}
          >
            {footerRight}
          </div>
        </div>
      </div>
    </div>
  );
}

export async function renderFlutedGlassOgImage(
  props: FlutedOgCardProps
): Promise<Response> {
  const { flutedBgSrc, fontBold, fontMedium } = await loadOgAssets();
  const { src: bgSrc, isCustomCover } = await resolveOgBackgroundSrc(
    props.coverImageUrl,
    flutedBgSrc,
    props.mediaLoader
  );
  const accentHex = isValidCoverAccentColor(props.accentColor)
    ? props.accentColor
    : "#7DD3FC";
  const cleanInline = (s: string) =>
    s.replace(/`+([^`]+)`+/g, "$1").replace(/`/g, "").trim();
  const lines = props.headlineLines
    .map((line) => cleanInline(line))
    .filter(Boolean)
    .slice(0, 3);
  const cleanLeadIn = cleanInline(props.leadIn);
  const cleanSummary = cleanInline(props.summary);

  const ogOptions = {
    ...OG_IMAGE_SIZE,
    fonts: [
      {
        name: "Pretendard",
        data: fontBold,
        style: "normal" as const,
        weight: 700 as const,
      },
      {
        name: "Pretendard",
        data: fontMedium,
        style: "normal" as const,
        weight: 500 as const,
      },
    ],
  };

  const renderBuffer = async (src: string, custom: boolean) => {
    const imgRes = new ImageResponse(
      buildOgElement({
        bgSrc: src,
        isCustomCover: custom,
        accentHex,
        kicker: props.kicker,
        badgeText: props.badgeText,
        scoreLabel: props.scoreLabel,
        cleanLeadIn,
        lines,
        cleanSummary,
        footerLeft: props.footerLeft,
        footerRight: props.footerRight,
      }),
      ogOptions
    );
    const buf = await imgRes.arrayBuffer();
    return new Response(buf, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
      },
    });
  };

  if (isCustomCover) {
    try {
      return await renderBuffer(bgSrc, true);
    } catch (error) {
      console.warn(
        "[og-renderer] Custom cover OG render failed; falling back to fluted-glass.jpg:",
        error
      );
    }
  }

  return renderBuffer(flutedBgSrc, false);
}
