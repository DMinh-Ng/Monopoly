# Design System — Cờ Tỷ Phú Miniature 3D (UI/UX Pro Max)

Generated from **UI/UX Pro Max** local intelligence (`products.csv #120 Casual Puzzle Game`, `styles.csv #9 Claymorphism + #6 Vibrant & Block-based`, `typography.csv #71 Claymorphism Mobile: Nunito + DM Sans`, `stacks/threejs.csv`, and `references/pro-rules.md`), tailored to **3D Cartoon Isometric Board Game — Miniature City World**.

---

## 1. Art Direction
- **Theme:** 3D Cartoon Isometric Board Game — Colorful Miniature Diorama World.
- **Strictly Excluded:** Dark Neon Cyberpunk, glowing cyan/magenta sci-fi rims, SaaS dark-glass dashboards, flat 2D boards, emojis used as structural UI icons.
- **Atmosphere:** Warm sunlit tabletop studio (`#EADBC8` vintage parchment world-map table, warm sunlight `#FFF5E4`, soft sky fill `#BAE6FD`, natural `PCFShadowMap` soft shadows + subtle `<ContactShadows>`).

## 2. Color Tokens (Semantic + Board Groups)
- **World & Table Surface:**
  - `--bg-table-parchment: #D8C5A8` (Procedural vintage illustrated world-map canvas texture)
  - `--board-frame-wood: #5C3D2E` (Warm mahogany / carved walnut outer frame)
  - `--board-trim-gold: #E8B84B` (Brushed warm brass/gold inner bevel)
  - `--court-ivory: #F6EFE2` (Warm cream ivory center court with embossed filigree)
  - `--tile-neutral: #FFFDF7` (Warm porcelain white for corners, Chance, Community, Tax)
- **Interactive Tactile Toy Surfaces (Claymorphism + Game Mobile):**
  - `--cta-roll-top: #FF6B5B` → `--cta-roll-bottom: #E11D48` (3D chunky glossy crimson-coral physical button with thick cream/gold bezel)
  - `--gold-accent: #F59E0B` / `#FDE047` (Reward gold, trophies, money, active turn glow)
  - `--hud-panel-bg: #261B16` (Warm espresso-wood nameplate with gold trim — high 4.5:1+ legibility over the parchment map!)
  - `--hud-cream: #FFF8EB` (Warm paper modal & card surface with thick `#E5D2B5` borders)
- **8 Vibrant Toy-Block Property Groups:**
  - Green `#22C55E`, Teal `#14B8A6`, Pink `#EC4899`, Sky `#0EA5E9`, Magenta `#D946EF`, Purple `#8B5CF6`, Orange `#F97316`, Red `#EF4444`.
  - Beaches: Warm Turquoise `#38BDF8` with sandy island top `#FDE68A`.

## 3. Typography (`Nunito` + `Be Vietnam Pro`)
- **Display / Headings / Buttons / HUD Numbers:** `Nunito` (`800` / `900`, rounded cartoon terminals, full Vietnamese diacritics).
- **Body / Modals / Rules:** `Be Vietnam Pro` (`500` / `600` / `700`, ultra-clean Vietnamese legibility).
- **3D Board Labels:** High-contrast bold uppercase with crisp dark outline for property blocks and deep mahogany `#2B1D16` for ivory tiles.

## 4. Three.js / R3F Rules (from `stacks/threejs.csv`)
- Single WebGL Canvas, `dpr={[1, 2]}` capped at 2 (`Pixel Ratio Cap at 2`).
- `THREE.ACESFilmicToneMapping` + `SRGBColorSpace` (`toneMappingExposure: 1.05`).
- Warm `HemisphereLight` + key `DirectionalLight` with `castShadow` (`2048×2048`, `shadow-radius={3}`) + warm bounce fill light (NO harsh neon cyan/magenta point lights!).
- No per-frame geometry allocation; procedural canvas textures memoized & disposed cleanly on unmount.
- Selective `castShadow` on hero structures/characters/dice; `receiveShadow` on board, tiles, and map tabletop.
- Respect `prefers-reduced-motion` for ambient animations.

## 5. UX & Game-Feel Checklist (`references/pro-rules.md`)
- Minimum touch target `>= 44×44px` on all HUD & modal controls.
- Vector SVG icons (`lucide-react` + custom SVG Chibi portraits) — NO raw emoji as structural UI icons.
- Tactile physical press states (`translate-y` / `border-b` squish within `100–150ms`) without layout jitter.
- Three-layer token hierarchy (`--p-*` → semantic → `.game-btn-*` / `.game-clay-card*` / `.game-hud-plate*`) with `.font-num` (`tabular-nums`) on all money, rent, and turn counters.
- Responsive Isometric Camera + non-overlapping mobile HUD tiers so the 32-tile diamond board is never cropped or obscured on phone (`390×844`), tablet (`768×1024`), or desktop (`1280×800`).
