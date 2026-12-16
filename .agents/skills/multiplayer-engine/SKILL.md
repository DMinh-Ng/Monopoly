---
name: multiplayer-engine
description: "Online multiplayer room architecture, authoritative server validation, real-time turn synchronization, mixed Human + Bot matches, and reconnection handling for Cờ Tỷ Phú 3D."
---

# Multiplayer Engine Skill — Cờ Tỷ Phú 3D

## Responsibilities
- Design and maintain online room lifecycle (Lobby, Create/Join Room with room code, Waiting Room with seat assignment & Bot fill, Match Start, Rematch).
- Enforce **server-authoritative** validation of every player action (`roll_dice`, `buy_property`, `upgrade_property`, `buyout`, `sell_property`, `select_worldcup`, `select_boost`, `select_travel`, `submit_trade`, `end_turn`, `declare_bankrupt`).
- Maintain deterministic turn synchronization, action sequencing, heartbeat/disconnect detection, and seamless player reconnection with full state snapshot hydration.

## Activation Criteria
Activate this skill whenever implementing or debugging online rooms, WebSocket/HTTP transport, Lobby & Waiting Room UI, server-side game state validation, reconnection flows, or mixed Human + Bot multiplayer matches.

## Development Workflow
1. Inspect existing shared types (`src/types/game.ts`) and pure engine rules (`src/engine/rules.ts`) first — reuse the exact same pure rule engine on both client and server to prevent rule drift.
2. Define a strict typed protocol (`ClientIntent` → `ServerEvent` / `StateSnapshot` with monotonic `version` / `seq` numbers).
3. Validate sender identity (`playerId === activeTurnPlayerId`), phase legality (`turnPhase`), and affordability on the server before mutating room state.
4. Support reconnection via persistent `sessionToken` + `roomCode`, restoring the player's exact seat and latest state snapshot without interrupting other players.
5. Support filling empty room seats with AI Bots driven by the server using `src/engine/botAI.ts`.

## Coding Standards
- Separate transport layer (WebSocket client/server) from pure game reducer/rules (`src/engine/`).
- Every incoming network payload must be runtime-validated before execution.
- Use explicit reconnection backoff, connection-status HUD indicators, and clean socket cleanup on unmount.

## Quality Requirements
- Out-of-turn or duplicate client actions are rejected cleanly with typed error codes (never crash the room or desync state).
- Reconnecting mid-turn restores exact dice, positions, properties, timers, and pending modals.
- Mixed Human + Bot matches follow identical turn pacing and rule checks.

## Rules for Protecting Existing Functionality
- Keep offline **Chơi với Bot** mode 100% functional without requiring any backend server to be running.
- Never replace a working backend or break existing single-player `App.tsx` flow when adding online room support.
