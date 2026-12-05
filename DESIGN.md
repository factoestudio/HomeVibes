# HomeVibes Design System (`DESIGN.md`)

**One-Line Design Read:** An architectural, map-first editorial real estate atlas for discerning urban movers—combining the warmth of Monocle/Kinfolk print journalism with the spatial precision of a 500m cartographic instrument.

## Core Tokens

- **Warm Paper Canvas (`--canvas`):** `#F6F3EC`
- **Elevated Sheet (`--surface`):** `#FFFFFF`
- **Recessed Paper (`--surface-subtle`):** `#EFECE4`
- **Charcoal Ink (`--ink-primary`):** `#161B22`
- **Muted Architectural Ink (`--ink-secondary`):** `#4E5660`
- **Hairline Grid Border (`--border-hairline`):** `#DDD7CA`
- **Primary Accent — Toronto Victorian Brick (`--accent-brick`):** `#B84A39` (hover `#993A2B`)
- **Secondary Accent — Ravine Forest (`--accent-forest`):** `#264D3E`
- **Tertiary Accent — Lake Ontario Slate (`--accent-slate`):** `#2F4F66`
- **Map Instrument Frame (`--map-frame`):** `#11161D` *(reserved strictly for Leaflet & 500m HTML5 Canvas maps)*

## Typography

- **Display / Editorial Headlines (`--font-display`):** `'Fraunces', Georgia, serif`
- **UI & Body Copy (`--font-body`):** `'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif`
- **Coordinates, Prices, Cell IDs & Match Scores (`--font-mono`):** `'IBM Plex Mono', monospace` with `font-variant-numeric: tabular-nums`

## Anti-AI-Slop Guardrails (Enforced by `scripts/slop-check.js`)

1. **Zero neon purple/violet gradients** (`#B05EF1`, `#D08DF6`, `#7928CA`, `#FF0080`).
2. **Zero floating background orbs** (`.orb-1`, `.orb-2`) or ambient radial blobs on `body`.
3. **Zero synthetic animations** (`pulse-glow`, `float-animation`, `platinum-text-glow`).
4. **Zero decorative glassmorphism** (`backdrop-filter: blur(...)`) on content cards, legal pages, or footers.
5. **Zero raw emojis as UI icons** — use crisp `1.5px` stroke SVGs from `src/components/SvgIcons.js`.
6. **Real data only** — display verified figures (`29,574` 500m squares, `63,440` OSM POIs, `12` lifestyle vibes, `5` GTA regions, `55` urban reports).
