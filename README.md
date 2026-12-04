# InboxToTask

*Turn the things you need to remember in your inbox into actions you can actually track.*

InboxToTask is a web app that reads a connected Gmail inbox and uses a Gemini model to suggest tasks, things other people owe you, and follow-ups. Each suggestion quotes evidence from the email and stays pending until the user reviews it. Only the user's approval creates a task. The model never acts on its own output.

**Live application:** <https://inboxtotask-web.vercel.app>

**Status (December 3, 2026, Checkpoint 4):** the final report is a draft and the scored study sessions are still running, so no study results are reported yet.

## Where things are

| What | Where |
| --- | --- |
| App code (React web app, Supabase functions and migrations, extraction pipeline, prompts) | [Checkpoint 3/app](<Checkpoint 3/app/>) |
| Offline tests | [Checkpoint 3/tests](<Checkpoint 3/tests/>) |
| Setup instructions | [INSTALL.md](<Checkpoint 3/app/INSTALL.md>), [.env.example](<Checkpoint 3/app/.env.example>) |
| Final report | [Checkpoint 4/docs/FINAL_REPORT.md](<Checkpoint 4/docs/FINAL_REPORT.md>) |
| Study materials (protocol, consent, tasks, questionnaires, interview guide, codebook) | [Checkpoint 4/docs/study_materials](<Checkpoint 4/docs/study_materials/>) |
| Figures and analysis scripts | [figures](<Checkpoint 4/docs/figures/>), [scripts](<Checkpoint 4/docs/figures/scripts/>) |
| Current implementation state | [CURRENT_STATE.md](<Checkpoint 3/CURRENT_STATE.md>) |
| Repository rules and handoff | [AGENTS.md](AGENTS.md), [CLAUDE_HANDOFF.md](CLAUDE_HANDOFF.md) |

Repository map:

- `Checkpoint 1/`: proposal, competitors and literature review.
- `Checkpoint 2/`: validation, gap analysis, design specification and Figma clickthrough.
- `Checkpoint 3/`: working source code (`app/`), documentation (`docs/`) and tests (`tests/`).
- `Checkpoint 4/`: evaluation plan, study materials, figures and the final report. The app code stays in `Checkpoint 3/app`.

## Setup

Follow [Checkpoint 3/app/INSTALL.md](<Checkpoint 3/app/INSTALL.md>). It covers the install, private config files, the local Supabase stack, the Google Cloud setup and running the app. A shorter guide for teammates is in [local-setup-and-use.md](<Checkpoint 3/docs/local-setup-and-use.md>).

## Run the offline tests

From `Checkpoint 3/app`, after installing dependencies as INSTALL.md describes:

```
npm test
```

On macOS or Linux use `npm`. On Windows PowerShell use `npm.cmd`. Smaller offline scripts follow. `test:calendar` also runs three Calendar test files that `npm test` does not include:

```
npm run test:storage
npm run test:google
npm run test:onboarding
npm run test:dashboard
npm run test:calendar
npm run test:fixtures
```

These tests use fake Gmail and Google responses and an in-memory database. They show that the logic is right. They do not show that live Gmail, Google sign-in or Gemini work. The scripts `test:local` and `test:google:local` need the local Supabase stack and are not offline. The analysis scripts have their own test, [score-sessions.test.mjs](<Checkpoint 4/docs/figures/scripts/score-sessions.test.mjs>).

## Report and study

- [Final report](<Checkpoint 4/docs/FINAL_REPORT.md>): method, evaluation design, limitations and appendices. Results are pending.
- [Study materials](<Checkpoint 4/docs/study_materials/>): protocol, consent form, task script and prompts, questionnaires, interview guide and codebook. The study uses fictional inboxes only.
- [Analysis scripts](<Checkpoint 4/docs/figures/scripts/>): `score-sessions.mjs` and `score-charts.mjs`.
- [Checkpoint 4 index](<Checkpoint 4/README.md>) and [CP4 plan](<Checkpoint 4/CP4_PLAN.md>).

## Known limits

- Google sign-in and Gmail access run in Google's testing mode. Only listed test users can connect.
- Automatic checks are off by default and run only while the app is open in a browser. Nothing scans with the app closed.
- The live site offers Google Calendar events, but no team record says the Calendar API is set up in the production Google Cloud project (report §3.8). Without Calendar, the dashboard offers a calendar file download.
- Users cannot delete their account or export their data in the app. They can disconnect Google and delete individual scanned emails.
- No step removes personal information before an email reaches Gemini. The app limits what it sends and stores instead.
- There is no vector store and no tool-calling agent.
- Model settings are initial values, not tuned for accuracy.
- Study results and benchmark numbers are pending. See the report.

Details and reasons are in sections 3 and 6 of the [final report](<Checkpoint 4/docs/FINAL_REPORT.md>).

## Team

IS 492: Generative AI & Human-AI Systems, Fall 2026, University of Illinois Urbana-Champaign.

- **Matthew Zheng** — [mzheng22@illinois.edu](mailto:mzheng22@illinois.edu)<br>
  *Product Strategy and Research*
- **Yuchen Zhang** — [yuchen71@illinois.edu](mailto:yuchen71@illinois.edu)<br>
  *Literature Review and Research*
- **Hua Tong** — [huat2@illinois.edu](mailto:huat2@illinois.edu)<br>
  *UX/UI Design and User Research*
- **Sania Shah** — [sania2@illinois.edu](mailto:sania2@illinois.edu)<br>
  *Product Ideation, Design, and Research*

## Project background (from Checkpoint 1)

### Problem statement and motivation

People receive actionable information through email, such as commitments, deadlines, follow-ups and requests, but must manually identify, remember and transfer that information into calendars, task managers or other systems. As inboxes grow, this creates repetitive organizational work and increases the likelihood that important actions and unresolved commitments are overlooked.

Email is often more than a communication tool: messages can contain information that requires action outside the inbox. Although this information already exists digitally, users often still have to recognize its significance and manually reorganize it elsewhere. We are interested in reducing this gap between receiving information and acting on it.

### Target users and core tasks

The target users include college students who need to manage multiple course assignments, as well as organizations that need to manage corporate projects.

1. Identify a list of deadlines as a report.
2. Remember commitments and follow-ups that require attention at a later time.
3. Keep track of actions they need to complete from information received from emails.

### Competitive landscape

- **[Gemini](https://workspace.google.com/products/gmail/ai/)**: requires manual prompts or chat per email; lacks automatic detection, background extraction and direct sync into organized task lists. The standard experience is manual and reactive; proactive features require manual rule setup.
- **[Copilot](https://support.microsoft.com/en-us/outlook/copilot-outlook/chat-with-copilot-in-outlook)**: operates primarily as an interactive LLM chat assistant rather than a background automated pipeline that proactively identifies action items across incoming emails. The default behavior is conversational assistance; autonomous background sync requires separate configuration.
- **Claude**: it cannot continuously scan incoming mail. It only extracts items when you manually feed it an email or explicitly instruct the chat or connector to inspect a specific conversation. It is primarily an interactive LLM chat/API.

### Initial concept and value proposition

InboxToTask is a GenAI-powered email assistant that turns actionable information from incoming emails into structured next steps. Rather than requiring users to manually identify and transfer important information from their inbox, the system analyzes emails for tasks, commitments, deadlines, events and follow-ups and determines how that information should be tracked.

The system uses contextual language understanding to distinguish between different types of responsibility and intent. For example, "Can you send the slides by Thursday?" represents a task assigned to the user, while "I'll send you the slides by Thursday" represents a commitment from someone else that the user may need to follow up on. InboxToTask can also use relevant email-thread context to interpret references, dates and other details that may not be contained within a single message.

Detected actions are organized into categories such as Task Bearing Commitments and Passive Communication Noise. The system extracts relevant details, including the action, responsible person, deadline and supporting context, and suggests an appropriate next step, such as creating a task, adding a calendar event or tracking a commitment for follow-up. Users can review and edit AI-generated actions before they are synchronized with connected tools, and each action remains linked to its source email for verification. By combining semantic interpretation with structured action tracking, InboxToTask aims to reduce the repetitive organizational work between receiving information and acting on it, while preserving user visibility and control over AI-generated actions.

This was the Checkpoint 1 concept. The built system is described in section 3 of the report.

### Milestones

- **Checkpoint 1: September 17 at 11:30 PM.** Project overview and description (9/15), potential competitors (9/15), literature review and reflection (9/16), formal proposal (9/16), GitHub repository setup (9/16).
- **Checkpoint 2: October 8 at 11:30 PM.** Prompt-based validation (9/21), gap analysis and interviews (9/24), opportunity framing (9/27), design specification (10/4), functional Figma clickthrough (10/7).
- **Checkpoint 3: November 5 at 11:30 PM.** Working source code (10/25), documentation (10/27), testing (11/3).
- **Checkpoint 4: December 3 at 11:30 PM.** Evaluation (11/20), final report (11/24), complete artifact (12/2).

### Checkpoint 3 deliverables (historical)

| Required | Location |
| --- | --- |
| `/app/` source and run scripts | [Checkpoint 3/app](<Checkpoint 3/app/>) |
| `INSTALL.md`, `.env.example` | [INSTALL.md](<Checkpoint 3/app/INSTALL.md>), [.env.example](<Checkpoint 3/app/.env.example>) |
| Teammate setup and use guide | [local-setup-and-use.md](<Checkpoint 3/docs/local-setup-and-use.md>) |
| `/prompts/` | [Checkpoint 3/app/prompts](<Checkpoint 3/app/prompts/>) |
| Architecture | [architecture.md](<Checkpoint 3/docs/architecture.md>) |
| Use cases | [use-cases.md](<Checkpoint 3/docs/use-cases.md>) |
| Observability | [observability.md](<Checkpoint 3/docs/observability.md>) |
| Safety and privacy | [safety_privacy.md](<Checkpoint 3/docs/safety_privacy.md>) |
| `/tests/` | [Checkpoint 3/tests](<Checkpoint 3/tests/>) |
| Demo script and slides | [demo-script.md](<Checkpoint 3/docs/demo-script.md>), [draft slides](<Checkpoint 3/docs/InboxToTask-CP3-presentation-draft.pptx>) |

At the November 5 checkpoint, "implements all proposed core features" was not met: automatic scans, real data in the designed dashboard and onboarding, a Waiting For view and account deletion were not built, and Gmail scanning worked only locally. There was also no streaming, vector store, tool-calling agent or PII sanitization. Real data, hosted Gmail scanning and automatic checks while the app is open were added in CP4 (November 12). Google Calendar events reached `main` on November 16 (#116) and are off on the live site. Account deletion and scanning with the app closed are still not built. For what has and has not been run, see [current state](<Checkpoint 3/CURRENT_STATE.md>) and [use cases](<Checkpoint 3/docs/use-cases.md>).
