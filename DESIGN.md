# TREND RADAR — Design System & Anti-AI-Slop Guardrails

This document codifies the visual craft, interaction physics, typography, and structural rules for **TREND RADAR** so every future feature preserves editorial authority and never regresses to generic "vibecoded / AI-generated SaaS" patterns.

---

## 1. Visual Identity & Luminous Material Palette

TREND RADAR is **not monochrome**. Its visual signature combines rich sapphire/cobalt/violet/crystal color, full Dark & Light mode craft, and **4 tactile glass/chrome studio textures** with a **per-card generative optical pattern engine** (`src/lib/card-news/visual-pattern.ts` + `CardPatternBackdrop`):

| Studio Texture | Mode | Role |
|---|---|---|
| `fluted-glass` | Dark (Default) | Deep sapphire fluted ribs & refractive aurora prism columns |
| `liquid-glass` | Light | Pearl silver optical refraction orbs & diagonal caustic sheen |
| `liquid-chrome` | Dark | Midnight velvet metallic liquid-mercury contour ribbons |
| `glass-block` | Light | Architectural crystal lens grid with asymmetric lit cells |

### Surface Elevation Tokens (`src/app/globals.css`)
- **Dark Mode (Default Studio)**:
  - Canvas `--bg-void`: `#060b18`
  - Subtle band `--bg-band`: `rgba(13, 23, 48, 0.44)`
  - Elevated sheet `--bg-elevated`: `rgba(13, 22, 46, 0.94)`
  - Whispered hairline `--border-hairline`: `rgba(191, 219, 254, 0.095)`
  - Specular top rim `--specular-rim`: `inset 0 1px 0 rgba(255, 255, 255, 0.08)`
- **Light Mode (Architectural Gallery — Cool Pearl White, Zero Beige)**:
  - Canvas `--bg-void`: `#f4f7fb`
  - Elevated sheet `--bg-elevated`: `rgba(255, 255, 255, 0.96)`
  - Primary ink `--ink-primary`: `#0b1221` (high contrast >= 14:1)
  - Whispered hairline `--border-hairline`: `rgba(15, 23, 42, 0.085)`
  - Accent `--accent-cyan`: `#1d4ed8`

### Layered Elevation Shadows
Never use a single muddy drop shadow. Use multi-layered shadows (`--shadow-stage`, `--shadow-card`, `--shadow-card-hover`, `--shadow-toast`) pairing a tight contact shadow with a broad atmospheric key shadow plus `--specular-rim` on elevated surfaces.

---

## 2. Absolute Anti-AI-Slop Bans

Never introduce any of the following patterns:

1. **Zero `Sparkles` icons**: Never import `Sparkles` from `lucide-react` or render `✨` anywhere in UI, badges, or copy.
2. **Zero Border-on-Border Nesting**: Never stack rounded bordered containers inside rounded bordered containers (e.g., bordered hero box -> bordered theme box -> bordered button group). Separate sections with generous whitespace, subtle background band shifts, and whispered 1px hairlines (`border-y` / `border-t`).
3. **Zero Side-Stripe Accent Bars**: Never use `border-l-2`, `border-l-4`, or thick vertical colored bars on cards, callouts, or blockquotes. Use editorial typographic indexing (`01`, `02`), horizontal hairline rules, or whitespace instead.
4. **Zero Gradient Text Fills**: Never apply `bg-clip-text text-transparent` to headings. Headlines must be crisp solid ink.
5. **Zero Pill-Badge Stacking**: Never stack 3–4 tiny colored bordered pills above a heading or on a card cover. Use refined typographic metadata lines separated by `·` with `tabular-nums` (e.g., `대표 브리핑 · AI 에이전트 · 중요도 91 · 6장`).
6. **Zero Generic `//` & English Dashboard Labels**: Never use `TREND RADAR // ...`, `BEFORE // ...`, `AFTER // ...`, `LOCK // ...`, `KEY METRIC`, or `6 SLIDES` where natural Korean editorial labels read sharper (`핵심 수치`, `6장`, `기존 인식`, `실제 검증`, `시그널 지표`).
7. **Zero Stamped Widget Chrome on Cover Art**: Never stamp identical `[카드 보기] 전문 →` button bars across resting grid covers. Covers are clean clickable magazine art with a subtle bottom-edge hover/focus reveal (`6장 보기 →` + secondary link icon).
8. **Zero Mechanical "Card Soup" Grids**: Break identical 12-box repetition with curated asymmetric editorial rhythm (e.g., 2-column horizontal Feature Spread + flanking 4:5 cover on Row 1, rhythmic 3-column 4:5 grid below, full-width horizontal breaks on clean row boundaries, and 0px horizontal overflow on 390px mobile).
9. **Zero Bouncy/Elastic Easing or `scale(0)` Modals**: Never use spring overshoot or `scale(0)` entrances for functional UI.

---

## 3. Typography Craft & Hierarchy

Font stack configured in `src/app/layout.tsx` and `src/app/globals.css`:
- **Body (`--font-sans`)**: `IBM Plex Sans KR` + bundled `Pretendard` + `Noto Sans KR` — use **weight `400`** (`font-normal`) for readable body copy (avoid muddy `500` paragraph walls).
- **Display (`--font-display`)**: `Space Grotesk` + `Noto Sans KR` (`800`/`900`) — tight negative tracking (`-0.03em` to `-0.035em`) and tight leading (`1.08`–`1.18`) with `break-keep` on Korean headlines.
- **Editorial Accent (`--font-editorial`)**: `Noto Serif KR` (`600`/`700`) — used deliberately for editorial kickers, numbered digest indices (`01`, `02`, `03`), and prose blockquotes to convey print authority without hurting small-screen legibility.
- **Mono (`--font-mono`)**: `JetBrains Mono` — always pair with `tabular-nums` on scores, dates, timestamps, counts, and slide indices.

### Minimum Readable Typography Floors (Zero Squinty Micro-Text)
Never shrink main UI labels back down to `10px`–`11px` (`text-[10px]`, `text-[11px]`). Maintain these readability floors across Dark & Light modes and desktop/mobile viewports:
- **Navigation, Primary/Secondary Buttons, Search Inputs & Filters**: `14px`–`15px` (minimum `13.5px` on compact mobile bars) with generous tap height (`h-9`–`h-12`).
- **Metadata, Kickers, Badges, Slide Tabs & Filter Counts**: minimum `12.5px`–`13.5px` (`text-[12.5px]`–`text-sm`). Never use `10px`–`11px` on readable UI text.
- **Hero Headline & Section Headings**: Hero `h1` at `30px`–`40px` (`text-3xl sm:text-4xl lg:text-[40px]`, `leading-[1.18]`, `break-keep`); major section headings `24px`–`32px`.
- **Summaries, Subscribe Copy & Digest Takeaways**: `15.5px`–`17px` (`leading-[1.7]`) using elevated secondary/muted ink contrast (`--ink-secondary: #dbe5f2` / `#1e293b`, `--ink-muted: #a6b7ce` / `#475569`).
- **Card News Covers (`CardNewsCoverCard`)**: Punchy `28px`–`48px` display hooks (`feature-spread` up to `48px`, 4:5 covers `28px`–`35px`, `stat-spotlight` numbers `48px`–`56px`) paired with `13.5px`–`16.5px` subtitles (`line-clamp-2`) and `12.5px`–`13.5px` top/bottom metadata.
- **Interactive 6-Slide Deck (`CardNewsSlide` & `CardNewsDeckViewer`)**: Desktop deck widened up to `480px` (`max-w-[480px]`); inner slide body text `13px`–`17px`, slide titles `22px`–`46px`, slide tab labels `12.5px`–`13.5px`.
- **Long-Form Editorial Prose (`.editorial-prose`, `/trends/[slug]`, `/briefings/[slug]`)**: `17px`–`18px` (`1.0625rem` mobile, `1.125rem` desktop) with `leading-[1.84]`, generous paragraph spacing (`1.2rem`), `24px`–`26px` `h2` headings, and `15px`–`16px` comparison tables & FAQ answers.

### Mirror-Test Korean Copywriting
All UI headings and prompts must read like a human Korean tech editor wrote them: direct, concrete, and free of AI filler (`살펴보겠습니다`, `지금 바로`, `혁신적인`, `강력한`).

---

## 4. Motion, Tactile Feedback & Keyboard Affordances

- **Primary Curve**: Expo-out `cubic-bezier(0.16, 1, 0.3, 1)` (`--ease-expo-out`).
- **Durations**: `150ms`–`220ms` for interactive controls, hover reveals, modals, and toasts.
- **Tactile Press**: `active:scale-[0.97]` on buttons/chips (`active:scale-[0.985]` on large cards).
- **Modal Entry**: Enter from `opacity: 0; transform: translateY(10px) scale(0.96)` (`.modal-enter`).
- **Floating Toast Feedback** (`src/components/ui/toast-provider.tsx`): Every 1-click utility action (Instagram/X/Reels copy, PNG export, link share, newsletter subscribe) fires a crisp, non-blocking floating toast instead of silent label swaps.
- **Reduced Motion**: Always honor `@media (prefers-reduced-motion: reduce)` by disabling entrance/ticker animations and hover transitions.
- **Keyboard Support**: Visible `focus-visible:ring-2` rings everywhere, `/` focuses feed search (with subtle `<kbd>/</kbd>` hint), `←`/`→` navigates deck slides, `Esc` closes the quick-viewer modal.

---

## 5. Pre-Ship Visual Audit Checklist

Before merging any UI change, verify against live data in headless Chrome at desktop (`1440px`) and mobile (`390px`):
- [ ] Zero `Sparkles` icons, zero `border-l-2`/`border-l-4` side-stripes, zero `bg-clip-text` gradient text, zero `//` dashboard labels.
- [ ] Hero is open and unboxed: floating 4:5 studio deck on left, clean hairline-separated editorial controls on right.
- [ ] Grid Row 1 displays the asymmetric 2-column horizontal Feature Spread alongside a 4:5 cover; resting covers have zero stamped widget bars.
- [ ] Both Dark Mode (default) and Light Mode toggle pass contrast and surface clarity checks (zero beige muddiness).
- [ ] 390px mobile viewport has `0px` horizontal overflow (`scrollWidth <= innerWidth`).
- [ ] Quick-viewer modal opens smoothly from `scale(0.96)` and 1-click copy fires the floating Toast visibly.
- [ ] `npm run typecheck`, `npm run lint` (0 warnings), `npm run build`, all `node --test` suites, and `npm run monetize:content:daily -- --dry-run --force` pass.
