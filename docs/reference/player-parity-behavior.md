<div align="center">

# Player Parity & Interactive Controls Reference

**Zero-framework playback state, persisted preferences, skip segments, speed/ABR quality ceilings, next-episode countdowns, season episode drawer, theater mode & centralized shortcut registry.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)
[![Diataxis: Reference](https://img.shields.io/badge/Diataxis-Reference-6366f1.svg)](../README.md)

**Jump to:** &nbsp; [**← Docs Hub**](../README.md) &nbsp;·&nbsp; [**🏛️ Architecture →**](#architecture--controller-flow) &nbsp;·&nbsp; [**📋 Data Contracts →**](#explicit-data-contracts--defaults) &nbsp;·&nbsp; [**⌨️ Shortcuts →**](#theater-mode--centralized-shortcut-registry) &nbsp;·&nbsp; [**📦 `@openwebclient/ui-player` →**](../../packages/ui-player/README.md)

</div>

---

**Problem Solved:** Streaming apps often duplicate player preferences, skip timers, quality-ceiling logic, next-episode cards, episode pickers, and keyboard bindings inside each host app—causing drift between desktop browsers and 10-foot Smart TV remotes, leaked timers on unmount, and broken accessibility. `@openwebclient/ui-player` centralizes these primitives inside composable Web Components and pure TypeScript controllers with explicit contracts, zero framework lock-in, and deterministic teardown.

> **Plain-Language Key Terms:** **ABR Ceiling** = upper resolution cap passed to Shaka Player's Adaptive Bitrate selector without reloading the stream · **LRUD** = Left/Right/Up/Down 10-foot Smart TV D-pad focus navigation · **Live Region (`aria-live="polite"`)** = hidden status container announced cleanly by screen readers on playback changes.

---

## Architecture & Controller Flow

```mermaid
flowchart LR
  Host["Host App / Workbench"] -->|"playerState & nextEpisodeItem"| Player["SbcVideoPlayer (<sbc-video-player>)"]
  Host -->|"seasons & activeSeasonNumber"| Drawer["SbcEpisodeDrawer (<sbc-episode-drawer>)"]
  Player --> Parity["PlayerParityControllers"]
  Player --> Prefs["PlayerPreferencesStore (localStorage + fallback)"]
  Player --> Skip["SkipSegmentController"]
  Player --> Quality["PlaybackPreferencesController (Speed + ABR Ceiling)"]
  Parity --> NextEp["NextEpisodeController"]
  Parity --> Theater["TheaterController"]
  Parity --> Shortcuts["ShortcutRegistry + ShortcutOverlayController"]
  Drawer -->|"sbc-episode-select"| Host
  Player -->|"sbc-player-action & play-next"| Host
```

### Next-Episode Card Lifecycle

```mermaid
stateDiagram-v2
  [*] --> Hidden: "No next item / live / ad-break"
  Hidden --> Countdown: "remainingSec <= thresholdSec or ended (autoplayNext = true)"
  Hidden --> PromptOnly: "remainingSec <= thresholdSec or ended (autoplayNext = false)"
  Countdown --> Countdown: "1s tick"
  Countdown --> Emitted: "countdownSec == 0 or Play Next click (once)"
  PromptOnly --> Emitted: "Play Next click (once)"
  Countdown --> Cancelled: "Cancel click or Escape"
  PromptOnly --> Cancelled: "Cancel click or Escape"
  Countdown --> Hidden: "Replay click or rewind above threshold"
  Cancelled --> Hidden: "resetForItem(nextItem)"
  Emitted --> Hidden: "resetForItem(nextItem)"
```

---

## Explicit Data Contracts & Defaults

### 1. Persisted Player Preferences Store (`PlayerPreferences`)

- **Storage key:** `'sbc-player-preferences:v1'` (migrates legacy `'sbc-player-autoplay-next'` on first load).
- **Resilience:** Private/restricted WebViews that throw on `localStorage` access degrade seamlessly to an in-memory map without throwing.

| Field | Type | Default | Sanitization / Precedence |
| :--- | :--- | :--- | :--- |
| `version` | `1` | `1` | Envelope schema version; invalid envelopes reset to defaults. |
| `playbackSpeed` | `number` | `1` | Clamped/sanitized to `[0.25, 4]`; invalid or non-finite values reset to `1`. |
| `qualityCeiling` | `'auto' \| '1080p' \| '720p' \| '480p' \| '360p'` | `'auto'` | Unknown strings fall back to `'auto'`. |
| `autoplayNext` | `boolean` | `false` | Versioned envelope overrides legacy storage key. |
| `skipMode` | `'manual' \| 'auto'` | `'manual'` | Invalid values fall back to `'manual'`. |
| `preferredAudioTrack` / `subtitleLanguage` | `string` | `''` / `'off'` | Applied on stream load via `SbcVideoPlayer`. |

### 2. Skip Intro / Outro / Recap (`SkipSegmentController`)

- **Modes:** `manual` displays `#btn-skip` (`Skip <Segment>`); `auto` automatically seeks past Intro/Recap segments on entry and emits `sbc-auto-skip`.
- **Undo & Live Announcements:** Each skip records a `SkipUndoState` snapshot (`previousSec`, `previousStatus`, `trigger`) enabling `#btn-undo-skip` (`U`) and polite screen-reader updates inside `#skip-status`.
- **Outro Handoff:** Skipping an `outro` segment transitions cleanly to the up-next state without silently emitting `play-next`.

### 3. Persisted Speed & Adaptive Quality Ceiling (`#sel-rate`, `#sel-quality`)

- **Playback Speed (`0.25x–4x`):** Applied on mount and after stream load; sanitized to `[0.25, 4]` and emitted via `sbc-player-action` (`{ command: 'set-rate', rate }`).
- **Quality Ceiling (`Auto` + Shaka Heights):** Updates Shaka ABR `maxHeight` dynamically (`setQualityCeiling`) without reloading the stream. Native `<video>` or unsupported streams render `#sel-quality` as `disabled` / `aria-disabled="true"` with a plain-language reason rather than an inert control.
- **Live Feedback:** Updates write polite announcements into `#playback-status`.

### 4. Next-Episode Card (`NextEpisodeController` & `nextEpisodeView`)

| Option / Field | Type | Default | Semantics |
| :--- | :--- | :--- | :--- |
| `thresholdSec` | `number` | `15` | Countdown trigger threshold before stream end (`startAtRemainingSec` overrides per item). |
| `tickIntervalMs` | `number` | `1000` | Tick interval (`min 10ms`) when `autoplayNext` is `true`. |
| `NextEpisodeItem` | Object | `null` | `{ id?, title, seriesTitle?, seasonNumber?, episodeNumber?, episodeLabel?, thumbnailUrl?, durationSec?, startAtRemainingSec? }`. |
| Single-emission guard | `emittedPlayNext` | `false` | Guarantees `onPlayNext` and `'play-next'` fire at most once per item. |
| Suppression rules | Live / Ad / Cancelled | `false` | Card stays `hidden` when `item === null`, `isLive === true`, `inAdBreak === true`, or after `cancel()`. |

### 5. Shared Episode Drawer & Season Picker (`<sbc-episode-drawer>`)

App-agnostic drawer component accepting normalized season/episode data while keeping catalog fetching in the host app:

| Property / Event | Contract | Semantics |
| :--- | :--- | :--- |
| `seasons` | `ReadonlyArray<EpisodeDrawerSeason>` | `{ seasonNumber, label, episodes: EpisodeDrawerItem[] }`. |
| `activeSeasonNumber` | `number` | Currently displayed season tab / `<select>` option. |
| `currentEpisodeId` | `string \| null` | Marks active episode row with `aria-current="true"`. |
| `open` / `loading` / `errorMessage` | `boolean` / `boolean` / `string` | Controls modal dialog (`role="dialog"`, `aria-modal="true"`), loading placeholder, empty state (`No episodes available`), and `role="alert"` error banner. |
| `sbc-episode-select` | `{ episodeId, seasonNumber, episode }` | Dispatched when the user picks an episode. |
| `sbc-season-change` / `sbc-drawer-close` | `{ seasonNumber }` / `{ reason }` | Dispatched on season switch or `Escape` / backdrop / close button dismissal (restores previous focus). |

---

## Theater Mode & Centralized Shortcut Registry

- **Theater Mode (`TheaterController`):** Toggles `[data-theater="true"]` on `.stage` and `aria-pressed` on `#btn-theater` completely independent of native browser fullscreen (`document.fullscreenElement`). Entering theater mode while fullscreen invokes `onExitFullscreen` cleanly and emits `sbc-player-action` (`{ command: 'toggle-theater', theater }`).
- **Centralized Conflict-Checked Registry (`ShortcutRegistry`):** Enforces deterministic `'reject'` or `'replace'` conflict policies (`hasConflict()`, `getConflicts()`), suppresses shortcuts inside `<input>`, `<textarea>`, `<select>`, and `[contenteditable="true"]` (`isEditableEventTarget`), ignores `Ctrl`/`Meta`/`Alt` browser combos, and preserves arrow navigation on Smart TV LRUD (`lrudMode: true`) and native `<input type="range">` controls.
- **Accessible Shortcut Help Overlay (`ShortcutOverlayController`):** Opened via `?` or `#btn-shortcuts`; respects `prefers-reduced-motion: reduce` (`data-reduced-motion="true"`) and closes cleanly on `Escape` or Close button.

| Key(s) | Action | Group | Notes |
| :--- | :--- | :--- | :--- |
| `Space`, `K` | Play / Pause | Playback | Ignored inside editable controls. |
| `←` / `J`, `→` / `L` | Seek `-10s` / `+10s` | Playback | Arrow keys yield to LRUD row focus when `lrudMode` or control-row focus is active. |
| `,`, `.` | Frame step `-1f` / `+1f` | Playback | Pauses playback and steps by `1 / frameRate` seconds. |
| `<` / `[`, `>` / `]` | Speed `-0.25x` / `+0.25x` | Playback | Clamped to `0.25x–4x` and persisted. |
| `S`, `U` | Skip active segment / Undo skip | Playback | Active only when skip/undo control is visible. |
| `M`, `↑`, `↓` | Mute / Volume up / Volume down | Audio | Yields to `<select>` and LRUD navigation when active. |
| `C`, `T`, `P`, `F`, `I` | Captions / Theater / PiP / Fullscreen / Stats | Display | All toggle states emit `sbc-player-action` or update ARIA attributes. |
| `?` | Toggle Keyboard Shortcuts help dialog | Help | Dismisses with `Escape`. |

---

## Accessibility, LRUD & Teardown Invariants

- **ARIA Live Regions:** `#skip-status`, `#playback-status`, `#subtitle-status`, and `[data-next-episode-countdown]` use `role="status"` and `aria-live="polite"`; `#err-banner` and drawer errors use `role="alert"`.
- **Smart TV LRUD Control Row (`getPlayerControlRow`):** Includes `#btn-play`, seek buttons, frame pills, `#btn-jump-live`, `#btn-mute`, `#vol-slider`, `#btn-autoplay`, `#btn-skip-mode`, `#btn-skip`, `#btn-undo-skip`, `#sel-rate`, `#sel-quality`, `#sel-audio`, `#sel-sub`, download, `#btn-pip`, `#btn-theater`, `#btn-shortcuts`, and `#btn-fs`.
- **Zero-Leak Teardown:** `SbcVideoPlayer.disconnectedCallback()`, `NextEpisodeController.destroy()`, `ShortcutRegistry.destroy()`, `ShortcutOverlayController.destroy()`, `TheaterController.destroy()`, and `SbcEpisodeDrawer.disconnectedCallback()` detach all document/stage listeners, revoke BIF ObjectURLs, destroy WASM subtitle bridges, and clear interval/timeout handles.

---

## Where to Go Next

- **Package Reference:** [← `@openwebclient/ui-player` README](../../packages/ui-player/README.md) · [Docs Hub →](../README.md) · [Live Demo →](../../DEMO.md)
