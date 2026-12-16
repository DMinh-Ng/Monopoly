---
name: game-ui-ux
description: "Incremental UI/UX upgrades for the 3D Cartoon Isometric Miniature Board Game interface, coordinated with ui-ux-pro-max and design-system/co-ty-phu-miniature-3d/MASTER.md."
---

# Game UI/UX Skill — Cờ Tỷ Phú Miniature 3D

## Responsibilities
- Evolve and polish the 3D board scene (`src/components/board3d/`), 4-corner commercial HUD (`GameBoardView.tsx`), Title Deed & Action Modals (`TitleDeedCard.tsx`, `ActionModals.tsx`), Start Flow (`LandingView`, `MapSelectView`, `SetupView`), and responsive desktop/tablet/mobile layouts.
- Enforce consistency with `design-system/co-ty-phu-miniature-3d/MASTER.md` and the installed `ui-ux-pro-max` skill.

## Activation Criteria
Activate this skill alongside `ui-ux-pro-max` whenever modifying visual styling, layout, HUD placement, modals, 3D board/character/building visuals, animations, or responsive breakpoints.

## Development Workflow
1. Read `design-system/co-ty-phu-miniature-3d/MASTER.md` and relevant rules in `.agents/skills/ui-ux-pro-max/`.
2. Audit existing components and screenshots before editing — improve incrementally rather than rewriting working pages from scratch.
3. Verify readability across desktop (`1280×800`), compact (`970×770`), tablet, and mobile viewports (no clipped corners, no overlapping HUD/buttons, no horizontal scroll).
4. Verify visually on `http://localhost:5173/` with 0 console and 0 WebGL errors.

## Coding Standards
- Maintain **3D Cartoon Isometric Miniature World** art direction: warm sunlit lighting, carved wood & gold framing, ivory parchment surfaces, vibrant toy-block colors, and vector SVG icons (`lucide-react` + `ChibiAvatarSVG`).
- NEVER introduce Dark Neon Cyberpunk styling, glowing cyan/magenta sci-fi rims, raw emojis as structural UI icons, or SaaS-dashboard tables.
- Keep touch targets `>= 44×44px` where practical, preserve accessible `aria-label` attributes, and respect `prefers-reduced-motion`.
- In Three.js/R3F: cap `dpr={[1, 2]}`, dispose procedural textures/geometries on unmount, avoid per-frame geometry allocation.

## Quality Requirements
- Vietnamese copy must be natural, properly diacritized, concise (Visual-First: 1–3 word labels and crisp numbers).
- Text contrast `>= 4.5:1` on all HUD plates, buttons, and cream-ivory modals.
- Smooth tactile press feedback and spring pop-in animations (`modalPopIn`, dice bounce, token hop).

## Rules for Protecting Existing Functionality
- NEVER delete, overwrite, or strip working event handlers, props, or modals (`Buy`, `Upgrade`, `Buyout`, `Card`, `PropertyManager`, `Trade`, `QuickRules`, `GameOver`).
- Preserve all 4 existing screens (`LandingView`, `MapSelectView`, `SetupView`, `GameBoardView`) and their working interactions.
