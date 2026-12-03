## Handoff: CP4 study click log and Dec re-send

**From → to:** Claude session (Dec 2) → next Claude session · **Date:** 2026-12-02 (evening)
**Branch:** `mzheng/study-click-log` at `734af78` (based on `main` `188dd91`) · **PR:** https://github.com/saniashah012/InboxToTask/pull/148 (ready for review, not draft) · **Pushed:** yes
**Issues:** part of #58 (protocol), #59 (script), #63 (Inbox B), #101 (reset). Also touches #60 (consent), #67 (freeze scan), #68 (pilot).
**Deadline context:** CP4 due 2026-12-03. Re-send Dec 2–3; every scored session must end by Dec 6.

This note is committed on the PR branch, and the repository is public: keep it free of names, addresses and secrets, and show the user any GitHub text before posting it.

### Summary
The user asked for a review of the CP4 study protocol, then for fixes. That grew into four things: redating both fictional inboxes +14 days for a fresh email send, writing the one-time cleanup of the November copies, realigning the facilitator script with the Nov 20 protocol rewrite, and building a browser-only study click log. All of it is in PR #148. Nothing has been merged, deployed, sent, or changed on the hosted project. **First thing to do:** check PR #148's state (`mcp__ccd_pr__get_status`), then ask the user which of the open decisions below they've settled.

### Resume
```powershell
git -C "C:\Users\mzhen\Desktop\School\IS492\IS-492-Project" status -sb
git -C "C:\Users\mzhen\Desktop\School\IS492\IS-492-Project" log --oneline -3
gh pr view 148 --repo saniashah012/InboxToTask --json state,mergeable,reviewDecision
```
Expect branch `mzheng/study-click-log` at the Dec 3 "Gmail checks in the study reset" commit, pushed (after the browser-profile docs and the Waiting-for change). The only uncommitted changes should be untracked `.claude/` drafts.

### Status
- [x] Click log built, tested and reviewed (Fable, read-only); review fixes applied
- [x] Inboxes, answer keys, protocol and script redated +14 days (deadlines Dec 7–11, meetings Dec 15 A / Dec 16 B, Task 5 reminder Dec 14 10 a.m., A07 Dec 4/11, B07 Dec 11/18)
- [x] `resend_cleanup.md` written (app controls only; checked against code, not run)
- [x] `task_script.md` rewritten to match the Nov 20 protocol (by an Opus subagent; lead checked the summary, not every line)
- [x] Docs aligned: protocol, study README, CP4_PLAN status note, web AGENTS.md, CURRENT_STATE ("CP4 study click log and re-send — December 2"), CLAUDE_HANDOFF row
- [x] PR #148 opened, CI 2/2 passing, Vercel preview ready, **Auto-fix ON** (this session is woken on CI failures, conflicts and comments)
- [ ] Not run: cleanup on the study accounts, the re-send itself, the reset's "Restore original" step, the Settings › Study log panel while signed in, anything on the live site
- [ ] Not drafted: issue comments for #58/#59/#60/#63/#67/#68/#101 (AGENTS.md requires drafting them and showing the user before posting)

### What changed
| File | Change and reason |
| --- | --- |
| `Checkpoint 3/app/web/src/studyLog.ts` (new) | The click log. Off unless opened with `?study=P01&inbox=A`. Rows live in localStorage only. Columns: participant, inbox, seq, time, seconds, event, input (pointer/keyboard), screen (`h1`), tabs, dialog, item (`article` `h3`), control, label, state. Events: load, click, mark (F9), hidden, visible, blur, focus. It skips text inside fields (so typed text can't leak through a clicked caption), replaces addresses with `[address]`, keeps the previous participant's rows when a new code starts, and a failure never blocks mount. |
| `Checkpoint 3/app/web/src/StudyLogPanel.tsx` (new) | Settings › Study log: Download study log (CSV), Copy log, Download previous log, End study session. Marked `data-study-log-ignore`, so its own clicks aren't logged. |
| `main.tsx`, `RealSettingsScreen.tsx` | Install hook in a try/catch; an optional "study" settings section, listed only in study mode. |
| `Checkpoint 3/tests/study-log.test.mjs` (new), `app/package.json` | 12 offline tests, added to `npm test`. |
| `Checkpoint 4/docs/study_materials/*` | Redating; `resend_cleanup.md`; script rewrite; protocol click-log notes, a measures row, reset step 1 = download the log, duplicate prompts unified, data_dictionary link removed, "in-class sessions are the pilot". |
| `Checkpoint 4/CP4_PLAN.md` | Dec 2 status note: the protocol (Nov 20) wins where they disagree. |

### Decisions
| Decision | Why | Decided by | Rejected alternative |
| --- | --- | --- | --- |
| Redate by whole weeks, +2 weeks | Keeps weekdays and the "Friday" ambiguity; send Dec 2–3, sessions by Dec 6 | user | +3 weeks |
| Re-send new emails rather than "imagine it's Nov 19" | The user said "we need to send new emails" | user | scenario-date framing (removed) |
| Build a browser-only click log with CSV export | The user asked; no backend or migration means a smaller deploy | user (approach recommended by agent) | screen recording only; DB logging |
| Follow the Nov 20 protocol where it differs from earlier drafts (rescheduling scored, settings changes allowed in exploration, facilitator configures Financial exclusion) | It's the newer team decision | team (Nov 20 protocol) | the agent's earlier "rescheduling not run" draft |
| F9 for facilitator marks | Ctrl+Shift+M opens Chrome's profile menu | agent recommendation | Ctrl+Shift+M |
| Leave the `RealDashboard.tsx`/CSS edits uncommitted | Someone else's work, already there before this session | agent, following repo rules | committing "all working tree changes" |

### Open decisions for the user (none made yet)
1. **Merge timing:** merging PR #148 deploys to production the night before sessions. AGENTS.md's freeze still names Nov 19–20; a Dec 3–6 freeze needs agreeing. Never merge without explicit approval.
2. **Consent (#60)** must cover click logging, or the study link isn't used.
3. **A07's first option (Fri Dec 4)** is past for sessions on Dec 5–6, while B07's isn't. The docs say to record each session's date. Alternative: run all sessions by Dec 4.
4. **Cleanup and re-send** of the November copies (`resend_cleanup.md`): the user or team does it, from Sender 1–4 accounts. Sending email or changing study accounts needs the user's explicit go-ahead.
5. **Trust Likert items and the privacy-scope check** (#61/#77/#78) are still absent from the protocol.

### Verification
| Check | Command or steps | Result | At SHA | Kind |
| --- | --- | --- | --- | --- |
| Click-log rules | `node --experimental-strip-types --test ../tests/study-log.test.mjs` (from `Checkpoint 3/app`) | 12 pass | 734af78 | offline test |
| Neighbouring suites | `... study-log dashboard-model onboarding-settings` | 70 pass | 734af78 | offline test |
| Types and build | `corepack pnpm exec tsc --noEmit`, `corepack pnpm build` (web) | pass | 734af78 | offline |
| Logging behavior | Vite at localhost:5173 (launch config `web-main-ipv6-5173`), sign-in page + injected tabs/dialog/card/textarea | no link → nothing stored; params stripped; resume after reload; no typed text or address logged; F9 and blur/focus rows; real click = `pointer`; Ctrl+Shift+L CSV correct | 734af78 (pre-commit tree) | local browser |
| Settings panel signed in | — | not run (no local sign-in) | — | — |
| PR CI | GitHub checks | 2/2 pass; Vercel preview Ready | 734af78 | hosted/preview |

### Process notes
- **Shared checkout is on the feature branch.** The earlier session ran `git switch -c` and `git merge --ff-only` here, against the handoff's shared-checkout rule. Nothing was lost and local `main` didn't move. Another session in this folder would now commit onto `mzheng/study-click-log`. Don't switch, stash or reset without the user's say-so.
- **Auto-fix rules:** on events, commit only your own fix files, never `RealDashboard.tsx`/CSS or `.claude/`; no rebase or force-push.
- The in-class sessions are the pilot; keep their data out of the results.
- Pre-existing trailing whitespace at `Inbox_B_Email_Packet.md:101` and `inbox_b/emails/09-…md:9` (not introduced here).
- Scratch scripts (`redate.py`, `align_*.py`) live in the old session's scratchpad and may be gone. Rerunning the redate isn't needed.

### Open on Dec 3: this branch and `main` disagree
PR #148 is merged, and `main` has since taken #153 and #154 (Dec 2, 21:16 and 21:20), which this branch does not contain. #154 keeps setup saved between participants and uses Guest windows. This branch's Dec 2 21:53 commit uses a Chrome profile per study account and still says "Clear settings and run setup again". Both edit `task_script.md`, `protocol.md` and `resend_cleanup.md`, so merging needs the user to choose. The likely result is Chrome profiles together with saved setup. The Dec 3 Gmail checks don't depend on either approach.
