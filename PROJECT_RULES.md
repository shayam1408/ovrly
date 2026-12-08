# ovrly — Project Architecture & Engineering Rules

## 1. Visual Direction ("Obsidian Studio")
- **Base Canvas**: `#050507` (pitch obsidian) with subtle radial dot-matrix grid (`.bg-obsidian-grid` / `.bg-dot-matrix`).
- **Surfaces / Cards**: `#0C0C10` (`.obsidian-card`) with `1px solid rgba(255, 255, 255, 0.08)` borders and `.obsidian-glass` (`rgba(5, 5, 7, 0.94)` + `backdrop-filter: blur(20px)`).
- **Typography**:
  - `Space Grotesk` (`font-display`) — headings & lowercase `ovrly` brand wordmark
  - `Inter` (`font-sans`) — UI & body copy
  - `JetBrains Mono` (`font-mono`) — URLs, INR amounts, bitrates, timers, hotkeys, status badges
- **Color Accents**:
  - Primary Accent: Electric Lime `#CCFF00`
  - Live / Panic / Alert Accent: Crimson `#FF3B30`
  - Pro / AI / Expansion Accent: Violet `#8B5CF6`
  - Text: `#F4F4F5` (primary ink), `#8E8E98` (muted secondary)
- **Toast Cap & Surface**: Global `ToastViewport` stack is strictly capped at **2 visible toasts max** using solid `#0C0C10` cards with `backdrop-blur-md` and crisp borders.

## 2. Routing Structure (`src/App.tsx`)
- `/` — Landing Page (`LandingPage`)
- `/studio` — Studio Dashboard Shell (`StudioLayout` + `StudioOverviewPage`)
- `/studio/overlays` — Step 2: OBS Overlay Studio (`OverlayStudioPage`)
- `/studio/alerts` — Step 2: UPI Tip, TTS & Screen Chaos Engine (`TipAlertsPage`)
- `/studio/soundbox` — Step 3: Meme & Soundbox Deck + Clip Log (`SoundboxPage`)
- `/studio/chat` — Step 4: Unified Multi-Chat & Pin to Screen (`MultiChatPage`)
- `/studio/multistream` — Step 4: Multistream & Go-Live Community Blast Hub (`MultistreamPage`)
- `/studio/tools` — Step 4: Creator Utilities & Tools (`ToolsPage`)
- `/overlay` — 1920×1080 Transparent OBS Browser Source Canvas (`OverlayCanvasPage`)

## 3. State & Storage Boundaries
- **Persisted in `localStorage` (Step 1 Shell Only)**:
  - `ovrly:studio:isLive`, `ovrly:studio:liveStartedAt`, `ovrly:studio:isPanicMode`, `ovrly:studio:sidebarCollapsed`, `ovrly:studio:readinessChecklist`, `ovrly:ecosystem:waitlist`.
- **Strictly In-Memory (Steps 2–4 Modules)**:
  - Do **NOT** persist widget configs, scenes, themes, alert queues, pending moderation items, custom Soundbox uploads/pads, Clip That! logs, Multi-Chat feeds/pins, Multistream configs/keys, Counter/Trivia states, Schedule maker items, or Roadmap upvotes to `localStorage`.
  - Keep all Step 2–4 live state in `StudioProvider` React state and sync across tabs via `BroadcastChannel('ovrly-studio-bus')` (plus optional URL query params for shareable `/overlay` links).

## 4. `BroadcastChannel('ovrly-studio-bus')` Event Schema
```ts
type StudioBroadcastEvent =
  | { type: 'SYNC_STATE'; timestamp: number; payload: { isLive?: boolean; liveStartedAt?: number | null; isPanicMode?: boolean } }
  | { type: 'SYNC_OVERLAY_STATE'; timestamp: number; payload: { overlayConfig: OverlayConfig; alertConfig?: AlertConfig } }
  | { type: 'TRIGGER_TIP_ALERT'; timestamp: number; payload: { alert: TipAlertItem; overlayConfig: OverlayConfig } }
  | { type: 'TRIGGER_SOUNDBOX_PAD'; timestamp: number; payload: { soundboxEvent: ActiveSoundboxEvent } }
  | { type: 'STOP_SOUNDBOX'; timestamp: number }
  | { type: 'PIN_CHAT_MESSAGE'; timestamp: number; payload: { message: ChatMessageItem } }
  | { type: 'UNPIN_CHAT_MESSAGE'; timestamp: number }
  | { type: 'SYNC_CHAT_STATE'; timestamp: number; payload: { obsChatBoxEnabled: boolean; chatMessages: ChatMessageItem[]; pinnedChatMessage: ChatMessageItem | null } }
  | { type: 'SYNC_COUNTER_STATE'; timestamp: number; payload: { counterState: CounterWidgetState } }
  | { type: 'SYNC_TRIVIA_STATE'; timestamp: number; payload: { triviaState: ActiveTriviaState | null } }
  | { type: 'REQUEST_FULL_SYNC'; timestamp: number }
  | { type: 'PING_OVERLAY'; timestamp: number; payload?: { isLive?: boolean; liveStartedAt?: number | null; isPanicMode?: boolean } }
```
- **Sync Handshake**: When `/overlay` mounts, it posts `REQUEST_FULL_SYNC`; mounted `/studio/*` tabs reply immediately with `SYNC_STATE`, `SYNC_OVERLAY_STATE`, `SYNC_CHAT_STATE`, `SYNC_COUNTER_STATE`, and `SYNC_TRIVIA_STATE`.
- **Panic Override**: When `isPanicMode === true`, `/overlay` masks all widgets, tip alerts, soundbox popups, pinned/floating chat, counters, and trivia behind the Privacy Shield and stops active audio playback.

## 5. Code Quality & Lint Guardrails
- `oxlint` (`react/only-export-components`, `react/rules-of-hooks`, `react/purity`, `react/set-state-in-effect`) and `tsc -b` must pass with **0 warnings and 0 errors**.
- Keep React hooks (`useStudio`) and context objects (`StudioContext`) in separate files from component exports (`StudioProvider`).
- Maintain full responsiveness from desktop (`1280px+`) down to `360px` mobile with zero horizontal overflow.
