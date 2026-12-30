"use client";

import { useEffect, useRef, useState } from "react";
import {
  resolveSafeCoverImageUrl,
  type CardNewsThemeSpec,
  type CardVisualPattern,
} from "@/lib/card-news";

function buildChromeWavePath(yBase: number, amp: number, phase: number): string {
  const x0 = -20;
  const x1 = 105;
  const x2 = 215;
  const x3 = 325;
  const x4 = 420;
  const y0 = Math.round(yBase + Math.sin(phase) * amp);
  const y1 = Math.round(yBase + Math.sin(phase + 1.4) * amp);
  const y2 = Math.round(yBase + Math.sin(phase + 2.8) * amp);
  const y3 = Math.round(yBase + Math.sin(phase + 4.2) * amp);
  const y4 = Math.round(yBase + Math.sin(phase + 5.5) * amp);
  return `M ${x0} ${y0} C ${x0 + 48} ${y1}, ${x1 - 36} ${y2}, ${x2} ${y2} S ${x3 - 20} ${y3}, ${x4} ${y4}`;
}

export function CardPatternBackdrop({
  theme,
  pattern,
  scrim,
  coverImageUrl,
  coverMode = "hero",
  onCoverError,
  priority = false,
  hoverZoom = false,
}: {
  theme: CardNewsThemeSpec;
  pattern: CardVisualPattern;
  scrim: string;
  coverImageUrl?: string | null;
  coverMode?: "hero" | "inner";
  onCoverError?: () => void;
  priority?: boolean;
  hoverZoom?: boolean;
}) {
  const safeCoverUrl = resolveSafeCoverImageUrl(coverImageUrl);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const onCoverErrorRef = useRef(onCoverError);
  useEffect(() => {
    onCoverErrorRef.current = onCoverError;
  }, [onCoverError]);

  const useCustomCover = Boolean(safeCoverUrl && failedUrl !== safeCoverUrl);

  // Catch images that already 404'd during SSR HTML parse before React hydrated onError
  useEffect(() => {
    const img = imgRef.current;
    if (useCustomCover && safeCoverUrl && img && img.complete && img.naturalWidth === 0) {
      setFailedUrl(safeCoverUrl);
      onCoverErrorRef.current?.();
    }
  }, [useCustomCover, safeCoverUrl]);

  if (useCustomCover && safeCoverUrl) {
    return (
      <div
        aria-hidden="true"
        data-backdrop-mode={coverMode === "hero" ? "blender-cover-hero" : "blender-cover-inner"}
        className="pointer-events-none absolute inset-0 overflow-hidden bg-[#06070A]"
      >
        <div
          className={`absolute inset-0 ${
            hoverZoom
              ? "transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              : ""
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={safeCoverUrl}
            alt=""
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            onError={() => {
              setFailedUrl(safeCoverUrl);
              onCoverErrorRef.current?.();
            }}
            className={`h-full w-full object-cover object-top ${
              coverMode === "inner" ? "opacity-40 scale-[1.04]" : "opacity-100"
            }`}
          />
        </div>
        <div className="absolute inset-0" style={{ background: scrim }} />
      </div>
    );
  }

  const transformBase = `scale(${pattern.zoom * pattern.flipX}, ${pattern.zoom * pattern.flipY}) rotate(${pattern.imgRotateDeg}deg)`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* 1. Framed, mirrored & subtly palette-shifted real studio glass artwork */}
      <div
        className={`absolute inset-0 ${
          hoverZoom ? "transition-transform duration-500 ease-out group-hover:scale-[1.03]" : ""
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={theme.studioImage}
          alt=""
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-cover"
          style={{
            objectPosition: `${pattern.objectPositionX}% ${pattern.objectPositionY}%`,
            transform: transformBase,
            filter: `hue-rotate(${pattern.hueRotateDeg}deg) saturate(${pattern.saturate})`,
          }}
        />
      </div>

      {/* 2. Per-card multi-point refractive caustic glows & conic optical sheen */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: [
            `radial-gradient(${pattern.glowA.radius}% ${pattern.glowA.radius}% at ${pattern.glowA.x}% ${pattern.glowA.y}%, ${pattern.glowA.color} 0%, transparent 72%)`,
            `radial-gradient(${pattern.glowB.radius}% ${pattern.glowB.radius}% at ${pattern.glowB.x}% ${pattern.glowB.y}%, ${pattern.glowB.color} 0%, transparent 74%)`,
            `conic-gradient(from ${pattern.conicAngleDeg}deg at ${pattern.conicCenterX}% ${pattern.conicCenterY}%, ${pattern.conicColors[0]} 0deg, transparent 105deg, ${pattern.conicColors[1]} 195deg, transparent 275deg, ${pattern.conicColors[2]} 360deg)`,
          ].join(", "),
          mixBlendMode: theme.isDark ? "screen" : "multiply",
          opacity: theme.isDark ? 0.82 : 0.56,
        }}
      />

      {/* 3. Procedural material-specific optical geometry layer */}
      {theme.id === "fluted-glass" && (
        <>
          {/* Unique fluted rib pitch & subtle angle */}
          <div
            className="absolute inset-0"
            style={{
              opacity: pattern.fluted.ribOpacity,
              backgroundImage: `repeating-linear-gradient(${pattern.fluted.ribAngleDeg}deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.06) 2px, rgba(2,6,23,0.34) ${Math.max(4, Math.round(pattern.fluted.ribPitchPx * 0.45))}px, transparent ${pattern.fluted.ribPitchPx}px)`,
            }}
          />
          {/* Unique angled prism light column */}
          <div
            className="absolute -inset-y-12"
            style={{
              left: `${pattern.fluted.prismBandX}%`,
              width: `${pattern.fluted.prismBandWidth}%`,
              transform: `skewX(${pattern.fluted.prismAngleDeg}deg)`,
              background: `linear-gradient(90deg, transparent 0%, ${pattern.fluted.prismColor} 34%, rgba(255,255,255,0.42) 50%, ${pattern.fluted.prismColor} 66%, transparent 100%)`,
              mixBlendMode: "screen",
              opacity: 0.84,
            }}
          />
          {/* Secondary crisp specular refraction line */}
          <div
            className="absolute inset-y-0 w-[2px]"
            style={{
              left: `${pattern.fluted.secondaryBandX}%`,
              background: `linear-gradient(180deg, transparent 6%, ${pattern.accentColor} 42%, rgba(255,255,255,0.65) 60%, transparent 94%)`,
              opacity: 0.58,
            }}
          />
        </>
      )}

      {theme.id === "liquid-glass" && (
        <>
          {/* Unique diagonal pearl caustic sheen */}
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(${pattern.liquid.sweepAngleDeg}deg, transparent ${Math.max(4, pattern.liquid.sweepOffset - 18)}%, rgba(255,255,255,0.68) ${pattern.liquid.sweepOffset}%, ${pattern.glowA.color} ${Math.min(92, pattern.liquid.sweepOffset + 12)}%, transparent ${Math.min(98, pattern.liquid.sweepOffset + 26)}%)`,
              opacity: 0.72,
            }}
          />
          {/* Unique procedural optical refraction orbs & caustic rings */}
          <svg
            viewBox="0 0 400 500"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 h-full w-full"
          >
            {pattern.liquid.orbs.map((orb, idx) => (
              <g key={idx} opacity={orb.opacity}>
                <circle cx={orb.cx} cy={orb.cy} r={orb.r} fill={orb.tint} />
                <circle
                  cx={orb.cx}
                  cy={orb.cy}
                  r={orb.r}
                  fill="none"
                  stroke="rgba(255,255,255,0.92)"
                  strokeWidth={orb.ringWidth}
                />
                <circle
                  cx={orb.cx}
                  cy={orb.cy}
                  r={Math.max(12, Math.round(orb.r * 0.74))}
                  fill="none"
                  stroke={pattern.accentColor}
                  strokeOpacity={0.28}
                  strokeWidth={1}
                />
                <path
                  d={`M ${Math.round(orb.cx - orb.r * 0.52)} ${Math.round(orb.cy - orb.r * 0.45)} A ${Math.round(orb.r * 0.68)} ${Math.round(orb.r * 0.68)} 0 0 1 ${Math.round(orb.cx + orb.r * 0.46)} ${Math.round(orb.cy - orb.r * 0.48)}`}
                  fill="none"
                  stroke="rgba(255,255,255,0.95)"
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              </g>
            ))}
          </svg>
        </>
      )}

      {theme.id === "liquid-chrome" && (
        <>
          {/* Shifting specular liquid-mercury glint */}
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(54% 42% at ${pattern.chrome.highlightX}% ${pattern.chrome.highlightY}%, rgba(255,255,255,0.22) 0%, ${pattern.glowA.color} 38%, transparent 74%)`,
              mixBlendMode: "screen",
              opacity: 0.76,
            }}
          />
          {/* Unique procedural fluid metallic contour waves */}
          <svg
            viewBox="0 0 400 500"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 h-full w-full"
          >
            {pattern.chrome.waves.map((wave, idx) => {
              const d = buildChromeWavePath(wave.yBase, wave.amp, wave.phase);
              const dEcho = buildChromeWavePath(
                wave.yBase + 10,
                Math.round(wave.amp * 0.86),
                wave.phase + 0.35
              );
              return (
                <g key={idx}>
                  <path
                    d={d}
                    fill="none"
                    stroke={wave.color}
                    strokeWidth={wave.strokeWidth * 2.4}
                    strokeOpacity={wave.opacity * 0.35}
                    strokeLinecap="round"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke={wave.color}
                    strokeWidth={wave.strokeWidth}
                    strokeOpacity={wave.opacity}
                    strokeLinecap="round"
                  />
                  <path
                    d={dEcho}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth={0.9}
                    strokeOpacity={wave.opacity * 0.55}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
          </svg>
        </>
      )}

      {theme.id === "glass-block" && (
        <svg
          viewBox="0 0 400 500"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
        >
          {/* Architectural lens grid lines with unique pitch & phase */}
          {Array.from({ length: Math.ceil(400 / pattern.block.tileW) + 2 }, (_, idx) => {
            const x = idx * pattern.block.tileW - pattern.block.offsetX;
            return (
              <line
                key={`v-${idx}`}
                x1={x}
                y1={0}
                x2={x}
                y2={500}
                stroke="rgba(11, 18, 33, 0.14)"
                strokeWidth={1}
              />
            );
          })}
          {Array.from({ length: Math.ceil(500 / pattern.block.tileH) + 2 }, (_, idx) => {
            const y = idx * pattern.block.tileH - pattern.block.offsetY;
            return (
              <line
                key={`h-${idx}`}
                x1={0}
                y1={y}
                x2={400}
                y2={y}
                stroke="rgba(11, 18, 33, 0.14)"
                strokeWidth={1}
              />
            );
          })}
          {/* Asymmetric illuminated crystal lens blocks */}
          {pattern.block.litCells.map((cell, idx) => {
            const x = cell.col * pattern.block.tileW - pattern.block.offsetX + 3;
            const y = cell.row * pattern.block.tileH - pattern.block.offsetY + 3;
            const w = Math.max(18, pattern.block.tileW - 6);
            const h = Math.max(18, pattern.block.tileH - 6);
            return (
              <g key={`c-${idx}`} opacity={cell.opacity}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx={6}
                  fill={cell.tint}
                  stroke="rgba(255,255,255,0.92)"
                  strokeWidth={1.5}
                />
                <rect
                  x={x + 4}
                  y={y + 4}
                  width={Math.max(8, w - 8)}
                  height={Math.max(8, h - 8)}
                  rx={4}
                  fill="rgba(255,255,255,0.38)"
                />
              </g>
            );
          })}
        </svg>
      )}

      {/* 4. Readability scrim tailored to dark or light surface contrast */}
      <div className="absolute inset-0" style={{ background: scrim }} />
    </div>
  );
}
