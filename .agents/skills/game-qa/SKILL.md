---
name: game-qa
description: "Automated and visual QA verification workflow covering TypeScript strict checks, Vitest unit/AI/multiplayer tests, production builds, and live browser inspection."
---

# Game QA Skill — Cờ Tỷ Phú 3D

## Responsibilities
- Verify code quality, runtime stability, rule correctness, Bot AI fairness, multiplayer synchronization, and visual/UX polish before any task is marked complete.
- Maintain and expand automated tests under `src/engine/__tests__/` (rules, Bot AI, turn/state transitions, and multiplayer room sync when present).

## Activation Criteria
Activate this skill at the end of every feature, bug fix, refactor, or UI redesign, and whenever diagnosing regressions or runtime errors.

## Development Workflow
1. **Static Verification:** Run `npx.cmd tsc -p tsconfig.app.json --noEmit` (never rely on bare `tsc --noEmit` when project references are active).
2. **Automated Tests:** Run `npm.cmd test` (`vitest run`) covering rules, Bot AI, edge cases, and multiplayer sync.
3. **Production Build:** Run `npm.cmd run build` (`tsc -b && vite build`) and confirm zero errors.
4. **Live Runtime & Visual Check:** Inspect `http://localhost:5173/` in browser across Start Flow and In-Game 3D Board, confirming 0 JS console errors, 0 WebGL errors, clean HUD layout, and responsive behavior.

## Coding Standards
- Write focused, readable Vitest tests that assert exact economic invariants, boundary conditions (`passStartCount` 0 vs 1, exact cash = cost, unrecoverable debt), and state isolation (no unintended mutation).
- On Windows PowerShell where `.ps1` execution policy blocks `npm`/`npx`, invoke `npm.cmd` and `npx.cmd` reliably.

## Quality Requirements
- 100% passing Vitest test suite (`0` failed, `0` skipped tests).
- `0` TypeScript errors under strict mode.
- `0` runtime console or WebGL errors on `localhost`.

## Rules for Protecting Existing Functionality
- Never weaken or delete existing assertions in `rules.test.ts` to hide regressions — only update tests when a rule intentionally changes with user approval.
- Keep regression tests for all previously fixed bugs (e.g., `passStartCount` off-by-one, color group edge alignment, `sellProperty` 50% refund & World Cup cleanup).
