---
name: game-ai
description: "Fair, rule-compliant AI bot decision engine for Cờ Tỷ Phú 3D supporting Safe/Balanced/Aggressive personalities in both offline and online mixed Human + Bot matches."
---

# Game AI Skill — Cờ Tỷ Phú 3D

## Responsibilities
- Maintain and refine Bot decision logic in `src/engine/botAI.ts` across all game phases: Jail escape, initial purchase & house count, upgrades, `1.5×` buyouts + immediate Kỳ Quan locking, Triển Lãm & Đội Giá tile selection, Du Lịch flight targeting, Trade evaluation, and Debt liquidation (`botChoosePropertyToSell`).
- Ensure Bots obey the **exact same rules and constraints** as human players (cash checks, `passStartCount` lap lock, buyout locks, win conditions).

## Activation Criteria
Activate this skill whenever modifying `src/engine/botAI.ts`, bot turn scheduling in `src/App.tsx`, server-side bot runners in multiplayer rooms, or bot unit/simulation tests.

## Development Workflow
1. Inspect `src/engine/rules.ts` and `src/engine/botAI.ts` together so every Bot decision uses the canonical exported rule predicates (`canInitialPurchase`, `getUpgradeOptions`, `canBuyoutTile`, `liquidateToPayDebt`).
2. Differentiate the 3 personalities (`safe` / Dễ, `balanced` / Vừa, `aggressive` / Khó) through transparent strategic thresholds (cash reserves, buyout aggression, trade margin) — NEVER by cheating on dice or hidden cash bonuses.
3. Verify Bot turn timers respect `botSpeed` (`1x` / `2x`), cancel cleanly on game exit/reset (`sessionRef`), and never stall or double-fire.

## Coding Standards
- Keep every decision function in `src/engine/botAI.ts` pure, deterministic (given state), and free of React/DOM/WebSocket side effects so it runs identically in browser and Node.js server.
- Keep Bot speech bubbles short (2–5 Vietnamese words) and contextually accurate.

## Quality Requirements
- Bots must never enter infinite loops during liquidation, jail, travel, or trade evaluation.
- Bots must make smart strategic plays: prioritize completing 3-monopoly / full-edge / 4-beach special victories, block opponent monopolies, and lock tiles with Kỳ Quan after buyout in Lap 2+.
- Add unit tests verifying Bot compliance with lap limits, affordability, buyout locks, and debt liquidation.

## Rules for Protecting Existing Functionality
- Never bypass `rules.ts` checks for Bots.
- Preserve existing `BotPersonality` union (`'safe' | 'balanced' | 'aggressive'`) and exported function signatures used by `src/App.tsx`.
