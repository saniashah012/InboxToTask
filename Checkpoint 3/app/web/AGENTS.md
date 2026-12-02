# React frontend guidance

This is a local React + TypeScript + Vite application imported from Figma. It does not require Figma Make to run. Check running processes/ports before starting a server; do not assume one exists or that `$PORT` is configured.

See [current implementation state](../../CURRENT_STATE.md) before interpreting dated UI reports.

## Entry points and integration boundaries

- [src/main.tsx](src/main.tsx) mounts React and chooses the route. `/` presents Google sign-in only; there is no fictional preview or demo mode. Signed-in users with no saved scan settings (revision 0), or whose settings were cleared with "Clear settings and run setup again" (`setup_pending`), see the designed onboarding, which saves through `scan_settings_save`; everyone else gets the designed dashboard ([src/RealDashboard.tsx](src/RealDashboard.tsx), mapping in [src/dashboardModel.ts](src/dashboardModel.ts)) on saved records, whose Settings opens the designed settings screen on the same saved settings. Accounts with previous phrase rules see a review form first. The older `ManualWorkspace` is reachable only in development builds, from the account menu ([src/scanSetup.ts](src/scanSetup.ts), [src/useSavedScanSettings.ts](src/useSavedScanSettings.ts)). `/storage` and its Auth callback require a local-host Vite development server plus `VITE_STORAGE_ENABLED=true`. Production builds omit the development StorageDashboard and show Page not found for `/storage` paths, regardless of flags. Product sign-in preserves the root-origin return; the backend Google return destination must match it (local template: the root path).
- [src/App.tsx](src/App.tsx) owns shared Auth and routes signed-in accounts. [src/ManualWorkspace.tsx](src/ManualWorkspace.tsx) and [src/manualScanAdapter.ts](src/manualScanAdapter.ts) implement persistent product scan/review wiring, which the designed dashboard reuses; live local results are in [UC8](../../docs/use-cases.md#uc8-real-gmail-to-review-workflow). The designed dashboard was browser-checked only with seeded fictional records.
- [src/StorageDashboard.tsx](src/StorageDashboard.tsx) implements authenticated storage review; [src/storageAdapter.ts](src/storageAdapter.ts) provides reads/RPCs and fixed errors using the singleton client in [src/supabase.ts](src/supabase.ts). Reuse the shared client/session when integrating OAuth; avoid adding another Auth client per component.
- [src/index.css](src/index.css) supplies global Tailwind v4 styling; [src/storage.css](src/storage.css) scopes storage UI styles. Follow the surrounding component's conventions and avoid broad restyling during integration work.
- [src/studyLog.ts](src/studyLog.ts) is the CP4 study click log, installed from `main.tsx` before React mounts. It is off unless the app is opened with `?study=P01&inbox=A`. It then keeps click rows in this browser's localStorage only and never sends them anywhere. It never reads typed text or input values; text inside fields is skipped even under a clicked caption, and email addresses become `[address]`. It drops the parameters from the address bar, and a failure in it must never stop the app from mounting. Screen, card and dialog are read from the page's `h1`, the clicked `article`'s `h3`, and `role="dialog"` with `aria-label`/`aria-labelledby`. Keep those when changing the dashboard markup. In study mode Settings shows a "Study log" section ([src/StudyLogPanel.tsx](src/StudyLogPanel.tsx)) with Download study log (CSV), Copy log, Download previous log and End study session. Ctrl+Shift+L also downloads, and F9 adds a facilitator mark. Its pure rules are tested in `tests/study-log.test.mjs` (part of `npm.cmd test`).
- [vite.config.ts](vite.config.ts) configures React, Tailwind, and the `@` alias. Runtime/tool versions and scripts come from [package.json](package.json).

Preserve real, preview and development routes unless the task explicitly changes them. Do not silently wire simulated connection/calendar controls to real services. The storage route currently supports fixture trials, not Gmail retrieval or Calendar execution.

Product onboarding must use Google sign-in without a separate password account,
saved scanning consent/source rules, and optional Calendar permission (an unticked
checkbox on the Connect step; there is no separate Calendar step). Add production
callback/return routes before enabling hosted OAuth. Google Calendar events are behind
`VITE_CALENDAR_EVENTS_ENABLED` (off: tasks offer only the calendar-file download):
[src/TaskCalendarControl.tsx](src/TaskCalendarControl.tsx) (Add to calendar and Manage event),
[src/calendarForm.ts](src/calendarForm.ts) (fill-in and follow-up rules),
[src/calendarApi.ts](src/calendarApi.ts) (calls to `calendar_event` and the status read), and
the cards and follow-ups in `RealDashboard.tsx`. Follow
[Calendar behavior](../../docs/calendar-behavior.md) for intended behavior.
Preserve the [custom sender/domain/subject filter plan](../../IMPLEMENTATION_PLAN.md#custom-sender-domain-and-subject-filters-implementation-plan),
using exact sender/domain access rules, optional literal subject exclusions, and separate topics. A sender or domain is required unless a category to check is chosen (`hasScanSource`); then any sender that is not blocked is checked for the categories' words. Topics of interest are word lists too (`semantic_preferences.includeWords`): with any saved, a permitted email must contain one of their words before it reaches Gemini, and copy must say email using none of them is skipped. Skipped topics are word lists (`semantic_preferences.blockedWords`) checked in backend code before anything reaches Gemini. Selecting a skipped category in `RulesEditor` opens its editable list; starter lists in [src/filterPresets.ts](src/filterPresets.ts) must match the pipeline's (an onboarding-settings test compares them). Copy must say email without those words can still be sent and that a sender/domain block is the complete protection. Preserve custom inputs and accessible help. Previous phrase rules require explicit review; never infer categories from expanded terms.

## Commands

Run from this directory with the pinned package manager:

```powershell
corepack pnpm install --frozen-lockfile
corepack pnpm dev --host 127.0.0.1
corepack pnpm exec tsc --noEmit
corepack pnpm build
```

Do not run npm install here or create a second lockfile. There is no frontend test or lint script in this directory. Rules kept as pure functions do have offline tests, run from `Checkpoint 3/app`: for example `npm.cmd run test:calendar` covers [src/calendarForm.ts](src/calendarForm.ts), and `npm.cmd test` covers the dashboard model and onboarding settings. Run the one that covers what you changed. For everything else, check the changed interaction in a browser and report exactly what you saw working, so a reader can tell tested behavior from untested.

## Auth and UI behavior

- Use [the public environment template](.env.example) and [local backend setup](../supabase/README.md). Never put service-role, secret, refresh-token, or model credentials in `VITE_*` variables. Restart Vite when changing startup environment values.
- Let RLS and authenticated RPCs authorize storage access; browser-supplied owner IDs are not authorization. Clear user-specific records when sessions change and fence late fetches from the previous session.
- Keep loading, empty, failure, missing-context, and expired-evidence states explicit. Clear busy state in `finally`; do not expose SDK/provider exception text or claim a successful save before persistence confirms it.
- Maintain accessible labels, keyboard operation, visible focus, and status/error announcements. Preserve the plan's accessibility requirements; do not claim IBM Carbon compliance without verifying it.
- Show date-only deadlines without inventing a time. Approval and Calendar consent remain separate. Dashboard reminder dates do not send messages.
- Await saved-state refresh before browser assertions. Use temporary fictional accounts, remove test data afterward, and distinguish seeded results from actual model inference.
