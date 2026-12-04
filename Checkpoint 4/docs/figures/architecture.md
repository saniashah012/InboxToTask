# Figure 1: InboxToTask architecture

The figure shows the parts of InboxToTask and how an email becomes a task: the web app, the
Supabase project (sign-in, Edge Functions and the Postgres database), read-only Gmail access, the
Gemini model, and the user's review. Dashed boxes and arrows are parts that are off on the live
site or not built.

```mermaid
flowchart LR
  CLOSED["Scanning with the app closed<br/>(not built)"]

  subgraph BROWSER["User's browser"]
    WEB["React web app"]
    AUTO["Automatic checks<br/>every 60 s, only while the app is open<br/>(off by default)"]
    REVIEW["Human review of pending suggestions"]
    ICS["Calendar file download"]
  end

  subgraph SUPA["Supabase project"]
    AUTH["Supabase Auth<br/>(Google sign-in)"]
    subgraph EF["Edge Functions"]
      CONNECT["Connect Gmail<br/>(tokens stored encrypted)"]
      SCAN["Run scan:<br/>rules and private-topic filter,<br/>thread context, one model call per email,<br/>output validation"]
      CALFN["Write one Calendar event<br/>(user confirms each event)"]
    end
    subgraph DB["Postgres database"]
      SQL["SQL functions:<br/>scan lease, consent and pause checks,<br/>30 s cooldown, budgets, saved results"]
      SETTINGS["Settings and consent"]
      PENDING["Pending suggestions"]
      TASKS["Tasks"]
      DISMISSED["Dismissed suggestions"]
    end
  end

  subgraph GOOGLE["Google services"]
    GMAIL["Gmail API<br/>(read-only)"]
    GEMINI["Google Gemini<br/>gemini-3.8-flash, low thinking, no tools"]
    GCAL["Google Calendar API<br/>(Cloud setup unverified)"]
  end

  WEB -->|"scan on request"| SCAN
  AUTO -->|"start check"| SCAN
  SCAN -->|"list and read messages"| GMAIL
  SCAN -->|"filtered email + context"| GEMINI
  GEMINI -->|"JSON result"| SCAN
  SCAN -->|"claim, then save results"| SQL
  SQL -->|"validated result saved"| PENDING
  PENDING --> REVIEW
  REVIEW -->|"approve (after optional edit)"| TASKS
  REVIEW -->|"dismiss"| DISMISSED
  TASKS --> ICS
  SQL --- SETTINGS
  WEB -->|"sign in"| AUTH
  WEB -->|"connect"| CONNECT
  CONNECT -->|"identity + read-only Gmail grant"| GMAIL
  TASKS -.->|"user starts, one task"| CALFN
  CALFN -.-> GCAL
  CLOSED -.->|"no scheduled job"| SCAN

  classDef off stroke-dasharray: 5 5,fill:#f4f4f4,color:#555
  class CALFN,GCAL,CLOSED off
```

Figure 1. InboxToTask components and data flow. A scan reads Gmail read-only, filters each email
by the user's rules in backend code, makes at most one Gemini call per email and saves the
validated result as a pending suggestion; only the user's approval creates a task. The live site
offers Calendar events, each written only when the user confirms it; whether the production Google
Cloud project has the Calendar API set up is not recorded (§3.8). Scanning with the app closed is
not built. An environment variable can override the model name.

## Code behind each component

Paths are relative to the repository root, in the code the report describes.

| Component | Code path |
| --- | --- |
| React web app, screens | `Checkpoint 3/app/web/src/App.tsx`, `Checkpoint 3/app/web/src/RealDashboard.tsx` |
| Supabase Auth, Google sign-in | `Checkpoint 3/app/web/src/storageAdapter.ts`, `Checkpoint 3/app/web/src/App.tsx` |
| Connect Gmail, read-only scope, encrypted tokens | `Checkpoint 3/app/supabase/functions/google_connection/index.ts`, `Checkpoint 3/app/supabase/functions/google_callback/index.ts`, `Checkpoint 3/app/supabase/functions/_shared/google-connection.mjs` |
| Run scan (Edge Function) | `Checkpoint 3/app/supabase/functions/gmail_scan/index.ts` |
| Gmail listing, rule and private-topic filter, thread context | `Checkpoint 3/app/pipeline/gmail-retrieval.mjs` |
| One model call per email, size guard | `Checkpoint 3/app/pipeline/gmail-processor.mjs` |
| Gemini request and settings | `Checkpoint 3/app/pipeline/gemini.mjs`, `Checkpoint 3/app/prompts/model-settings.json` |
| Output validation, review flags | `Checkpoint 3/app/pipeline/core.mjs` |
| SQL functions: scan lease, consent, pause, cooldown | `Checkpoint 3/app/supabase/migrations/20261112010000_incremental_scan_window.sql` |
| SQL functions: budgets, saved results | `Checkpoint 3/app/supabase/migrations/20261105220000_gmail_persistence.sql` |
| Automatic checks while the app is open | `Checkpoint 3/app/web/src/RealDashboard.tsx`, `Checkpoint 3/app/web/src/dashboardModel.ts`, `Checkpoint 3/app/supabase/migrations/20261112002000_auto_scan_preference.sql` |
| Human review (approve, edit, dismiss) | `Checkpoint 3/app/web/src/RealDashboard.tsx` |
| Calendar event write | `Checkpoint 3/app/supabase/functions/calendar_event/index.ts`, `Checkpoint 3/app/supabase/functions/_shared/calendar-event.mjs`, `Checkpoint 3/app/web/src/TaskCalendarControl.tsx` |
| Calendar file download | `Checkpoint 3/app/web/src/calendarExport.ts` |
| Scanning with the app closed (not built) | none: no `cron.schedule`, `pg_cron` or `pg_net` in `Checkpoint 3/app/supabase/migrations/` |
