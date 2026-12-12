import type { SignalStrength, TrendCategory } from "@/db/schema";
import { CATEGORY_META, SIGNAL_META } from "@/lib/constants";

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seedStr: string) {
  let state = hashString(seedStr) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function r1(n: number): number {
  return Math.round(n * 10) / 10;
}

function renderCategoryMotif(
  category: TrendCategory,
  primary: string,
  secondary: string,
  rng: () => number,
  uid: string
) {
  const cx = r1(240 + (rng() - 0.5) * 90);
  const cy = r1(110 + (rng() - 0.5) * 36);

  switch (category) {
    case "ai-models": {
      // Neural Singularity Prism: interference rings + radial tensor rays + glowing core
      const rays = Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2 + rng() * 0.12;
        const len = 68 + rng() * 68;
        return {
          x2: r1(cx + Math.cos(angle) * len),
          y2: r1(cy + Math.sin(angle) * len),
          op: r1(0.2 + rng() * 0.45),
        };
      });
      return (
        <g>
          {[32, 58, 88, 122].map((rad, i) => (
            <circle
              key={rad}
              cx={cx}
              cy={cy}
              r={rad}
              fill="none"
              stroke={i % 2 === 0 ? primary : secondary}
              strokeOpacity={r1(0.42 - i * 0.08)}
              strokeWidth={i === 0 ? 1.5 : 1}
              strokeDasharray={i === 2 ? "4 6" : undefined}
            />
          ))}
          {rays.map((ray, i) => (
            <line
              key={i}
              x1={cx}
              y1={cy}
              x2={ray.x2}
              y2={ray.y2}
              stroke={i % 3 === 0 ? secondary : primary}
              strokeOpacity={ray.op}
              strokeWidth="1"
            />
          ))}
          <polygon
            points={`${cx},${r1(cy - 34)} ${r1(cx + 30)},${cy} ${cx},${r1(cy + 34)} ${r1(cx - 30)},${cy}`}
            fill={`url(#${uid}-accent)`}
            fillOpacity="0.34"
            stroke={primary}
            strokeOpacity="0.85"
            strokeWidth="1.2"
          />
          <circle cx={cx} cy={cy} r="7" fill="#FFFFFF" fillOpacity="0.92" />
        </g>
      );
    }

    case "agents": {
      // Autonomous Swarm Topology: orchestrated satellite nodes & curved filaments
      const satellites = Array.from({ length: 7 }, (_, i) => {
        const angle = (i / 7) * Math.PI * 2 + rng() * 0.45;
        const dist = 54 + rng() * 76;
        return {
          x: r1(cx + Math.cos(angle) * dist),
          y: r1(cy + Math.sin(angle) * dist * 0.72),
          r: r1(3.2 + rng() * 3.8),
        };
      });
      return (
        <g>
          <ellipse
            cx={cx}
            cy={cy}
            rx="126"
            ry="66"
            fill="none"
            stroke={primary}
            strokeOpacity="0.22"
            strokeDasharray="3 6"
          />
          <ellipse
            cx={cx}
            cy={cy}
            rx="78"
            ry="42"
            fill="none"
            stroke={secondary}
            strokeOpacity="0.32"
          />
          {satellites.map((node, i) => {
            const next = satellites[(i + 2) % satellites.length];
            const mx = r1((node.x + cx) / 2 + (rng() - 0.5) * 28);
            const my = r1((node.y + cy) / 2 + (rng() - 0.5) * 24);
            return (
              <g key={i}>
                <path
                  d={`M ${cx} ${cy} Q ${mx} ${my} ${node.x} ${node.y}`}
                  fill="none"
                  stroke={i % 2 === 0 ? primary : secondary}
                  strokeOpacity="0.52"
                  strokeWidth="1.2"
                />
                <line
                  x1={node.x}
                  y1={node.y}
                  x2={next.x}
                  y2={next.y}
                  stroke={primary}
                  strokeOpacity="0.18"
                  strokeWidth="0.9"
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={r1(node.r + 4.5)}
                  fill="none"
                  stroke={primary}
                  strokeOpacity="0.32"
                  strokeWidth="0.9"
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.r}
                  fill={i % 3 === 0 ? secondary : primary}
                />
              </g>
            );
          })}
          <circle
            cx={cx}
            cy={cy}
            r="16"
            fill={`url(#${uid}-accent)`}
            fillOpacity="0.4"
            stroke={primary}
            strokeWidth="1.4"
          />
          <circle cx={cx} cy={cy} r="5" fill="#FFFFFF" fillOpacity="0.95" />
        </g>
      );
    }

    case "dev-tools": {
      // Isometric Precision Engine: stacked translucent glass planes + calibration ticks
      const layers = [0, 1, 2, 3];
      return (
        <g>
          {layers.map((layer) => {
            const yOff = r1(cy + 34 - layer * 22);
            const w = 96 - layer * 10;
            const h = 34 - layer * 3;
            return (
              <g key={layer}>
                <polygon
                  points={`${cx},${r1(yOff - h)} ${r1(cx + w)},${yOff} ${cx},${r1(yOff + h)} ${r1(cx - w)},${yOff}`}
                  fill={layer === 3 ? `url(#${uid}-accent)` : primary}
                  fillOpacity={r1(0.08 + layer * 0.08)}
                  stroke={layer % 2 === 0 ? primary : secondary}
                  strokeOpacity={r1(0.32 + layer * 0.16)}
                  strokeWidth="1.2"
                />
              </g>
            );
          })}
          <line
            x1={cx}
            y1={r1(cy - 78)}
            x2={cx}
            y2={r1(cy + 78)}
            stroke={secondary}
            strokeOpacity="0.35"
            strokeDasharray="3 4"
          />
          <circle cx={cx} cy={r1(cy - 32)} r="5.5" fill="#FFFFFF" fillOpacity="0.92" />
        </g>
      );
    }

    case "infra": {
      // Hyperscale Compute Strata: sweeping multi-ribbon photonic waveforms
      const ribbons = Array.from({ length: 5 }, (_, i) => {
        const yBase = 48 + i * 28;
        const amp = 16 + rng() * 24;
        const shift = (rng() - 0.5) * 40;
        const d = `M -10 ${yBase} C ${r1(120 + shift)} ${r1(yBase - amp)}, ${r1(240 - shift)} ${r1(yBase + amp)}, 490 ${r1(yBase - amp * 0.4)}`;
        return { d, i };
      });
      return (
        <g>
          {ribbons.map(({ d, i }) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke={i % 2 === 0 ? primary : secondary}
              strokeOpacity={r1(0.24 + i * 0.12)}
              strokeWidth={r1(1 + i * 0.35)}
            />
          ))}
          {[92, 168, 244, 320, 396].map((x, idx) => {
            const h = r1(26 + rng() * 72);
            return (
              <g key={x}>
                <rect
                  x={x}
                  y={r1(172 - h)}
                  width="12"
                  height={h}
                  rx="3"
                  fill={idx % 2 === 0 ? primary : secondary}
                  fillOpacity="0.18"
                  stroke={idx % 2 === 0 ? primary : secondary}
                  strokeOpacity="0.52"
                  strokeWidth="1"
                />
                <circle
                  cx={x + 6}
                  cy={r1(172 - h)}
                  r="2.6"
                  fill="#FFFFFF"
                  fillOpacity="0.85"
                />
              </g>
            );
          })}
        </g>
      );
    }

    case "open-source": {
      // Decentralized Constellation: crystalline hex ring + radiating fork nodes
      const hexPts = Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        return {
          x: r1(cx + Math.cos(a) * 58),
          y: r1(cy + Math.sin(a) * 58),
          ox: r1(cx + Math.cos(a) * (96 + rng() * 28)),
          oy: r1(cy + Math.sin(a) * (76 + rng() * 18)),
        };
      });
      return (
        <g>
          <polygon
            points={hexPts.map((p) => `${p.x},${p.y}`).join(" ")}
            fill={`url(#${uid}-accent)`}
            fillOpacity="0.16"
            stroke={primary}
            strokeOpacity="0.65"
            strokeWidth="1.25"
          />
          {hexPts.map((p, i) => (
            <g key={i}>
              <line
                x1={cx}
                y1={cy}
                x2={p.ox}
                y2={p.oy}
                stroke={i % 2 === 0 ? primary : secondary}
                strokeOpacity="0.34"
                strokeWidth="1"
              />
              <circle cx={p.x} cy={p.y} r="3.6" fill={primary} />
              <circle
                cx={p.ox}
                cy={p.oy}
                r="4.5"
                fill="none"
                stroke={secondary}
                strokeOpacity="0.65"
                strokeWidth="1.1"
              />
              <circle cx={p.ox} cy={p.oy} r="2" fill="#FFFFFF" />
            </g>
          ))}
          <circle cx={cx} cy={cy} r="9" fill={primary} fillOpacity="0.9" />
          <circle cx={cx} cy={cy} r="3.5" fill="#FFFFFF" />
        </g>
      );
    }

    case "product": {
      // Refractive Spatial Lens: sculptural overlapping glass rings + focal beam
      return (
        <g>
          <ellipse
            cx={r1(cx - 34)}
            cy={cy}
            rx="84"
            ry="54"
            fill={primary}
            fillOpacity="0.1"
            stroke={primary}
            strokeOpacity="0.55"
            strokeWidth="1.25"
          />
          <ellipse
            cx={r1(cx + 34)}
            cy={cy}
            rx="84"
            ry="54"
            fill={secondary}
            fillOpacity="0.1"
            stroke={secondary}
            strokeOpacity="0.55"
            strokeWidth="1.25"
          />
          <circle
            cx={cx}
            cy={cy}
            r="34"
            fill={`url(#${uid}-accent)`}
            fillOpacity="0.32"
            stroke="#FFFFFF"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          <line
            x1="28"
            y1={cy}
            x2="452"
            y2={cy}
            stroke={primary}
            strokeOpacity="0.32"
            strokeDasharray="6 6"
          />
          <circle cx={cx} cy={cy} r="6" fill="#FFFFFF" fillOpacity="0.95" />
        </g>
      );
    }

    case "industry":
    default: {
      // Tectonic Shockwave Trajectory: exponential intelligence curve breaking upward
      const curvePoints = Array.from({ length: 24 }, (_, i) => {
        const t = i / 23;
        const x = r1(24 + t * 432);
        const y = r1(188 - Math.pow(t, 2.75) * 154);
        return `${x},${y}`;
      }).join(" ");

      return (
        <g>
          {[42, 82, 126, 174].map((r, i) => (
            <circle
              key={r}
              cx="392"
              cy="46"
              r={r}
              fill="none"
              stroke={i % 2 === 0 ? secondary : primary}
              strokeOpacity={r1(0.4 - i * 0.08)}
              strokeWidth="1.1"
              strokeDasharray={i === 2 ? "4 5" : undefined}
            />
          ))}
          <polyline
            points={curvePoints}
            fill="none"
            stroke={`url(#${uid}-accent)`}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="392" cy="46" r="7" fill={secondary} />
          <circle cx="392" cy="46" r="3" fill="#FFFFFF" />
        </g>
      );
    }
  }
}

export function SignalArtwork({
  slug,
  category,
  signalStrength,
  importanceScore,
  crossSourceCount,
  variant = "card",
  className = "",
}: {
  slug: string;
  category: TrendCategory;
  signalStrength: SignalStrength;
  importanceScore: number;
  crossSourceCount: number;
  variant?: "hero" | "card" | "banner";
  className?: string;
}) {
  const rng = createRng(`${slug}:${category}:${variant}`);
  const uid = `art-${hashString(`${slug}-${variant}`).toString(36)}`;

  const catMeta = CATEGORY_META[category] ?? CATEGORY_META["ai-models"];
  const sigMeta = SIGNAL_META[signalStrength] ?? SIGNAL_META.notable;

  const primary = catMeta.color;
  const secondary =
    signalStrength === "breaking" || importanceScore >= 90
      ? sigMeta.color
      : "#FBBF24";

  const glowX = r1(28 + rng() * 44);
  const glowY = r1(22 + rng() * 46);
  const stars = Array.from({ length: variant === "card" ? 10 : 18 }, () => ({
    x: r1(18 + rng() * 444),
    y: r1(14 + rng() * 192),
    r: r1(0.9 + rng() * 1.6),
    op: r1(0.25 + rng() * 0.55),
  }));

  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden bg-[#060A15] ${className}`}
    >
      <svg
        viewBox="0 0 480 220"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.04]"
      >
        <defs>
          <radialGradient
            id={`${uid}-bg`}
            cx={`${glowX}%`}
            cy={`${glowY}%`}
            r="72%"
          >
            <stop offset="0%" stopColor={primary} stopOpacity="0.34" />
            <stop offset="48%" stopColor={secondary} stopOpacity="0.12" />
            <stop offset="100%" stopColor="#050812" stopOpacity="1" />
          </radialGradient>

          <linearGradient id={`${uid}-accent`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={primary} />
            <stop offset="100%" stopColor={secondary} />
          </linearGradient>

          <pattern
            id={`${uid}-grid`}
            width="32"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke="#94A3B8"
              strokeOpacity="0.085"
              strokeWidth="0.7"
            />
          </pattern>
        </defs>

        {/* Deep Cosmic Canvas + Subtle Precision Grid */}
        <rect width="480" height="220" fill={`url(#${uid}-bg)`} />
        <rect width="480" height="220" fill={`url(#${uid}-grid)`} />

        {/* Ambient Distant Photons */}
        {stars.map((s, i) => (
          <circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill={i % 3 === 0 ? secondary : "#E2E8F0"}
            fillOpacity={s.op}
          />
        ))}

        {/* Category Signature Geometric Artwork */}
        {renderCategoryMotif(category, primary, secondary, rng, uid)}

        {/* Cross-Channel Convergence Orbital Arcs */}
        {crossSourceCount >= 2 && (
          <g>
            {Array.from({ length: Math.min(4, crossSourceCount) }, (_, idx) => (
              <path
                key={idx}
                d={`M ${r1(24 + idx * 14)} 210 Q 240 ${r1(120 - idx * 24)} ${r1(456 - idx * 14)} 210`}
                fill="none"
                stroke="#FBBF24"
                strokeOpacity={r1(0.26 - idx * 0.04)}
                strokeWidth="1"
              />
            ))}
          </g>
        )}

        {/* Fine Observatory Corner Reticles */}
        <path
          d="M 16 26 L 16 16 L 26 16 M 454 16 L 464 16 L 464 26 M 16 194 L 16 204 L 26 204 M 454 204 L 464 204 L 464 194"
          fill="none"
          stroke={primary}
          strokeOpacity="0.38"
          strokeWidth="1"
        />
      </svg>

      {/* Smooth Bottom Scrim into Card Surface */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#060A15] via-[#060A15]/60 to-transparent" />
    </div>
  );
}
