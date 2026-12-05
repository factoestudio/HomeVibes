# HomeVibes Modern Web Design System (`DESIGN.md`)

**Standard:** Engineered with [`GoogleChrome/modern-web-guidance`](https://github.com/GoogleChrome/modern-web-guidance) (Chrome / Edge / Firefox / MDN Baseline).  
**Design Direction:** Unified HomeVibes Brand Spatial System — anchored in the official `logo-purple.png` (`#B05EF1` Amethyst / `#CAA6FB` Lavender) and `logo-white.png` assets, crisp `#F9F8FC` / `#0B0A12` surfaces, theme-matched CARTO Positron & Dark Matter maps, a single brand compatibility scale across maps/rings/heatmaps, native `light-dark()` theming, and zero legacy CSS workarounds.

## Platform Primitives Enforced

1. **Cascade Layers:** `@layer reset, tokens, base, layout, components, utilities;` — no global `*` margin/padding resets, no `!important` specificity wars.
2. **Native Color Schemes:** `color-scheme: light dark` with `light-dark()` semantic tokens, user Light/Dark toggle, and `@media (forced-colors: active)` system fallbacks.
3. **Standard Scrollbars:** `scrollbar-width: thin; scrollbar-color: ...` (`0` findings on `npx modern-web-guidance legacy-scan src/`).
4. **Fluid Typography & Reflow:** `rem`-based `clamp()` scaling (max `<= 2.5×` min for WCAG 1.4.4 200% zoom), `text-wrap: balance` on headings, `text-wrap: pretty` on prose, unitless `line-height`, and `min-block-size` instead of fixed heights on text containers.
5. **Container Queries & `:has()`:** Components adapt to their own inline size (`container-type: inline-size`) and style interactive cards with `:has(:focus-visible)` and `:not(:last-child)`.
6. **Color Interpolation:** `color-mix(in oklab, ...)` strictly in `oklab` for neutral/tint mixes.
