# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed
- **Sports Tracker — The Odds API migration:** Replaced `TheSportsDbProvider` with `TheOddsApiProvider` as the single data source. `GET /v4/sports/` populates the sports/leagues metadata (cached 24 h); `GET /v4/sports/{key}/events` provides upcoming fixtures (cached 12 h via `IMemoryCache`). API key read from `SportsApis:TheOddsApiKey` user secret. `SportsAggregatorService` now expands `FavoriteSports` (groups) to sport titles, unions with `FavoriteLeagues` (titles), fetches events for the resulting sport keys, then filters strictly by `FavoriteTeams`. `services.AddMemoryCache()` registered in DI.

- **Library — remove energy field:** `requiredEnergyLevel` removed from Add Book form (AI will evaluate it in the future); service sends `0` as placeholder; details page no longer displays it.
- **Library — status select fix:** Replaced `[value]` on `<select>` with `[selected]` on each `<option>` so status changes from details are correctly reflected when returning to the library page; `updateStatus()` now does an optimistic signal update with rollback on error so the select never snaps back mid-flight.

### Added
- **Sports Tracker — metadata API:** `ISportsDataProvider` / `TheSportsDbProvider` gain `GetAllSportsAsync` (`all_sports.php`), `GetLeaguesBySportAsync` (`all_leagues.php` + in-memory sport filter), `GetTeamsByLeagueAsync` (`search_all_teams.php?l=`). Aggregator exposes all three. `GET /api/v1/sports/metadata/sports`, `leagues?sport=`, `teams?league=`. Filtering in `GetPersonalizedUpcomingEventsAsync` is now strict opt-in: returns nothing if user has favourite sports but no teams/leagues configured (returns all when no filter set at all).
- **Sports Tracker UI:** `SportsComponent` at `/sports` — preferences card with chip tags (add/remove for Sports, Teams, Leagues) wired to `PUT /api/v1/user/preferences`, save-success toast, events grid (`lg:grid-cols-3`) with loading skeletons, per-card Live/Upcoming/Finished status badge, formatted date pipe, placeholder "🗓️ Add to Calendar" button. `SportsService` with signals. ⚽ Sports sidebar nav item.
- **Sports Tracker module (backend data layer):** `User` model gains `FavoriteSports`, `FavoriteTeams`, `FavoriteLeagues` (defaults: Soccer/Futsal, Germany/Cape Verde, UEFA Futsal Euro/FIFA World Cup). `GET/PUT /api/v1/user/preferences`. `SportsEventDto`. `ISportsDataProvider` interface with `TheSportsDbProvider` (free-tier API key `3`, loops `eventsday.php` per day×sport) and `MockSportsProvider` (deterministic 7-day fixtures, dev fallback). `SportsAggregatorService` fans out over all registered providers in parallel, filters by team/league preferences, sorts Live→Upcoming→Finished. `GET /api/v1/sports/upcoming`.
- **AI Book Complexity Estimation:** `IGroqApiClient.EstimateBookComplexityAsync` calls Groq (integer-only system prompt, fallback 5 on parse failure). `BookService.CreateAsync` calls AI before saving — `RequiredEnergyLevel` is now set automatically; `CreateBookDto` no longer accepts the field from callers.
- **Smart Schedule Planner — Energy-Matching Prompt:** `PlanItem` model and DTOs now carry `RequiredEnergyLevel` (default 5). `GenerateDailyScheduleAsync` rewrites the Groq prompt with explicit energy-as-currency rules: tasks/books are excluded if their required energy exceeds current mental energy; exhaustion mode (mental < 4) locks the schedule to passive activities only; no mandatory slot types; AI commentary explains scheduling decisions.
- **Smart Schedule Planner — Full-Page Routed Feature:** Promoted from embedded widget to `/planner` route. Full-page layout: gradient generate button, loading skeleton, AI commentary banner, interactive timeline cards with per-slot checkbox (select/deselect), inline time+title edit mode (`<input type="time">`), select-all/deselect-all. Sync filters to checked slots only, refreshes CalendarService, then navigates to `/focus`. Sidebar nav item added. Old embedded widget removed from FocusComponent.
- **Smart Schedule Planner UI:** `SmartPlannerComponent` integrated at top of Focus page. Default state: gradient Generate button. Loading state: bouncing dots + skeleton slots + pulse text. Success state: AI commentary callout, vertical timeline with per-`SourceType` icons (📚▶️📝☕🎯) and colour-coded cards, Accept & Sync button (calls `POST /schedule/sync`, refreshes calendar, shows success toast), Discard button. `AssistantService` with `generateSchedule()` and `syncSchedule()`. `AiScheduleSlot` / `AiScheduleResponse` models.
- **Smart Schedule Planner (full-stack backend):** AI-powered daily schedule generator. `AiScheduleSlotDto` / `AiScheduleResponseDto` DTOs with `ScheduleSourceType` enum (Task, Video, Book, Rest, DeepWork). `IGroqApiClient.GenerateJsonAsync` enforces JSON-only Groq output via `response_format: json_object`. `AssistantService.GenerateDailyScheduleAsync` aggregates Google Calendar events, pending PlanItem todos, Reading books, and YouTube playlist backlog into a single Groq prompt and deserialises the response. `GoogleCalendarService.BatchCreateEventsAsync` batch-inserts approved slots. New endpoints: `POST /api/v1/assistant/schedule/generate` and `POST /api/v1/assistant/schedule/sync`.
- **Plans module (full-stack):** Google Keep-style notes and to-do lists. Backend: `PlanItem` MongoDB model, full CRUD via `GET/POST/PUT/DELETE /api/v1/plan-items`. Frontend: `PlansService` with signals, `PlansComponent` with `lg:grid-cols-3` masonry grid, inline checklist checkboxes, 9-colour card tints, create/edit modal with type toggle (Note / TodoList), checklist builder, colour swatch picker, pin support (pinned cards sort first). Lazy route `/plans` added; 📝 Plans nav item added to sidebar.
- **Library tabs:** Filter bar (All / Want to Read / Reading / Finished) with live counts; book titles are now `RouterLink` anchors navigating to details; Reading cards show current chapter inline.
- **iOS-Style Drum Picker:** Replaced `datetime-local` inputs in the Edit Event modal with scroll-snap drum columns (hours 00–23, minutes 00–59). Features gradient overlays, blue highlight on selected value, click-to-scroll, and 80 ms debounced scroll→form sync. 24 h format enforced throughout.
- **Multi-Tenant Auth (Phase 5):** Unified Google OAuth 2.0 → JWT login flow via `GET /api/v1/auth/login-url` and `GET /api/v1/auth/callback`. Scopes: `email profile youtube.readonly calendar`. Issues a signed HS256 JWT (7-day TTL) containing `userId` claim. User model stored in MongoDB.
- `User` model (`Id`, `Email`, `Name`, `CreatedAt`) with generic repository backing.
- `IAuthService` / `AuthService`: code exchange → Google profile fetch → find-or-create User → upsert `IntegrationTokens` with `UserId` → JWT generation.
- `JwtSettings` (`Jwt:Key`, `Jwt:Issuer`, `Jwt:Audience`) bound via `IOptions<JwtSettings>`.
- JWT Bearer authentication + Authorization middleware registered globally.
- **Google Calendar Integration (Phase 4):** Full CRUD for Google Calendar events via `GET/POST /api/v1/calendar/events` and `PUT/DELETE /api/v1/calendar/events/{id}`.
- `CalendarEventDto`, `CreateEventDto`, `UpdateEventDto` records.
- `IGoogleCalendarService` / `GoogleCalendarService` backed by `Google.Apis.Calendar.v3`.
- **YouTube Integration (Phase 3):** Google OAuth 2.0 flow with `GET /api/v1/youtube/auth-url`, `GET /api/v1/youtube/callback`, and `GET /api/v1/youtube/playlists` endpoints.
- `IntegrationTokens` MongoDB model for persisting OAuth access/refresh tokens per provider.
- `YouTubePlaylistDto` record for playlist response shape.

### Changed
- OAuth scopes now request both `youtube.readonly` and `calendar` in a single consent flow; `IntegrationTokens.Provider` renamed from `"YouTube"` to `"Google"`.

## [0.1.0-alpha] - 2026-03-12

### Added
- **AI Module:** Integration with Groq API (Llama 3) for daily cognitive insights using State Signature caching.
- **Library Module:** Book CRUD, status tracking, reading progress, and chapter-specific insights functionality.
- **Energy Module:** Tracking for both Mental and Physical energy levels (1–10 scale).
- **App Shell:** Angular Router implementation with Sidebar navigation.
- **Data Persistence:** MongoDB integration with C# driver and generic repository pattern.
- **Security:** .NET User Secrets configured for MongoDB and Groq API keys.
