---
name: game-design
description: "Monopoly game rules, economy balance, turn-loop auditing, and edge-case bug fixing for the existing Cờ Tỷ Phú 3D project without breaking established rules."
---

# Game Design Skill — Cờ Tỷ Phú 3D

## Responsibilities
- Audit and maintain core gameplay rules in `src/engine/rules.ts`, board/card data in `src/data/maps.ts`, and turn state transitions in `src/App.tsx`.
- Verify mathematical invariants across dice rolls, movement, GO passing (`passStartCount`, `+2M`), rent multipliers, lap-gated building, buyouts (`1.5×`), direct property selling (`50%` refund), jail escapes, debt liquidation, trading, and victory conditions.
- Identify and fix actual gameplay edge cases or state-machine deadlocks without silently altering established game rules.

## Activation Criteria
Activate this skill whenever inspecting or changing:
- `src/engine/rules.ts`, `src/data/maps.ts`, `src/types/game.ts`, or turn/phase logic in `src/App.tsx`.
- Economy curves, card effects, rent stacking, buyouts, selling, bankruptcy, or win conditions.

## Development Workflow
1. Read `src/types/game.ts`, `src/engine/rules.ts`, and `src/data/maps.ts` before changing any formula.
2. Express every new or updated rule as a pure, deterministic function in `src/engine/rules.ts` (never bury core math inline inside JSX).
3. Verify both Vietnam (`vn`) and World (`world`) 32-tile maps remain structurally identical in tile count, group indices, and edge boundaries.
4. Add or update unit tests in `src/engine/__tests__/rules.test.ts` for every rule change or bug fix.

## Coding Standards
- Keep all rule calculations pure and side-effect free (`rules.ts` must never import React or DOM APIs).
- Store all monetary amounts in integer `K` units (`1000 = 1M`) and format strictly through `formatMoney()`.
- Enforce TypeScript strictness (`strict: true`, no `any`, exhaustive `TurnPhase` and `CardEffect` handling).

## Quality Requirements
- Zero unreachable or stuck `TurnPhase` states (every modal/action resolves cleanly to `turn_end`, `await_roll`, `debt_resolution`, or `game_over`).
- All 4 victory conditions (`triple_monopoly`, `full_line`, `all_beaches`, `bankruptcy`) evaluated after every ownership change or liquidation.
- `npm run test` and `tsc -p tsconfig.app.json --noEmit` must pass with 0 errors.

## Rules for Protecting Existing Functionality
- NEVER silently swap the established **360mobi 32-tile 10M** ruleset (lap-gated building at `passStartCount >= 1`, 3 houses + Kỳ Quan, `1.5×` buyout + same-turn upgrade, direct `sellProperty` 50% refund, no mortgage) unless the user explicitly approves a rule change.
- Preserve existing `localStorage` schema validation so stale saves never corrupt active games.
