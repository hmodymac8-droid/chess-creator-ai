# Changelog

## v1.2.1

### Changed
- Piece sounds are now real recorded wooden knocks instead of synthesized ones: a short "tok" for moves (three variations), a sharper clack for captures, a double knock for check, and a heavier thud at game end. Sounds come from Kenney's [Impact Sounds](https://kenney.nl/assets/impact-sounds) pack (CC0), trimmed and converted to WAV in `public/sounds`, and are preloaded when the board opens.

## v1.2.0

### Changed
- Real check and checkmate: kings can no longer be captured. Only legal moves are allowed (pinned pieces stay put, the king can't walk into check, and you must answer a check). The game ends by checkmate, and stalemate is a draw. This applies to games against the engine and online matches.
- The king's square glows red when it is in check, and the status line announces check, checkmate and stalemate (English and Arabic).
- New piece sounds: synthesized wooden clacks with separate move, capture, check and game-end sounds. They go through a compressor, so they no longer distort.
- The AI rule generator is told that checkmate (not king capture) wins.

### Added
- Engine tests for check, checkmate, stalemate, pins and legal engine moves.

## v1.1.2

### Fixed
- When the AI model is busy (503), rate-limited (429) or missing (404), generation automatically tries backup models (`AI_FALLBACK_MODELS`; Gemini defaults to `gemini-flash-lite-latest`, then `gemini-2.5-flash`).
- Error messages now follow the current language when you switch languages after an error.

## v1.1.1

### Fixed
- AI generation now falls back to a plain request when the provider rejects JSON mode or reasoning options with any 4xx error (Gemini answers 404), not only 400.
- The error detail now includes the HTTP status and the endpoint URL.

## v1.1.0

### Added
- Custom starting positions: a variant can add, remove or rearrange pieces (e.g. "only knights, bishops and pawns").
- Kingless variants: without a king in the setup, capturing every enemy piece wins.
- The variant panel shows the goal and lists only the pieces in play.
- Engine tests for setups, win conditions and promotion.

### Changed
- Pawns promote to the strongest piece in play instead of always a queen.
- AI generation asks for JSON mode, low reasoning effort and a larger token budget, and falls back to a plain request when the provider rejects those options. This makes it reliable with thinking models such as Gemini 2.5.
- Replies with code fences, comments or trailing commas are accepted, with one repair round when the reply is still invalid or truncated.
- A busy AI service is reported separately, and the underlying reason is shown under the error message.
- Documented the free Google Gemini setup.

## v1.0.0

First standalone release.

### Added
- English UI as the default language, with a full Arabic translation and a language toggle. RTL layout switches automatically, and the choice is saved per browser.
- About dialog showing the app version and a link to the source repository.
- AI-generated variant names, descriptions, and piece names follow the selected language.
- `.env.example` and full setup documentation.

### Changed
- AI variant generation now works with any OpenAI-compatible provider via `AI_API_KEY`, `AI_BASE_URL`, and `AI_MODEL`.
- Chess pieces are served locally from `public/pieces` (cburnett set) instead of an external asset host.
- Vite is configured directly (TanStack Start, React, Tailwind, Nitro) without a hosted-builder preset.
- The lockfile now resolves packages from the public npm registry.
- Move log, auth errors, and server errors are language-aware.

### Removed
- All Lovable-specific code, config, and assets: editor preview auth bridge, error telemetry hooks, AI gateway, project metadata, and the hosted piece assets.

### Fixed
- The routing test hung in jsdom because React 19 waits for stylesheets to load. The test setup now fires the `load` events.
