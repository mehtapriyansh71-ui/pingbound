# PINGBOUND — The Battle for Your Focus

A lively 2D/2.5D university campus action-adventure browser game built with **TypeScript, Vite, Phaser 3, React**, and optional server-side **Google Gemini** (`@google/genai`) integration.

## Features

- **Connected 2.5D Campus World** (`2400×1600`): University Library, Student Hostel, Classroom Block, CS & Project Lab, Campus Cafeteria, Main Quadrangle (with animated fountain & waving flags), and three navigable routes (**Main Avenue**, **Library Lane**, **Hostel Road**).
- **Two Equally Polished Articulated Protagonists**: Choose between **Aarav** and **Diya** — rendered through one shared Canvas2D articulated rig (`src/game/art/CharacterDraw.ts`) used identically in Character Select and live Phaser 3 gameplay with 8-direction movement and full state animations (idle, idle variation, walk, run, attack, special, dash, hit, knockback, shield, collect, victory, defeat, boss brace).
- **Independent Visual Settings**:
  - **UI Theme**: Light / Dark mode (persisted in `localStorage`)
  - **Campus Environment**: Day / Night / Auto (true twilight re-lighting with warm windows & golden streetlamp light pools — independent of UI theme)
- **Complete 5-Level Campaign**:
  1. **Library Rush** — Boss: *Ping Swarm Captain* (unlocks Focus Pulse)
  2. **Hostel Escape** — Signature Boss: **The Cancelled Trip** (Travel-Plan Overlord with all 5 telegraphed attacks: Last-Minute Change, Maybe! Maybe! clones, Booking Pending, Everyone Cancelled, Itinerary Chaos)
  3. **Classroom Crisis** — Boss: *Scroll Slime King* (unlocks Time Bubble)
  4. **Project Lab** — Boss: *Group Chat Hydra* (unlocks Flow State + 3-way milestone upgrade: Reflection Shield, Chain Pulse, Deep Focus)
  5. **Final Submission** — Final Boss: *The Notification Overlord* (multi-phase showdown)
- **Incoming-Only Group Chat & Exact Defeat Attribution**: Fictional distraction messages appear above enemies and in the compact notification feed (no player replies). On defeat, `CombatTracker` displays the **exact lethal enemy/hazard and its associated message**.
- **Procedural Web Audio Engine**: Original synthesized BGM moods (menu, explore, combat, boss, victory, defeat) and combat SFX with Master/Music/SFX/Mute controls.
- **Google Gemini Server-Side Integration (with Local Fallback)**: Uses `@google/genai` solely on the server via `/api/*` (`mission`, `group-chat`, `encounter`, `insights`) with strict schema validation, deterministic travel-plan escalation rules, timeouts, caching, rate limiting, and seamless local fallback.

## Controls

| Input | Action |
|---|---|
| `W A S D` / Arrow keys | Move (normalized 8-direction) |
| Left Click or `J` | Focus Bolt basic attack |
| `Shift` | Quick Dash |
| `Space` | Focus Pulse |
| `Q` | Equipped Special (Mute Shield / Time Bubble / Flow State) |
| `E` | Deliver / Interact |
| `Esc` | Pause / Resume |

## Setup & Commands

```bash
npm install
npm run dev       # Starts Vite dev server + /api/* Gemini middleware
npm run typecheck # Typechecks both client and server TypeScript
npm run build     # Builds client dist/ and server-dist/
npm test          # Runs validation, escalation, fallback, and security tests
npm start         # Runs production Node server serving dist/ + /api/*
```

## Google Gemini Configuration (Optional)

Copy `.env.example` to `.env` and supply your server-side key from Google AI Studio:

```env
GEMINI_API_KEY=your_google_ai_studio_api_key
GEMINI_MODEL=gemini-2.5-flash
PORT=4173
```

**Security guarantee:** `GEMINI_API_KEY` is read strictly on the Node server (`server/geminiService.ts`), never prefixed with `VITE_`, never bundled into browser JS, never logged, and never returned to clients. When no key is configured, the game runs cleanly on its deterministic local content system and clearly labels recaps as `Local Summary`.
