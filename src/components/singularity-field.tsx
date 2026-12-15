"use client";

import { useEffect, useRef } from "react";

interface FieldNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  colorIndex: number;
  phase: number;
}

const DARK_COLORS = ["#22D3EE", "#38BDF8", "#FBBF24", "#34D399"];
const LIGHT_COLORS = ["#0891B2", "#0284C7", "#D97706", "#059669"];

function seeded(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function SingularityField() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let isDark = document.documentElement.classList.contains("dark");
    let rafId = 0;

    const mouse = { x: -9999, y: -9999, active: false };

    const nodeCount = Math.min(54, Math.max(26, Math.floor((width * height) / 36000)));
    const nodes: FieldNode[] = Array.from({ length: nodeCount }, (_, i) => ({
      x: seeded(i + 1) * width,
      y: seeded(i + 101) * height,
      vx: (seeded(i + 201) - 0.5) * 0.28,
      vy: (seeded(i + 301) - 0.5) * 0.24 - 0.04,
      radius: 1.1 + seeded(i + 401) * 1.9,
      colorIndex: i % DARK_COLORS.length,
      phase: seeded(i + 501) * Math.PI * 2,
    }));

    function resize() {
      if (!canvas || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawFrame(time: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      const palette = isDark ? DARK_COLORS : LIGHT_COLORS;
      const lineBaseAlpha = isDark ? 0.16 : 0.12;
      const arcColor = isDark
        ? "rgba(56, 189, 248, 0.075)"
        : "rgba(8, 145, 178, 0.08)";
      const goldArc = isDark
        ? "rgba(251, 191, 36, 0.06)"
        : "rgba(217, 119, 6, 0.06)";

      // Subtle exponential horizon arcs anchored near top-right observatory focus
      const focusX = width * 0.78;
      const focusY = height * 0.22;
      const baseRadius = Math.min(width, height) * 0.22;

      ctx.save();
      ctx.lineWidth = 1;
      for (let r = 1; r <= 4; r += 1) {
        const radius = baseRadius * Math.pow(1.48, r - 1);
        ctx.beginPath();
        ctx.strokeStyle = r === 2 ? goldArc : arcColor;
        ctx.setLineDash(r % 2 === 0 ? [3, 9] : []);
        ctx.arc(focusX, focusY, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Exponential singularity trajectory curve sweeping across the backdrop
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = isDark
        ? "rgba(34, 211, 238, 0.1)"
        : "rgba(8, 145, 178, 0.1)";
      ctx.lineWidth = 1.25;
      const steps = 48;
      for (let s = 0; s <= steps; s += 1) {
        const t = s / steps;
        const px = t * width;
        const expCurve = Math.pow(t, 3.1);
        const py = height * 0.86 - expCurve * height * 0.72;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Update and render neural constellation nodes
      const maxLinkDist = 155;
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        if (!reduceMotion) {
          if (mouse.active) {
            const dx = mouse.x - n.x;
            const dy = mouse.y - n.y;
            const distSq = dx * dx + dy * dy;
            if (distSq > 64 && distSq < 48000) {
              const force = 0.00018;
              n.vx += dx * force * 0.22;
              n.vy += dy * force * 0.22;
            }
          }

          // Gentle velocity damping so motion stays silk-smooth
          n.vx *= 0.992;
          n.vy *= 0.992;
          if (Math.abs(n.vx) < 0.08) n.vx += (seeded(i + time * 0.0001) - 0.5) * 0.02;
          if (Math.abs(n.vy) < 0.08) n.vy -= 0.008;

          n.x += n.vx;
          n.y += n.vy;

          if (n.x < -20) n.x = width + 20;
          if (n.x > width + 20) n.x = -20;
          if (n.y < -20) n.y = height + 20;
          if (n.y > height + 20) n.y = -20;
        }
      }

      // Draw luminous filaments between nearby nodes
      ctx.lineWidth = 0.8;
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxLinkDist) {
            const alpha = (1 - dist / maxLinkDist) * lineBaseAlpha;
            ctx.strokeStyle = isDark
              ? `rgba(34, 211, 238, ${alpha.toFixed(3)})`
              : `rgba(8, 145, 178, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        // Subtle filament to cursor
        if (mouse.active) {
          const md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
          if (md < 180) {
            const alpha = (1 - md / 180) * (isDark ? 0.28 : 0.18);
            ctx.strokeStyle = isDark
              ? `rgba(251, 191, 36, ${alpha.toFixed(3)})`
              : `rgba(217, 119, 6, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
          }
        }
      }

      // Draw glowing signal nodes
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        const pulse = reduceMotion
          ? 0.75
          : 0.55 + 0.45 * Math.sin(time * 0.0018 + n.phase);
        ctx.fillStyle = palette[n.colorIndex];
        ctx.globalAlpha = (isDark ? 0.52 : 0.42) * pulse;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function loop(time: number) {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      drawFrame(time);
      rafId = window.requestAnimationFrame(loop);
    }

    function handleVisibilityChange() {
      if (reduceMotion) return;
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        rafId = window.requestAnimationFrame(loop);
      }
    }

    function handleMouseMove(e: MouseEvent) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    }

    function handleMouseLeave() {
      mouse.active = false;
    }

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains("dark");
      if (reduceMotion) {
        drawFrame(0);
      }
    });

    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    let idleHandle: number | null = null;
    let fallbackTimer: number | null = null;
    let started = false;

    function startCanvas() {
      if (started) return;
      started = true;
      resize();
      if (reduceMotion) {
        drawFrame(0);
      } else if (!document.hidden) {
        rafId = window.requestAnimationFrame(loop);
      }
    }

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("mouseleave", handleMouseLeave, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);

    if (typeof window.requestIdleCallback === "function") {
      idleHandle = window.requestIdleCallback(startCanvas, { timeout: 250 });
    } else {
      fallbackTimer = window.setTimeout(startCanvas, 120);
    }

    return () => {
      if (idleHandle !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleHandle);
      }
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
      }
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      themeObserver.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseleave", handleMouseLeave);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="observatory-backdrop absolute inset-0" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="observatory-grain absolute inset-0 opacity-40 dark:opacity-55" />
    </div>
  );
}
