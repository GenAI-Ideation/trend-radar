import type { SignalStrength, TrendCategory } from "@/db/schema";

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

/**
 * Renders 7 genuinely distinct editorial art worlds inspired by installed SVG skills:
 *  - ai-models:   Obsidian Solar Prism (halftone volcanic indigo + faceted coral/gold prism)
 *  - open-source: Vintage Screen-Print Emblem (warm cream paper + terracotta sun + forest ink)
 *  - infra:       Emerald Isometric Lab Diorama (true-isometric multi-tone emerald compute slabs)
 *  - agents:      Ultramarine Swarm Blueprint (drafting cobalt + chalk-white swarm topology)
 *  - dev-tools:   Studio Oblique Teal Spot (crisp silver studio + white/teal 3D object + hard shadow)
 *  - product:     Bold Pop Optical Graphic (velvet plum + chunky coral/gold/mint geometry + hatching)
 *  - industry:    Swiss Kinetic Editorial Poster (warm ivory + diagonal obsidian + signal vermilion)
 */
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
  const flip = rng() > 0.5;
  const shiftX = r1((rng() - 0.5) * 44);
  const shiftY = r1((rng() - 0.5) * 16);
  const highIntensity = importanceScore >= 90 || signalStrength === "breaking";

  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden ${className}`}
    >
      <svg
        viewBox="0 0 480 220"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.035]"
      >
        {category === "ai-models" && (
          <g>
            <defs>
              <radialGradient id={`${uid}-bg`} cx={flip ? "68%" : "36%"} cy="48%" r="72%">
                <stop offset="0%" stopColor="#FB7185" stopOpacity="0.42" />
                <stop offset="42%" stopColor="#F59E0B" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#0C0718" stopOpacity="1" />
              </radialGradient>
              <linearGradient id={`${uid}-facet-a`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
              <linearGradient id={`${uid}-facet-b`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FB7185" />
                <stop offset="100%" stopColor="#9F1239" />
              </linearGradient>
              <pattern id={`${uid}-dots`} width="10" height="10" patternUnits="userSpaceOnUse">
                <circle cx="5" cy="5" r="1.15" fill="#FDE68A" fillOpacity="0.18" />
              </pattern>
            </defs>

            <rect width="480" height="220" fill="#0C0718" />
            <rect width="480" height="220" fill={`url(#${uid}-bg)`} />
            <rect width="480" height="220" fill={`url(#${uid}-dots)`} />

            {/* Refracted light beams */}
            <g transform={`translate(${shiftX}, ${shiftY})`}>
              <polygon
                points="0,145 240,112 0,88"
                fill="#FBBF24"
                fillOpacity="0.14"
              />
              <polygon
                points="480,52 240,112 480,168"
                fill="#FB7185"
                fillOpacity="0.18"
              />
              {[58, 92, 128].map((rad, i) => (
                <circle
                  key={rad}
                  cx="240"
                  cy="115"
                  r={rad}
                  fill="none"
                  stroke={i === 0 ? "#FDE68A" : "#FB7185"}
                  strokeOpacity={r1(0.45 - i * 0.12)}
                  strokeWidth={i === 0 ? 1.4 : 1}
                  strokeDasharray={i === 1 ? "4 6" : undefined}
                />
              ))}

              {/* Faceted Obsidian Solar Prism */}
              <polygon
                points="240,40 302,118 240,136"
                fill={`url(#${uid}-facet-a)`}
                stroke="#FFFBEB"
                strokeOpacity="0.55"
                strokeWidth="1"
              />
              <polygon
                points="240,40 178,118 240,136"
                fill={`url(#${uid}-facet-b)`}
                stroke="#FFE4E6"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <polygon
                points="178,118 240,136 240,186"
                fill="#4C0519"
                stroke="#FB7185"
                strokeOpacity="0.5"
                strokeWidth="1"
              />
              <polygon
                points="302,118 240,136 240,186"
                fill="#78350F"
                stroke="#FBBF24"
                strokeOpacity="0.5"
                strokeWidth="1"
              />
              <circle cx="240" cy="112" r={highIntensity ? 8 : 6} fill="#FFFBEB" />
            </g>
          </g>
        )}

        {category === "open-source" && (
          <g>
            {/* Vintage Archival Screen-Print Emblem (Warm Cream, Terracotta, Forest Ink, Teal) */}
            <rect width="480" height="220" fill="#F5ECDD" />

            {/* Hard horizontal bottom splash band */}
            <rect x="0" y="166" width="480" height="54" fill="#182C25" />
            {/* Cream punch-out droplets along the ink line */}
            {[74, 118, 362, 404, 428].map((x, idx) => (
              <circle
                key={x}
                cx={r1(x + shiftX * 0.3)}
                cy={idx % 2 === 0 ? 178 : 186}
                r={idx % 2 === 0 ? 4.5 : 2.8}
                fill="#F5ECDD"
              />
            ))}

            <g transform={`translate(${shiftX * 0.7}, 0)`}>
              {/* Terracotta Sun Disc */}
              <circle cx="240" cy="114" r="68" fill="#D96B3F" />

              {/* Teal accent orbital ring */}
              <circle
                cx="240"
                cy="114"
                r="82"
                fill="none"
                stroke="#3A8375"
                strokeWidth="2.2"
                strokeDasharray="10 8"
              />

              {/* Cream Keyline Cutout behind Hero Monolith */}
              <polygon
                points="240,48 294,80 294,142 240,174 186,142 186,80"
                fill="#F5ECDD"
                stroke="#F5ECDD"
                strokeWidth="13"
                strokeLinejoin="round"
              />

              {/* Chunky Screen-Print Hexagonal Open-Weight Core */}
              <polygon
                points="240,54 288,82 288,138 240,166 192,138 192,82"
                fill="#E2B27A"
                stroke="#182C25"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              {/* Right carved shadow face */}
              <polygon
                points="240,54 288,82 288,138 240,166"
                fill="#B8834F"
                stroke="#182C25"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              {/* Inner fork branches */}
              <path
                d="M 240 144 L 240 108 M 240 108 L 218 90 M 240 108 L 262 90"
                fill="none"
                stroke="#182C25"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="218" cy="90" r="6.5" fill="#3A8375" stroke="#182C25" strokeWidth="2.8" />
              <circle cx="262" cy="90" r="6.5" fill="#D96B3F" stroke="#182C25" strokeWidth="2.8" />
              <circle cx="240" cy="144" r="6.5" fill="#F5ECDD" stroke="#182C25" strokeWidth="2.8" />
            </g>
          </g>
        )}

        {category === "infra" && (
          <g>
            {/* Emerald Isometric Lab Diorama */}
            <defs>
              <radialGradient id={`${uid}-bg`} cx="50%" cy="62%" r="68%">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#061915" stopOpacity="1" />
              </radialGradient>
            </defs>

            <rect width="480" height="220" fill="#061915" />
            <rect width="480" height="220" fill={`url(#${uid}-bg)`} />

            {/* Soft green pool shadow under slab */}
            <g transform={`translate(${shiftX * 0.6}, ${shiftY * 0.4})`}>
              <ellipse cx="240" cy="168" rx="148" ry="34" fill="#34D399" fillOpacity="0.16" />

              {/* Base Bevelled Isometric Slab */}
              <polygon
                points="240,94 374,142 240,190 106,142"
                fill="#E8F9F0"
                stroke="#0B3B2E"
                strokeWidth="1.5"
              />
              <polygon
                points="106,142 240,190 240,202 106,154"
                fill="#6EE7B7"
                stroke="#0B3B2E"
                strokeWidth="1.5"
              />
              <polygon
                points="374,142 240,190 240,202 374,154"
                fill="#0F766E"
                stroke="#0B3B2E"
                strokeWidth="1.5"
              />

              {/* Stacked True-Isometric Compute Towers */}
              {[
                { x: 186, y: 126, h: 48 },
                { x: 240, y: 112, h: 66 },
                { x: 294, y: 132, h: 38 },
              ].map((col, idx) => (
                <g key={col.x}>
                  {/* Top face */}
                  <polygon
                    points={`${col.x},${r1(col.y - col.h)} ${col.x + 28},${r1(col.y - col.h + 12)} ${col.x},${r1(col.y - col.h + 24)} ${col.x - 28},${r1(col.y - col.h + 12)}`}
                    fill="#F0FDF4"
                    stroke="#0B3B2E"
                    strokeWidth="1.3"
                  />
                  {/* Left face */}
                  <polygon
                    points={`${col.x - 28},${r1(col.y - col.h + 12)} ${col.x},${r1(col.y - col.h + 24)} ${col.x},${r1(col.y + 24)} ${col.x - 28},${r1(col.y + 12)}`}
                    fill={idx === 1 ? "#34D399" : "#6EE7B7"}
                    stroke="#0B3B2E"
                    strokeWidth="1.3"
                  />
                  {/* Right face */}
                  <polygon
                    points={`${col.x + 28},${r1(col.y - col.h + 12)} ${col.x},${r1(col.y - col.h + 24)} ${col.x},${r1(col.y + 24)} ${col.x + 28},${r1(col.y + 12)}`}
                    fill={idx === 1 ? "#047857" : "#0F766E"}
                    stroke="#0B3B2E"
                    strokeWidth="1.3"
                  />
                  {/* Rack status LEDs */}
                  <circle cx={col.x - 14} cy={r1(col.y - col.h + 26)} r="2.2" fill="#ECFDF5" />
                  <circle cx={col.x - 14} cy={r1(col.y - col.h + 36)} r="2.2" fill="#A7F3D0" />
                </g>
              ))}
            </g>
          </g>
        )}

        {category === "agents" && (
          <g>
            {/* Ultramarine Engineering Blueprint & Autonomous Swarm */}
            <defs>
              <linearGradient id={`${uid}-bg`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#07163B" />
                <stop offset="100%" stopColor="#0C2559" />
              </linearGradient>
              <pattern id={`${uid}-grid`} width="24" height="24" patternUnits="userSpaceOnUse">
                <path
                  d="M 24 0 L 0 0 0 24"
                  fill="none"
                  stroke="#93C5FD"
                  strokeOpacity="0.14"
                  strokeWidth="0.7"
                />
              </pattern>
            </defs>

            <rect width="480" height="220" fill={`url(#${uid}-bg)`} />
            <rect width="480" height="220" fill={`url(#${uid}-grid)`} />

            <g transform={`translate(${shiftX * 0.7}, ${shiftY * 0.5})`}>
              {/* Drafting Elliptical Orbitals */}
              <ellipse
                cx="240"
                cy="116"
                rx="148"
                ry="62"
                fill="none"
                stroke="#38BDF8"
                strokeOpacity="0.34"
                strokeDasharray="4 6"
              />
              <ellipse
                cx="240"
                cy="116"
                rx="90"
                ry="40"
                fill="none"
                stroke="#E0F2FE"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />

              {/* Autonomous Agent Nodes */}
              {[
                { x: 112, y: 126, accent: false },
                { x: 178, y: 66, accent: true },
                { x: 312, y: 74, accent: false },
                { x: 368, y: 130, accent: true },
                { x: 266, y: 172, accent: false },
              ].map((n, idx) => (
                <g key={idx}>
                  <path
                    d={`M 240 116 Q ${r1((240 + n.x) / 2)} ${r1((116 + n.y) / 2 - 20)} ${n.x} ${n.y}`}
                    fill="none"
                    stroke={n.accent ? "#FBBF24" : "#7DD3FC"}
                    strokeWidth="1.6"
                    strokeOpacity="0.85"
                  />
                  <rect
                    x={n.x - 10}
                    y={n.y - 10}
                    width="20"
                    height="20"
                    rx="5"
                    fill="#081A44"
                    stroke={n.accent ? "#FBBF24" : "#E0F2FE"}
                    strokeWidth="1.6"
                  />
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r="3.2"
                    fill={n.accent ? "#FBBF24" : "#38BDF8"}
                  />
                </g>
              ))}

              {/* Central Orchestrator Reticle */}
              <circle
                cx="240"
                cy="116"
                r="22"
                fill="#0EA5E9"
                fillOpacity="0.22"
                stroke="#E0F2FE"
                strokeWidth="1.8"
              />
              <circle cx="240" cy="116" r="7" fill="#FBBF24" />
            </g>
          </g>
        )}

        {category === "dev-tools" && (
          <g>
            {/* Studio Oblique Teal Spot (Crisp Silver-Mint Studio, White/Teal 3D Object, Hard Unblurred Shadow) */}
            <rect width="480" height="220" fill="#E6EEF0" />

            {/* Subtle background studio arc ticks */}
            <circle
              cx="240"
              cy="120"
              r="88"
              fill="none"
              stroke="#A8E5E0"
              strokeWidth="1.6"
              strokeDasharray="6 8"
            />

            <g transform={`translate(${shiftX * 0.6}, ${shiftY * 0.3})`}>
              {/* Hard Unblurred Deep-Teal Drop Shadow pushed down-right */}
              <rect
                x="166"
                y="74"
                width="162"
                height="104"
                rx="14"
                fill="#0E4A48"
              />

              {/* Right-facing Teal Side Extrusion */}
              <rect
                x="156"
                y="62"
                width="162"
                height="104"
                rx="14"
                fill="#2EC4B6"
                stroke="#0E3F3D"
                strokeWidth="2.2"
              />

              {/* Crisp Pure-White Front Face of Terminal/IDE Window */}
              <rect
                x="148"
                y="56"
                width="162"
                height="104"
                rx="14"
                fill="#FFFFFF"
                stroke="#0E3F3D"
                strokeWidth="2.2"
              />

              {/* Window Chrome Header */}
              <line x1="148" y1="80" x2="310" y2="80" stroke="#0E3F3D" strokeWidth="1.6" />
              <circle cx="164" cy="68" r="3.5" fill="#2EC4B6" />
              <circle cx="176" cy="68" r="3.5" fill="#7FD8CA" />
              <circle cx="188" cy="68" r="3.5" fill="#D5D8D8" />

              {/* Crisp Code Bars & Command Prompt */}
              <path
                d="M 166 98 L 176 105 L 166 112"
                fill="none"
                stroke="#0E3F3D"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect x="184" y="101" width="68" height="8" rx="4" fill="#2EC4B6" />
              <rect x="166" y="122" width="114" height="7" rx="3.5" fill="#D8F2ED" />
              <rect x="166" y="137" width="84" height="7" rx="3.5" fill="#7FD8CA" />

              {/* Floating Tilted UI Badge Extra with Hard Shadow */}
              <g transform="translate(334, 78) rotate(8)">
                <rect x="4" y="5" width="44" height="32" rx="7" fill="#0E4A48" />
                <rect x="0" y="0" width="44" height="32" rx="7" fill="#FFFFFF" stroke="#0E3F3D" strokeWidth="2" />
                <rect x="8" y="10" width="28" height="5" rx="2.5" fill="#2EC4B6" />
                <rect x="8" y="19" width="18" height="4" rx="2" fill="#B9C0C0" />
              </g>

              {/* Geometric optical registration target */}
              <circle cx="118" cy="96" r="8" fill="none" stroke="#0E4A48" strokeWidth="2" />
              <circle cx="118" cy="96" r="3" fill="#0E4A48" />
            </g>
          </g>
        )}

        {category === "product" && (
          <g>
            {/* Bold Pop Optical Graphic (Velvet Plum, Coral, Butter Yellow, Mint + Diagonal Hatch) */}
            <defs>
              <pattern id={`${uid}-hatch`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="8" stroke="#140721" strokeWidth="2.2" strokeOpacity="0.45" />
              </pattern>
            </defs>

            <rect width="480" height="220" fill="#230F33" />

            <g transform={`translate(${shiftX * 0.6}, ${shiftY * 0.4})`}>
              {/* Bold Navy/Plum Solid Extrusions */}
              <circle cx="206" cy="122" r="56" fill="#12061D" />
              <circle cx="286" cy="118" r="52" fill="#12061D" />

              {/* Saturated Coral Optical Disc */}
              <circle cx="198" cy="114" r="56" fill="#FF6B6B" stroke="#12061D" strokeWidth="3.2" />
              <circle cx="198" cy="114" r="56" fill={`url(#${uid}-hatch)`} />

              {/* Saturated Butter-Yellow Lens */}
              <circle cx="278" cy="110" r="52" fill="#FFD166" stroke="#12061D" strokeWidth="3.2" />

              {/* Overlapping Mint Refraction Core */}
              <rect
                x="212"
                y="74"
                width="58"
                height="76"
                rx="29"
                fill="#34D399"
                stroke="#12061D"
                strokeWidth="3.2"
              />
              <circle cx="241" cy="112" r="14" fill="#FFFFFF" stroke="#12061D" strokeWidth="2.8" />

              {/* Floating Pop Spark & Lightning Accent */}
              <polygon
                points="356,74 342,102 354,102 344,126 370,94 358,94"
                fill="#38BDF8"
                stroke="#12061D"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <circle cx="122" cy="88" r="10" fill="#FFD166" stroke="#12061D" strokeWidth="2.6" />
            </g>
          </g>
        )}

        {category === "industry" && (
          <g>
            {/* Swiss Kinetic Editorial Poster (Warm Ivory, Diagonal Obsidian, Editorial Vermilion) */}
            <defs>
              <pattern id={`${uid}-halftone`} width="9" height="9" patternUnits="userSpaceOnUse">
                <circle cx="4.5" cy="4.5" r="1.4" fill="#131823" fillOpacity="0.14" />
              </pattern>
            </defs>

            <rect width="480" height="220" fill="#F4EFE6" />
            <rect width="480" height="220" fill={`url(#${uid}-halftone)`} />

            {/* Bold Diagonal Obsidian Architectural Plane */}
            <polygon
              points={flip ? "0,220 265,220 420,0 0,0" : "215,220 480,220 480,0 340,0"}
              fill="#131823"
            />

            <g transform={`translate(${shiftX * 0.5}, 0)`}>
              {/* Editorial Signal Vermilion Shockwave Disc */}
              <circle cx="332" cy="96" r="52" fill="#E11D48" />
              <circle
                cx="332"
                cy="96"
                r="72"
                fill="none"
                stroke="#E11D48"
                strokeWidth="2.2"
                strokeDasharray="6 6"
              />

              {/* Sweeping Exponential Intelligence Trajectory */}
              <path
                d="M 48 188 C 148 184, 224 166, 332 96"
                fill="none"
                stroke={flip ? "#F4EFE6" : "#131823"}
                strokeWidth="5"
                strokeLinecap="round"
              />
              <circle cx="332" cy="96" r="11" fill="#F4EFE6" stroke="#131823" strokeWidth="3.5" />

              {/* Swiss Geometric Bar Accents */}
              <rect x="64" y="64" width="66" height="8" fill={flip ? "#F4EFE6" : "#131823"} />
              <rect x="64" y="80" width="42" height="8" fill="#E11D48" />
            </g>
          </g>
        )}

        {/* Cross-Channel Convergence Visual Signal (Subtle Corner Echo Arcs) */}
        {crossSourceCount >= 2 && (
          <g>
            {Array.from({ length: Math.min(3, crossSourceCount) }, (_, idx) => (
              <circle
                key={idx}
                cx="452"
                cy="196"
                r={r1(12 + idx * 10)}
                fill="none"
                stroke="#F59E0B"
                strokeOpacity={r1(0.65 - idx * 0.16)}
                strokeWidth="1.5"
              />
            ))}
          </g>
        )}
      </svg>
    </div>
  );
}
