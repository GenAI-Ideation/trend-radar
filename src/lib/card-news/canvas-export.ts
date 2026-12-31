"use client";

import {
  hexToRgba,
  resolveSafeCoverAccent,
  resolveSafeCoverImageUrl,
  type CardNewsDeck,
  type CardNewsThemeId,
} from "./index";
import { CARD_NEWS_THEMES, type CardNewsThemeSpec } from "./themes";
import { getCardVisualPattern, type CardVisualPattern } from "./visual-pattern";

export const CARD_BASE_WIDTH = 1080;
export const CARD_BASE_HEIGHT = 1350;
export type CardExportScale = 1 | 2;

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadStudioImage(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      imageCache.delete(src);
      reject(err);
    };
    img.src = src;
  });

  imageCache.set(src, promise);
  return promise;
}

function getFontStack(kind: "sans" | "display" | "mono"): string {
  if (kind === "mono") {
    return '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  }
  if (kind === "display") {
    return '"Space Grotesk", "Noto Sans KR", "Pretendard", "IBM Plex Sans KR", -apple-system, sans-serif';
  }
  return '"IBM Plex Sans KR", "Pretendard", "Noto Sans KR", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", sans-serif';
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawGlassPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  theme: CardNewsThemeSpec,
  options?: {
    fill?: string;
    border?: string;
    elevated?: boolean;
    borderWidth?: number;
  }
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.fillStyle =
    options?.fill ?? (options?.elevated ? theme.surfaceElevated : theme.surface);
  ctx.fill();

  ctx.lineWidth = options?.borderWidth ?? 2;
  ctx.strokeStyle = options?.border ?? theme.border;
  ctx.stroke();

  // Top specular glass rim
  ctx.beginPath();
  ctx.moveTo(x + radius, y + 1.5);
  ctx.lineTo(x + w - radius, y + 1.5);
  ctx.strokeStyle = theme.specularTop;
  ctx.lineWidth = 1.8;
  ctx.globalAlpha = theme.isDark ? 0.45 : 0.9;
  ctx.stroke();
  ctx.restore();
}

function cleanInlineText(text: string): string {
  return String(text || "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const paragraphs = String(text || "")
    .split("\n")
    .map((p) => p.trim())
    .filter(Boolean);
  const lines: string[] = [];
  let truncated = false;

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx += 1) {
    const words = paragraphs[pIdx].split(/\s+/);
    let current = "";

    for (let wIdx = 0; wIdx < words.length; wIdx += 1) {
      const word = words[wIdx];
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
          if (lines.length >= maxLines) {
            truncated = true;
            current = "";
            break;
          }
        }
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = "";
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              if (lines.length >= maxLines) {
                truncated = true;
                chunk = "";
                break;
              }
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }

    if (lines.length >= maxLines) {
      if (current || pIdx < paragraphs.length - 1) truncated = true;
      break;
    }
    if (current) {
      lines.push(current);
      if (lines.length >= maxLines && pIdx < paragraphs.length - 1) {
        truncated = true;
        break;
      }
    }
  }

  const out = lines.slice(0, maxLines);
  if (truncated && out.length > 0) {
    let last = out[out.length - 1].replace(/[.,;:\s]+$/, "");
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    out[out.length - 1] = `${last}…`;
  }
  return out;
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: {
    bg: string;
    border?: string;
    ink: string;
    fontSize: number;
    fontWeight?: number;
    padX?: number;
    height?: number;
    fontKind?: "sans" | "mono" | "display";
  }
): number {
  const padX = options.padX ?? 24;
  const height = options.height ?? 50;
  ctx.save();
  ctx.font = `${options.fontWeight ?? 700} ${options.fontSize}px ${getFontStack(options.fontKind ?? "mono")}`;
  const textWidth = ctx.measureText(text).width;
  const width = textWidth + padX * 2;
  drawRoundedRect(ctx, x, y, width, height, height / 2);
  ctx.fillStyle = options.bg;
  ctx.fill();
  if (options.border) {
    ctx.strokeStyle = options.border;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  ctx.fillStyle = options.ink;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + padX, y + height / 2 + 1);
  ctx.restore();
  return width;
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  theme: CardNewsThemeSpec,
  pattern: CardVisualPattern,
  isCover: boolean
) {
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, CARD_BASE_WIDTH, CARD_BASE_HEIGHT);

  // 1. Cover-fit studio image with per-card framing, zoom, mirror & palette filter
  const imgRatio = img.width / img.height;
  const canvasRatio = CARD_BASE_WIDTH / CARD_BASE_HEIGHT;
  let drawW = CARD_BASE_WIDTH;
  let drawH = CARD_BASE_HEIGHT;
  if (imgRatio > canvasRatio) {
    drawH = CARD_BASE_HEIGHT;
    drawW = drawH * imgRatio;
  } else {
    drawW = CARD_BASE_WIDTH;
    drawH = drawW / imgRatio;
  }
  const panX = (CARD_BASE_WIDTH - drawW) * (pattern.objectPositionX / 100);
  const panY = (CARD_BASE_HEIGHT - drawH) * (pattern.objectPositionY / 100);

  ctx.save();
  ctx.translate(CARD_BASE_WIDTH / 2, CARD_BASE_HEIGHT / 2);
  ctx.rotate((pattern.imgRotateDeg * Math.PI) / 180);
  ctx.scale(pattern.zoom * pattern.flipX, pattern.zoom * pattern.flipY);
  ctx.translate(-CARD_BASE_WIDTH / 2, -CARD_BASE_HEIGHT / 2);
  if (typeof ctx.filter === "string") {
    ctx.filter = `hue-rotate(${pattern.hueRotateDeg}deg) saturate(${pattern.saturate})`;
  }
  ctx.drawImage(img, panX, panY, drawW, drawH);
  ctx.restore();

  // 2. Per-card multi-point refractive caustic glows & conic optical sheen
  ctx.save();
  ctx.globalCompositeOperation = theme.isDark ? "screen" : "multiply";
  ctx.globalAlpha = theme.isDark ? 0.82 : 0.56;

  for (const glow of [pattern.glowA, pattern.glowB]) {
    const gx = (glow.x / 100) * CARD_BASE_WIDTH;
    const gy = (glow.y / 100) * CARD_BASE_HEIGHT;
    const gr = (glow.radius / 100) * CARD_BASE_WIDTH;
    const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    grad.addColorStop(0, glow.color);
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CARD_BASE_WIDTH, CARD_BASE_HEIGHT);
  }

  if (typeof ctx.createConicGradient === "function") {
    const cx = (pattern.conicCenterX / 100) * CARD_BASE_WIDTH;
    const cy = (pattern.conicCenterY / 100) * CARD_BASE_HEIGHT;
    const conic = ctx.createConicGradient(
      ((pattern.conicAngleDeg - 90) * Math.PI) / 180,
      cx,
      cy
    );
    conic.addColorStop(0, pattern.conicColors[0]);
    conic.addColorStop(0.29, "rgba(0,0,0,0)");
    conic.addColorStop(0.54, pattern.conicColors[1]);
    conic.addColorStop(0.76, "rgba(0,0,0,0)");
    conic.addColorStop(1, pattern.conicColors[2]);
    ctx.fillStyle = conic;
    ctx.fillRect(0, 0, CARD_BASE_WIDTH, CARD_BASE_HEIGHT);
  }
  ctx.restore();

  // 3. Procedural material-specific optical layer (parity with DOM CardPatternBackdrop)
  const scaleX = CARD_BASE_WIDTH / 400;
  const scaleY = CARD_BASE_HEIGHT / 500;

  if (theme.id === "fluted-glass") {
    ctx.save();
    const ribStep = Math.max(20, Math.round(pattern.fluted.ribPitchPx * 2.4));
    const tiltRad = ((pattern.fluted.ribAngleDeg - 90) * Math.PI) / 180;
    ctx.translate(CARD_BASE_WIDTH / 2, CARD_BASE_HEIGHT / 2);
    ctx.rotate(tiltRad);
    ctx.translate(-CARD_BASE_WIDTH / 2, -CARD_BASE_HEIGHT / 2);
    ctx.globalAlpha = pattern.fluted.ribOpacity;
    for (let x = -220; x < CARD_BASE_WIDTH + 220; x += ribStep) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
      ctx.fillRect(x, -220, 4, CARD_BASE_HEIGHT + 440);
      ctx.fillStyle = "rgba(2, 6, 23, 0.30)";
      ctx.fillRect(x + 4, -220, Math.max(4, Math.round(ribStep * 0.38)), CARD_BASE_HEIGHT + 440);
    }
    ctx.restore();

    // Angled prism light column
    ctx.save();
    const bx = (pattern.fluted.prismBandX / 100) * CARD_BASE_WIDTH;
    const bw = (pattern.fluted.prismBandWidth / 100) * CARD_BASE_WIDTH;
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.72;
    ctx.transform(1, 0, Math.tan((pattern.fluted.prismAngleDeg * Math.PI) / 180), 1, 0, 0);
    const pGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    pGrad.addColorStop(0, "rgba(0,0,0,0)");
    pGrad.addColorStop(0.38, pattern.fluted.prismColor);
    pGrad.addColorStop(0.52, "rgba(255,255,255,0.34)");
    pGrad.addColorStop(0.66, pattern.fluted.prismColor);
    pGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = pGrad;
    ctx.fillRect(bx, -200, bw, CARD_BASE_HEIGHT + 400);
    ctx.restore();
  } else if (theme.id === "liquid-glass") {
    ctx.save();
    for (const orb of pattern.liquid.orbs) {
      const cx = orb.cx * scaleX;
      const cy = orb.cy * scaleY;
      const r = orb.r * scaleX;
      ctx.globalAlpha = orb.opacity;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = orb.tint;
      ctx.fill();
      ctx.lineWidth = orb.ringWidth * scaleX;
      ctx.strokeStyle = "rgba(255,255,255,0.92)";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.74, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = pattern.accentColor;
      ctx.globalAlpha = orb.opacity * 0.35;
      ctx.stroke();
    }
    ctx.restore();
  } else if (theme.id === "liquid-chrome") {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const hx = (pattern.chrome.highlightX / 100) * CARD_BASE_WIDTH;
    const hy = (pattern.chrome.highlightY / 100) * CARD_BASE_HEIGHT;
    const hGrad = ctx.createRadialGradient(hx, hy, 0, hx, hy, CARD_BASE_WIDTH * 0.56);
    hGrad.addColorStop(0, "rgba(255,255,255,0.22)");
    hGrad.addColorStop(0.4, pattern.glowA.color);
    hGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, CARD_BASE_WIDTH, CARD_BASE_HEIGHT);

    for (const wave of pattern.chrome.waves) {
      ctx.beginPath();
      for (let x = -40; x <= CARD_BASE_WIDTH + 40; x += 36) {
        const t = (x / CARD_BASE_WIDTH) * Math.PI * 1.75 + wave.phase;
        const y = (wave.yBase + Math.sin(t) * wave.amp) * scaleY;
        if (x === -40) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = wave.color;
      ctx.globalAlpha = wave.opacity;
      ctx.lineWidth = wave.strokeWidth * scaleX;
      ctx.lineCap = "round";
      ctx.stroke();
    }
    ctx.restore();
  } else if (theme.id === "glass-block") {
    ctx.save();
    const tw = pattern.block.tileW * scaleX;
    const th = pattern.block.tileH * scaleY;
    const ox = pattern.block.offsetX * scaleX;
    const oy = pattern.block.offsetY * scaleY;

    ctx.strokeStyle = "rgba(11, 18, 33, 0.14)";
    ctx.lineWidth = 2;
    for (let x = -ox; x < CARD_BASE_WIDTH + tw; x += tw) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CARD_BASE_HEIGHT);
      ctx.stroke();
    }
    for (let y = -oy; y < CARD_BASE_HEIGHT + th; y += th) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CARD_BASE_WIDTH, y);
      ctx.stroke();
    }

    for (const cell of pattern.block.litCells) {
      const cx = cell.col * tw - ox + 6;
      const cy = cell.row * th - oy + 6;
      const cw = Math.max(28, tw - 12);
      const ch = Math.max(28, th - 12);
      ctx.globalAlpha = cell.opacity;
      drawRoundedRect(ctx, cx, cy, cw, ch, 14);
      ctx.fillStyle = cell.tint;
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. Theme readability scrim
  const stops = isCover ? theme.canvasCoverStops : theme.canvasInnerStops;
  const scrim = ctx.createLinearGradient(0, 0, 0, CARD_BASE_HEIGHT);
  for (const [offset, color] of stops) {
    scrim.addColorStop(offset, color);
  }
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, CARD_BASE_WIDTH, CARD_BASE_HEIGHT);
}

function drawChromeHeaderFooter(
  ctx: CanvasRenderingContext2D,
  deck: CardNewsDeck,
  slideIndex: number,
  kicker: string,
  theme: CardNewsThemeSpec
) {
  const padX = 76;

  // Top bar
  drawPill(ctx, kicker, padX, 64, {
    bg: theme.surface,
    border: theme.border,
    ink: theme.accent,
    fontSize: 25,
    fontWeight: 700,
    padX: 26,
    height: 52,
    fontKind: "mono",
  });

  // Slide index badge 01 / 06
  const pageText = `${String(slideIndex + 1).padStart(2, "0")} / 06`;
  ctx.save();
  ctx.font = `700 26px ${getFontStack("mono")}`;
  const pageW = ctx.measureText(pageText).width;
  ctx.fillStyle = theme.textSubtle;
  ctx.textBaseline = "middle";
  ctx.fillText(pageText, CARD_BASE_WIDTH - padX - pageW, 90);
  ctx.restore();

  // Bottom bar
  const footerY = CARD_BASE_HEIGHT - 86;
  ctx.save();
  ctx.strokeStyle = theme.borderSubtle;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, footerY - 26);
  ctx.lineTo(CARD_BASE_WIDTH - padX, footerY - 26);
  ctx.stroke();

  ctx.font = `700 24px ${getFontStack("display")}`;
  ctx.fillStyle = theme.textPrimary;
  ctx.textBaseline = "middle";
  ctx.fillText(deck.brand.name, padX, footerY + 12);

  ctx.font = `500 22px ${getFontStack("mono")}`;
  ctx.fillStyle = theme.textSubtle;
  const handleW = ctx.measureText(deck.brand.handle).width;
  ctx.fillText(deck.brand.handle, CARD_BASE_WIDTH - padX - handleW, footerY + 12);

  // Slide progress dots centered
  const dotSpacing = 20;
  const totalDotsW = 5 * dotSpacing + 32;
  let dotX = (CARD_BASE_WIDTH - totalDotsW) / 2;
  for (let i = 0; i < 6; i += 1) {
    const active = i === slideIndex;
    const w = active ? 32 : 8;
    drawRoundedRect(ctx, dotX, footerY + 8, w, 8, 4);
    ctx.fillStyle = active ? theme.accent : theme.border;
    ctx.fill();
    dotX += w + 12;
  }
  ctx.restore();
}

function fitHeadlineFontSize(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  maxWidth: number,
  startSize: number,
  minSize: number
): number {
  let fontSize = startSize;
  while (fontSize > minSize) {
    ctx.font = `800 ${fontSize}px ${getFontStack("display")}`;
    const widest = Math.max(...lines.map((line) => ctx.measureText(line).width), 0);
    if (widest <= maxWidth) break;
    fontSize -= 4;
  }
  return fontSize;
}

function drawSlide01(
  ctx: CanvasRenderingContext2D,
  deck: CardNewsDeck,
  theme: CardNewsThemeSpec
) {
  const s = deck.slides.slide01;
  const padX = 76;
  const maxW = CARD_BASE_WIDTH - padX * 2;

  // Subject eyebrow (leadIn)
  ctx.save();
  ctx.font = `700 34px ${getFontStack("sans")}`;
  ctx.fillStyle = theme.accent;
  ctx.textBaseline = "top";
  const leadLines = wrapTextLines(ctx, s.leadIn, maxW, 1);
  let y = 186;
  if (leadLines[0]) {
    ctx.fillText(leadLines[0], padX, y);
    y += 52;
  }

  // Intuitive 2-line power hook with auto-fitted bold display scale
  y += 18;
  const hookLines = s.powerHook
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const maxLineLen = Math.max(...hookLines.map((l) => l.length), 0);
  const startFont = maxLineLen <= 12 ? 86 : maxLineLen <= 15 ? 74 : 64;
  const hookFontSize = fitHeadlineFontSize(ctx, hookLines, maxW, startFont, 42);
  const hookLineHeight = Math.round(hookFontSize * 1.24);
  ctx.font = `800 ${hookFontSize}px ${getFontStack("display")}`;

  for (let i = 0; i < Math.min(3, hookLines.length); i += 1) {
    const line = hookLines[i];
    const wrapped = wrapTextLines(ctx, line, maxW, 2);
    for (const wLine of wrapped) {
      const hasAccent =
        s.accentHighlight && wLine.includes(s.accentHighlight);
      ctx.fillStyle = hasAccent || i === 1 ? theme.accent : theme.textPrimary;
      ctx.fillText(wLine, padX, y);
      y += hookLineHeight;
    }
  }

  // Sub-tag frosted pill
  y += 28;
  drawPill(ctx, s.subTag, padX, y, {
    bg: theme.accentSoft,
    border: theme.accentBorder,
    ink: theme.textPrimary,
    fontSize: 28,
    fontWeight: 700,
    padX: 28,
    height: 62,
    fontKind: "sans",
  });

  // Bottom frosted glass summary dock (clean oneLiner context — no redundant title repeat)
  const dockY = 890;
  const dockH = 300;
  drawGlassPanel(ctx, padX, dockY, maxW, dockH, 28, theme, { elevated: true });

  ctx.font = `600 32px ${getFontStack("sans")}`;
  ctx.fillStyle = theme.textPrimary;
  const summaryCopy = cleanInlineText(deck.oneLiner || deck.title);
  const summaryLines = wrapTextLines(ctx, summaryCopy, maxW - 88, 3);
  let ty = dockY + 46;
  for (const line of summaryLines) {
    ctx.fillText(line, padX + 44, ty);
    ty += 46;
  }

  // Swipe cue pill inside dock bottom
  drawPill(ctx, s.swipeCue, padX + 44, dockY + dockH - 76, {
    bg: theme.ctaBg,
    ink: theme.ctaInk,
    fontSize: 25,
    fontWeight: 800,
    padX: 28,
    height: 52,
    fontKind: "sans",
  });

  ctx.restore();
}

function drawSlide02(
  ctx: CanvasRenderingContext2D,
  deck: CardNewsDeck,
  theme: CardNewsThemeSpec
) {
  const s = deck.slides.slide02;
  const padX = 76;
  const maxW = CARD_BASE_WIDTH - padX * 2;

  ctx.save();
  ctx.textBaseline = "top";
  ctx.font = `600 28px ${getFontStack("sans")}`;
  ctx.fillStyle = theme.textSubtle;
  ctx.fillText(s.leadIn, padX, 152);

  ctx.font = `800 62px ${getFontStack("display")}`;
  ctx.fillStyle = theme.textPrimary;
  ctx.fillText(s.title, padX, 198);

  // Full-width BEFORE frosted band
  const bandH = 385;
  const topY = 296;
  drawGlassPanel(ctx, padX, topY, maxW, bandH, 26, theme, {
    border: theme.errorBorder,
  });
  drawPill(ctx, s.before.label, padX + 36, topY + 34, {
    bg: theme.errorSoft,
    border: theme.errorBorder,
    ink: theme.error,
    fontSize: 22,
    fontWeight: 700,
    padX: 20,
    height: 44,
    fontKind: "mono",
  });

  ctx.font = `600 22px ${getFontStack("mono")}`;
  ctx.fillStyle = theme.textSubtle;
  ctx.fillText(s.before.uiTitle, padX + 36, topY + 98);

  let py = topY + 144;
  for (let i = 0; i < 3; i += 1) {
    const pt = s.before.points[i] || "";
    const ui = s.before.uiLines[i] || "";
    ctx.font = `700 32px ${getFontStack("sans")}`;
    ctx.fillStyle = theme.textPrimary;
    ctx.fillText(`×  ${pt}`, padX + 36, py);
    if (ui) {
      ctx.font = `500 22px ${getFontStack("mono")}`;
      ctx.fillStyle = theme.textSubtle;
      const uw = ctx.measureText(ui).width;
      ctx.fillText(ui, padX + maxW - 36 - uw, py + 6);
    }
    py += 74;
  }

  // Full-width AFTER elevated frosted band
  const botY = topY + bandH + 30;
  drawGlassPanel(ctx, padX, botY, maxW, bandH, 26, theme, {
    elevated: true,
    border: theme.accentBorder,
  });
  drawPill(ctx, s.after.label, padX + 36, botY + 34, {
    bg: theme.accentSoft,
    border: theme.accentBorder,
    ink: theme.accent,
    fontSize: 22,
    fontWeight: 700,
    padX: 20,
    height: 44,
    fontKind: "mono",
  });

  ctx.font = `600 22px ${getFontStack("mono")}`;
  ctx.fillStyle = theme.textSubtle;
  ctx.fillText(s.after.uiTitle, padX + 36, botY + 98);

  py = botY + 144;
  for (let i = 0; i < 3; i += 1) {
    const pt = s.after.points[i] || "";
    const ui = s.after.uiLines[i] || "";
    ctx.font = `700 32px ${getFontStack("sans")}`;
    ctx.fillStyle = theme.textPrimary;
    ctx.fillText(`✓  ${pt}`, padX + 36, py);
    if (ui) {
      ctx.font = `600 22px ${getFontStack("mono")}`;
      ctx.fillStyle = theme.accent;
      const uw = ctx.measureText(ui).width;
      ctx.fillText(ui, padX + maxW - 36 - uw, py + 6);
    }
    py += 74;
  }

  // Footer takeaway bar
  const stripY = botY + bandH + 28;
  drawGlassPanel(ctx, padX, stripY, maxW, 74, 18, theme);
  ctx.font = `700 26px ${getFontStack("sans")}`;
  ctx.fillStyle = theme.accent;
  ctx.textBaseline = "middle";
  ctx.fillText(s.footer, padX + 32, stripY + 37);
  ctx.restore();
}

function drawSlide03(
  ctx: CanvasRenderingContext2D,
  deck: CardNewsDeck,
  theme: CardNewsThemeSpec
) {
  const s = deck.slides.slide03;
  const padX = 76;
  const maxW = CARD_BASE_WIDTH - padX * 2;

  ctx.save();
  ctx.textBaseline = "top";
  ctx.font = `600 28px ${getFontStack("sans")}`;
  ctx.fillStyle = theme.textSubtle;
  ctx.fillText(s.leadIn, padX, 152);

  ctx.font = `800 62px ${getFontStack("display")}`;
  ctx.fillStyle = theme.textPrimary;
  ctx.fillText(s.title, padX, 198);

  const gap = 28;
  const cardW = (maxW - gap) / 2;
  const cardH = 380;
  const startY = 304;

  s.items.slice(0, 4).forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = padX + col * (cardW + gap);
    const y = startY + row * (cardH + gap);

    drawGlassPanel(ctx, x, y, cardW, cardH, 26, theme, { elevated: idx === 0 });

    ctx.font = `700 22px ${getFontStack("mono")}`;
    ctx.fillStyle = theme.textSubtle;
    ctx.fillText(`0${idx + 1}`, x + 32, y + 32);

    drawPill(ctx, item.verdict, x + 32, y + 76, {
      bg: theme.accentSoft,
      border: theme.accentBorder,
      ink: theme.accent,
      fontSize: 24,
      fontWeight: 800,
      padX: 20,
      height: 48,
      fontKind: "mono",
    });

    ctx.font = `800 40px ${getFontStack("sans")}`;
    ctx.fillStyle = theme.textPrimary;
    const nameLines = wrapTextLines(ctx, item.name, cardW - 64, 2);
    let ny = y + 146;
    for (const line of nameLines) {
      ctx.fillText(line, x + 32, ny);
      ny += 48;
    }

    ctx.font = `500 29px ${getFontStack("sans")}`;
    ctx.fillStyle = theme.textMuted;
    const detLines = wrapTextLines(ctx, item.detail, cardW - 64, 3);
    let dy = Math.max(ny + 10, y + 252);
    for (const line of detLines) {
      ctx.fillText(line, x + 32, dy);
      dy += 38;
    }
  });

  // Bottom cliffhanger strip
  const stripY = startY + cardH * 2 + gap + 30;
  drawGlassPanel(ctx, padX, stripY, maxW, 74, 18, theme, {
    border: theme.accentBorder,
  });
  ctx.font = `700 26px ${getFontStack("sans")}`;
  ctx.fillStyle = theme.accent;
  ctx.textBaseline = "middle";
  ctx.fillText(s.cliffhangerFooter, padX + 32, stripY + 37);
  ctx.restore();
}

function drawSlide04(
  ctx: CanvasRenderingContext2D,
  deck: CardNewsDeck,
  theme: CardNewsThemeSpec
) {
  const s = deck.slides.slide04;
  const padX = 76;
  const maxW = CARD_BASE_WIDTH - padX * 2;

  ctx.save();
  ctx.textBaseline = "top";
  ctx.font = `600 28px ${getFontStack("sans")}`;
  ctx.fillStyle = theme.textSubtle;
  ctx.fillText(s.leadIn, padX, 152);

  ctx.font = `800 62px ${getFontStack("display")}`;
  ctx.fillStyle = theme.textPrimary;
  ctx.fillText(s.title, padX, 198);

  const bandH = 240;
  const gap = 26;
  let y = 308;

  s.bands.slice(0, 3).forEach((band, idx) => {
    drawGlassPanel(ctx, padX, y, maxW, bandH, 26, theme, {
      elevated: idx === 0,
      border: idx === 0 ? theme.accentBorder : theme.border,
    });

    drawPill(ctx, band.step, padX + 36, y + 34, {
      bg: theme.accentSoft,
      border: theme.accentBorder,
      ink: theme.accent,
      fontSize: 22,
      fontWeight: 800,
      padX: 20,
      height: 44,
      fontKind: "mono",
    });

    ctx.font = `800 42px ${getFontStack("sans")}`;
    ctx.fillStyle = theme.textPrimary;
    ctx.fillText(band.label, padX + 36, y + 96);

    ctx.font = `500 30px ${getFontStack("sans")}`;
    ctx.fillStyle = theme.textMuted;
    const fLines = wrapTextLines(ctx, band.formula, maxW - 72, 2);
    let fy = y + 156;
    for (const line of fLines) {
      ctx.fillText(line, padX + 36, fy);
      fy += 38;
    }

    y += bandH + gap;
  });

  // Lock rule strip
  drawGlassPanel(ctx, padX, y + 8, maxW, 78, 20, theme, {
    fill: theme.accentSoft,
    border: theme.accentBorder,
  });
  ctx.font = `700 26px ${getFontStack("mono")}`;
  ctx.fillStyle = theme.accent;
  ctx.textBaseline = "middle";
  ctx.fillText(s.lockRule, padX + 32, y + 8 + 39);
  ctx.restore();
}

function drawSlide05(
  ctx: CanvasRenderingContext2D,
  deck: CardNewsDeck,
  theme: CardNewsThemeSpec
) {
  const s = deck.slides.slide05;
  const padX = 76;
  const maxW = CARD_BASE_WIDTH - padX * 2;

  ctx.save();
  ctx.textBaseline = "top";
  ctx.font = `600 28px ${getFontStack("sans")}`;
  ctx.fillStyle = theme.textSubtle;
  ctx.fillText(s.leadIn, padX, 152);

  ctx.font = `800 62px ${getFontStack("display")}`;
  ctx.fillStyle = theme.textPrimary;
  ctx.fillText(s.title, padX, 198);

  // 3-step horizontal flow cards
  const stepGap = 20;
  const stepW = (maxW - stepGap * 2) / 3;
  const stepY = 304;
  const stepH = 176;
  s.steps.slice(0, 3).forEach((step, idx) => {
    const sx = padX + idx * (stepW + stepGap);
    drawGlassPanel(ctx, sx, stepY, stepW, stepH, 22, theme);

    ctx.font = `700 24px ${getFontStack("mono")}`;
    ctx.fillStyle = theme.accent;
    ctx.fillText(step.num, sx + 24, stepY + 24);

    ctx.font = `800 34px ${getFontStack("sans")}`;
    ctx.fillStyle = theme.textPrimary;
    ctx.fillText(step.title, sx + 24, stepY + 64);

    ctx.font = `700 26px ${getFontStack("mono")}`;
    ctx.fillStyle = theme.textSubtle;
    ctx.fillText(step.metric, sx + 24, stepY + 122);
  });

  // Telemetry HUD glass panel
  const hudY = 514;
  const hudH = 602;
  drawGlassPanel(ctx, padX, hudY, maxW, hudH, 28, theme, {
    elevated: true,
    border: theme.accentBorder,
  });

  ctx.font = `700 22px ${getFontStack("mono")}`;
  ctx.fillStyle = theme.accent;
  ctx.fillText(s.hud.label, padX + 42, hudY + 40);

  ctx.font = `800 96px ${getFontStack("display")}`;
  ctx.fillStyle = theme.textPrimary;
  ctx.fillText(s.hud.primaryStat, padX + 42, hudY + 84);

  ctx.font = `600 28px ${getFontStack("sans")}`;
  ctx.fillStyle = theme.textMuted;
  ctx.fillText(s.hud.primaryUnit, padX + 42, hudY + 202);

  // 4 progress bars
  let by = hudY + 278;
  const barTrackW = maxW - 84;
  for (const bar of s.hud.bars.slice(0, 4)) {
    ctx.font = `600 26px ${getFontStack("sans")}`;
    ctx.fillStyle = theme.textPrimary;
    ctx.fillText(bar.label, padX + 42, by);

    const valStr = `${bar.value}%`;
    ctx.font = `700 26px ${getFontStack("mono")}`;
    ctx.fillStyle = bar.highlight ? theme.accent : theme.textMuted;
    const vw = ctx.measureText(valStr).width;
    ctx.fillText(valStr, padX + maxW - 42 - vw, by);

    const trackY = by + 40;
    drawRoundedRect(ctx, padX + 42, trackY, barTrackW, 18, 9);
    ctx.fillStyle = theme.borderSubtle;
    ctx.fill();

    const fillW = Math.max(18, Math.round((Math.min(100, bar.value) / 100) * barTrackW));
    drawRoundedRect(ctx, padX + 42, trackY, fillW, 18, 9);
    ctx.fillStyle = bar.highlight ? theme.accent : theme.textMuted;
    ctx.fill();

    by += 78;
  }

  ctx.font = `600 24px ${getFontStack("sans")}`;
  ctx.fillStyle = theme.textSubtle;
  ctx.fillText(s.footer, padX, hudY + hudH + 26);
  ctx.restore();
}

function drawSlide06(
  ctx: CanvasRenderingContext2D,
  deck: CardNewsDeck,
  theme: CardNewsThemeSpec
) {
  const s = deck.slides.slide06;
  const padX = 76;
  const maxW = CARD_BASE_WIDTH - padX * 2;

  ctx.save();
  ctx.textBaseline = "top";
  ctx.font = `600 30px ${getFontStack("sans")}`;
  ctx.fillStyle = theme.textMuted;
  ctx.fillText(s.leadIn, padX, 162);

  const titleLines = s.title
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  ctx.font = `800 84px ${getFontStack("display")}`;
  let y = 216;
  titleLines.forEach((line, idx) => {
    ctx.fillStyle = idx === 1 ? theme.accent : theme.textPrimary;
    ctx.fillText(line, padX, y);
    y += 102;
  });

  // 3 Checklist frosted glass rows
  let cy = y + 36;
  const rowH = 132;
  s.checklist.slice(0, 3).forEach((item, idx) => {
    drawGlassPanel(ctx, padX, cy, maxW, rowH, 24, theme, { elevated: true });

    // Check badge circle
    drawRoundedRect(ctx, padX + 34, cy + 38, 56, 56, 16);
    ctx.fillStyle = theme.accentSoft;
    ctx.fill();
    ctx.strokeStyle = theme.accentBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = `800 26px ${getFontStack("mono")}`;
    ctx.fillStyle = theme.accent;
    ctx.textBaseline = "middle";
    ctx.fillText(`0${idx + 1}`, padX + 46, cy + 66);

    ctx.font = `700 34px ${getFontStack("sans")}`;
    ctx.fillStyle = theme.textPrimary;
    ctx.fillText(item, padX + 116, cy + 66);

    ctx.textBaseline = "top";
    cy += rowH + 24;
  });

  // High-contrast CTA button
  const ctaY = Math.min(cy + 34, 1026);
  const ctaH = 104;
  drawRoundedRect(ctx, padX, ctaY, maxW, ctaH, 26);
  if (theme.id === "liquid-chrome") {
    const grad = ctx.createLinearGradient(padX, ctaY, padX + maxW, ctaY + ctaH);
    grad.addColorStop(0, "#FFFFFF");
    grad.addColorStop(0.5, "#D8E0F0");
    grad.addColorStop(1, "#C4B5FD");
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = theme.ctaBg;
  }
  ctx.fill();

  ctx.font = `800 34px ${getFontStack("sans")}`;
  ctx.fillStyle = theme.ctaInk;
  ctx.textBaseline = "middle";
  const ctaW = ctx.measureText(s.ctaText).width;
  ctx.fillText(s.ctaText, padX + (maxW - ctaW) / 2, ctaY + ctaH / 2);

  ctx.font = `500 24px ${getFontStack("sans")}`;
  ctx.fillStyle = theme.textMuted;
  const subW = ctx.measureText(s.ctaSub).width;
  ctx.fillText(s.ctaSub, padX + (maxW - subW) / 2, ctaY + ctaH + 40);
  ctx.restore();
}

function drawCustomCoverBackdrop(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  isHeroSlide: boolean
) {
  ctx.fillStyle = "#06070A";
  ctx.fillRect(0, 0, CARD_BASE_WIDTH, CARD_BASE_HEIGHT);

  const imgRatio = img.width / img.height;
  const canvasRatio = CARD_BASE_WIDTH / CARD_BASE_HEIGHT;
  let drawW = CARD_BASE_WIDTH;
  let drawH = CARD_BASE_HEIGHT;
  if (imgRatio > canvasRatio) {
    drawH = CARD_BASE_HEIGHT;
    drawW = drawH * imgRatio;
  } else {
    drawW = CARD_BASE_WIDTH;
    drawH = drawW / imgRatio;
  }
  const panX = (CARD_BASE_WIDTH - drawW) * 0.5;
  const panY = 0; // Align top so upper-60% hero sculpture never shifts down

  ctx.save();
  ctx.globalAlpha = isHeroSlide ? 1.0 : 0.4;
  ctx.drawImage(img, panX, panY, drawW, drawH);
  ctx.restore();

  const scrim = ctx.createLinearGradient(0, 0, 0, CARD_BASE_HEIGHT);
  if (isHeroSlide) {
    scrim.addColorStop(0, "rgba(5, 7, 12, 0.58)");
    scrim.addColorStop(0.22, "rgba(5, 7, 12, 0.04)");
    scrim.addColorStop(0.48, "rgba(5, 7, 12, 0.00)");
    scrim.addColorStop(0.68, "rgba(5, 7, 12, 0.78)");
    scrim.addColorStop(0.84, "rgba(4, 6, 11, 0.95)");
    scrim.addColorStop(1, "rgba(4, 6, 11, 0.98)");
  } else {
    scrim.addColorStop(0, "rgba(4, 6, 11, 0.82)");
    scrim.addColorStop(0.5, "rgba(5, 8, 15, 0.74)");
    scrim.addColorStop(1, "rgba(4, 6, 11, 0.88)");
  }
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, CARD_BASE_WIDTH, CARD_BASE_HEIGHT);
}

function drawSlide01CustomCover(
  ctx: CanvasRenderingContext2D,
  deck: CardNewsDeck,
  theme: CardNewsThemeSpec
) {
  const s = deck.slides.slide01;
  const padX = 76;
  const maxW = CARD_BASE_WIDTH - padX * 2;

  ctx.save();
  ctx.textBaseline = "top";

  const hookLines = s.powerHook
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  // Anchor typography cleanly into the pitch-obsidian lower 38% (upper 58% showcases 3D hero!)
  let y = hookLines.length <= 1 ? 860 : 780;
  ctx.font = `700 32px ${getFontStack("sans")}`;
  ctx.fillStyle = theme.accent;
  const leadLines = wrapTextLines(ctx, s.leadIn, maxW, 1);
  if (leadLines[0]) {
    ctx.fillText(leadLines[0], padX, y);
    y += 48;
  }

  const maxLineLen = Math.max(...hookLines.map((l) => l.length), 0);
  const startFont = maxLineLen <= 12 ? 76 : maxLineLen <= 15 ? 66 : 58;
  const hookFontSize = fitHeadlineFontSize(ctx, hookLines, maxW, startFont, 42);
  const hookLineHeight = Math.round(hookFontSize * 1.24);
  ctx.font = `800 ${hookFontSize}px ${getFontStack("display")}`;

  for (let i = 0; i < Math.min(2, hookLines.length); i += 1) {
    const line = hookLines[i];
    const wrapped = wrapTextLines(ctx, line, maxW, 2);
    for (const wLine of wrapped) {
      const hasAccent = s.accentHighlight && wLine.includes(s.accentHighlight);
      ctx.fillStyle = hasAccent || i === 1 ? theme.accent : "#FFFFFF";
      ctx.fillText(wLine, padX, y);
      y += hookLineHeight;
    }
  }

  // Surgical accent rule
  y += 14;
  ctx.fillStyle = theme.accent;
  drawRoundedRect(ctx, padX, y, 108, 6, 3);
  ctx.fill();
  ctx.fillStyle = "rgba(226, 232, 240, 0.16)";
  ctx.fillRect(padX + 108, y + 2, maxW - 108, 2);
  y += 28;

  // Concise oneLiner context (no double title repetition)
  ctx.font = `500 31px ${getFontStack("sans")}`;
  ctx.fillStyle = "#E2E8F0";
  const summaryLines = wrapTextLines(ctx, cleanInlineText(deck.oneLiner || deck.title), maxW, 2);
  for (const line of summaryLines) {
    ctx.fillText(line, padX, y);
    y += 44;
  }

  // Sub-tag pill (clamped for clean breathing room above footer)
  y = Math.min(y + 14, 1162);
  drawPill(ctx, s.subTag, padX, y, {
    bg: theme.accentSoft,
    border: theme.accentBorder,
    ink: "#FFFFFF",
    fontSize: 26,
    fontWeight: 700,
    padX: 26,
    height: 54,
    fontKind: "sans",
  });
  ctx.restore();
}

export async function renderSlideToBlob(
  deck: CardNewsDeck,
  slideIndex: number,
  themeId: CardNewsThemeId,
  scale: CardExportScale = 1,
  options?: { preferStudioTexture?: boolean }
): Promise<Blob> {
  if (typeof document === "undefined") {
    throw new Error("Canvas PNG export is only available in browser environments.");
  }

  const safeCoverUrl = options?.preferStudioTexture
    ? null
    : resolveSafeCoverImageUrl(deck.coverImageUrl);
  const safeCoverAccent = resolveSafeCoverAccent(deck.coverAccentColor);

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  let customCoverImg: HTMLImageElement | null = null;
  if (safeCoverUrl) {
    try {
      customCoverImg = await loadStudioImage(safeCoverUrl);
    } catch {
      customCoverImg = null;
    }
  }

  const hasCustomCover = Boolean(customCoverImg);
  const baseTheme = hasCustomCover
    ? {
        ...CARD_NEWS_THEMES["fluted-glass"],
        bg: "#06070A",
        surface: "rgba(8, 12, 24, 0.76)",
        surfaceElevated: "rgba(10, 15, 30, 0.88)",
        border: "rgba(226, 232, 240, 0.18)",
        borderSubtle: "rgba(226, 232, 240, 0.12)",
      }
    : (CARD_NEWS_THEMES[themeId] ?? CARD_NEWS_THEMES["fluted-glass"]);
  const pattern = getCardVisualPattern(deck.slug, baseTheme.id, deck.category);
  const accentColor = hasCustomCover
    ? (safeCoverAccent ?? pattern.accentColor)
    : pattern.accentColor;
  const theme: CardNewsThemeSpec = {
    ...baseTheme,
    accent: accentColor,
    accentSoft: hasCustomCover
      ? hexToRgba(accentColor, 0.16)
      : pattern.accentSoft,
    accentBorder: hasCustomCover
      ? hexToRgba(accentColor, 0.48)
      : pattern.accentBorder,
  };

  const studioImg = customCoverImg ?? (await loadStudioImage(theme.studioImage));

  const canvas = document.createElement("canvas");
  canvas.width = CARD_BASE_WIDTH * scale;
  canvas.height = CARD_BASE_HEIGHT * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Failed to acquire 2D canvas context.");
  }

  ctx.scale(scale, scale);

  const clampedIdx = Math.max(0, Math.min(5, slideIndex));
  if (hasCustomCover && customCoverImg) {
    drawCustomCoverBackdrop(ctx, customCoverImg, clampedIdx === 0);
  } else {
    drawBackdrop(ctx, studioImg, theme, pattern, clampedIdx === 0 || clampedIdx === 5);
  }

  const kickers = [
    deck.slides.slide01.kicker,
    deck.slides.slide02.kicker,
    deck.slides.slide03.kicker,
    deck.slides.slide04.kicker,
    deck.slides.slide05.kicker,
    deck.slides.slide06.kicker,
  ];
  drawChromeHeaderFooter(ctx, deck, clampedIdx, kickers[clampedIdx], theme);

  switch (clampedIdx) {
    case 0:
      if (hasCustomCover) {
        drawSlide01CustomCover(ctx, deck, theme);
      } else {
        drawSlide01(ctx, deck, theme);
      }
      break;
    case 1:
      drawSlide02(ctx, deck, theme);
      break;
    case 2:
      drawSlide03(ctx, deck, theme);
      break;
    case 3:
      drawSlide04(ctx, deck, theme);
      break;
    case 4:
      drawSlide05(ctx, deck, theme);
      break;
    case 5:
      drawSlide06(ctx, deck, theme);
      break;
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Canvas failed to encode PNG blob."));
      },
      "image/png",
      1
    );
  });
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function exportSlidePng(
  deck: CardNewsDeck,
  slideIndex: number,
  themeId: CardNewsThemeId,
  scale: CardExportScale = 1,
  options?: { preferStudioTexture?: boolean }
): Promise<string> {
  const blob = await renderSlideToBlob(deck, slideIndex, themeId, scale, options);
  const modeTag =
    !options?.preferStudioTexture && resolveSafeCoverImageUrl(deck.coverImageUrl)
      ? "3d-cover"
      : themeId;
  const filename = `${deck.slug}-slide-0${slideIndex + 1}-${modeTag}.png`;
  triggerBlobDownload(blob, filename);
  return filename;
}

export async function exportAllSlidesPng(
  deck: CardNewsDeck,
  themeId: CardNewsThemeId,
  scale: CardExportScale = 1,
  onProgress?: (completed: number, total: number) => void,
  options?: { preferStudioTexture?: boolean }
): Promise<string[]> {
  const filenames: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const filename = await exportSlidePng(deck, i, themeId, scale, options);
    filenames.push(filename);
    onProgress?.(i + 1, 6);
    // Gentle pause between multi-file downloads so browsers don't suppress consecutive triggers
    if (i < 5) {
      await new Promise((resolve) => window.setTimeout(resolve, 180));
    }
  }
  return filenames;
}
