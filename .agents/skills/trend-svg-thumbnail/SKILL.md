---
name: trend-svg-thumbnail
description: >-
  Art-director skill for crafting visually diverse, publication-grade editorial SVG
  thumbnails and cover illustrations for Trend Radar AI & tech briefings. Use whenever
  creating, redesigning, or diversifying SVG card thumbnails, hero covers, or visual
  motifs so adjacent cards never look repetitive, routing across installed open-source
  SVG illustration and diagram skills.
---

# Trend Radar Editorial SVG Thumbnail Skill

Design distinctive, high-craft editorial SVG thumbnails (`480x220` wide cover or `480x360` spot card) that give every AI & tech trend card its own unmistakable visual mood while preserving publication-level cohesion.

## Core Anti-Monotony Rule

**Never put every card on the same dark navy wireframe background.**

A great tech publication (Stripe Press, Linear, Quanta, MIT Tech Review) creates rhythm by contrasting **light archival print covers**, **crisp architectural studio objects**, **saturated editorial pop compositions**, and **deep luminous technical diagrams** side by side.

## 1. Route by Story Archetype to Installed SVG Skills

Before drawing a custom SVG thumbnail, pick the best visual language from the globally installed SVG skills (`~/.agents/skills/`):

| Story Type / Category | Installed Skill to Activate | Visual World & Palette |
| --- | --- | --- |
| **Frontier Models & Benchmarks** (`ai-models`) | `illustration-isometric-v2` / `diagram-design` | **Obsidian Solar Prism**: volcanic obsidian (`#0D0817`), coral-gold facet glow (`#FB7185`, `#FBBF24`), halftone dot texture |
| **Open Source, Releases & Manifestos** (`open-source`) | `illustration-vintage-emblem` | **Archival Screen-Print**: warm cream paper (`#F5ECDD`), terracotta sun disc (`#D96B3F`), deep forest ink (`#192B25`), crisp keyline cutout |
| **Infrastructure, GPU, Cloud & Runtimes** (`infra`) | `illustration-isometric-mono` | **Emerald Isometric Lab**: deep forest slate (`#071A16`), true-isometric stacked slabs shaded across 4 emerald tones (`#ECFDF5` -> `#065F46`) |
| **Coding Agents & Multi-Agent Systems** (`agents`) | `diagram-design` / `illustration-isometric-v2` | **Ultramarine Blueprint**: cobalt drafting plane (`#081738`), chalk-white & sky-blue (`#38BDF8`, `#E0F2FE`) orbital swarm nodes + amber reticle |
| **Dev Tools, CLIs & Frameworks** (`dev-tools`) | `illustration-teal-spot` | **Studio Oblique 3D**: bright architectural silver-mint (`#E6EEF0`), crisp white oblique object, vibrant teal sides (`#14B8A6`), hard unblurred `#0F3D3E` drop shadow |
| **AI Products, UX & Launches** (`product`) | `illustration-bold-pop` | **Bold Pop Refraction**: rich plum-velvet (`#210E2E`), chunky overlapping optical shapes, coral (`#FF6B6B`), butter-yellow (`#FFD166`), diagonal hatching |
| **Industry, Policy, Security & Debates** (`industry`) | `illustration-one-line` | **Swiss Kinetic Poster**: warm ivory (`#F4EFE6`), bold diagonal obsidian slice (`#111827`), editorial vermilion (`#E11D48`), exponential curve |

## 2. Composition & Craft Rules

1. **One Unmistakable Hero Silhouette**: Every thumbnail needs 1 bold focal structure (covering 35–55% of canvas area) — never scatter thin 1px hairlines across an empty dark rectangle.
2. **Texture Variety**: Alternate surface craft across styles — halftone dot grids, 45° ink hatching, hard unblurred drop shadows, crisp screen-print keylines, isometric face shading, and soft optical glass.
3. **Top-Badge Contrast Guarantee**: Because Trend Radar floats score/category pills in the top-left and top-right corners (`bg-slate-950/75 text-white`), keep the top `40px` margin clean of busy focal elements so floating badges stay effortless to read on both light and dark covers.
4. **Deterministic Geometry**: When generating thumbnails procedurally in React (`src/components/signal-artwork.tsx`), seed every position/variation deterministically from `slug` and round coordinates to 1 decimal place to guarantee zero SSR hydration mismatches.
5. **Cross-Channel Encoding**: When `crossSourceCount >= 2`, encode convergence visually (e.g., orbiting gold arcs or concentric echo rings) without adding text clutter inside the SVG.

## 3. Security & Technical SVG Contract

Every custom SVG authored for Trend Radar MUST obey:

- Explicit `viewBox="0 0 480 220"` (or `0 0 480 360` for standalone spot cards).
- Unique `id` prefix on all `<defs>` gradients/patterns/filters (e.g., `art-<slugHash>-bg`) so multiple inline SVGs on the same page never collide.
- **Strictly Forbidden**: `<script>`, inline event handlers (`onload`, `onclick`, etc.), `<foreignObject>`, external `<image href="http...">`, and global `<style>` blocks that leak outside the SVG.
- Keep standalone SVG size under `28 KB`.

## 4. Validate Before Shipping

Run the bundled linter on any generated `.svg` file:

```bash
node .agents/skills/trend-svg-thumbnail/scripts/lint-svg.mjs path/to/thumbnail.svg
```
