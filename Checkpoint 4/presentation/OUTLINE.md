# Slide outline: InboxToTask final presentation (draft)

This is a draft outline for the team to edit. It covers the eight slides in the
[assignment's guide](../CP4_INSTRUCTIONS.md#final-presentation-guide--8-minutes).
There is no study data yet, so slides 4 and 5 show what will be measured and slide 8 states
the conclusion without results. Every claim cites the section of the [final report](../docs/FINAL_REPORT.md) it
comes from. No number on a slide may be missing from the report.

## Time budget

| Slide | Focus | Time |
| --- | --- | --- |
| 1 | Title and deployed link | 0:30 |
| 2 | System and 60-second demo | 1:30 |
| 3 | Evaluation setup | 1:00 |
| 4 | Quantitative results | 1:30 |
| 5 | Qualitative insights | 1:00 |
| 6 | Limitations and ethics | 1:00 |
| 7 | Engineering lessons | 1:00 |
| 8 | Future work and conclusion | 0:30 |
| | **Total** | **8:00** |

The assignment gives slide 4 about 1.5 to 2 minutes and slide 5 about 1 to 1.5 minutes. To fit
8:00, this budget uses the low end of those ranges for slides 4 and 5. There is no slack, so any
slide that runs over must take time from another.

---

## Slide 1: Title and deployed link (0:30)

**On slide**
- Title: InboxToTask: Human-Reviewed Extraction of Tasks from Email with a Large Language Model (header)
- IS 492: Generative AI & Human-AI Systems, Fall 2026, University of Illinois Urbana-Champaign (header)
- Matthew Zheng, Yuchen Zhang, Hua Tong, Sania Shah (header)
- Repository: <https://github.com/saniashah012/InboxToTask> (header)
- Live application: https://inboxtotask-web.vercel.app (report header)

**Speaker notes (0:30)**
We are presenting InboxToTask. It is a web application that suggests tasks from a person's Gmail. The person reviews each suggestion before it becomes a task. Our code is in the public repository on this slide, and the live application is at the address shown. The project was built for IS 492, and the rest of this talk covers what we built, how we tested it, and what we learned. (§1, §3.3)

---

## Slide 2: System and 60-second demo (1:30)

**On slide**
- Problem: requests, promises and deadlines arrive by email, and the reader has to find them and copy them somewhere (§1)
- Approach: a language model suggests tasks; each stays pending until the user accepts it (§1)
- Figure 1: architecture, `docs/figures/architecture.md` (§3.1)
- Demo video, 60 seconds, fictional inbox only: `TODO: record demo (fictional inbox only)`

**Demo plan (60 seconds, recorded in advance, no audio; the speaker narrates over it)**
1. Sign in with Google. The app asks only for identity and read-only Gmail access. (§3.5)
2. Connect Gmail and accept the disclosure. A new account has no consent until this step. (§3.5)
3. Start a scan. The app applies the user's rules, then makes at most one model call per email. (§3.2)
4. Open a pending suggestion. Show the owner, deadline and the quoted evidence from the email. (§3.3)
5. Edit a suggestion, then approve it. Only approval creates a task. (§3.6)
6. Dismiss another suggestion, then undo it. (§3.6)

**Speaker notes (1:30)**
The first paragraph takes about 25 seconds, spoken before the video starts. The other two are spoken over the 60-second video, not added on top of it: 25 s plus 60 s is 85 s, inside the 90 s slot.

Much of the work people are asked to do arrives by email. Requests, promises and deadlines sit in the same inbox as announcements, and the reader has to find them and copy them into a to-do list. InboxToTask asks a language model to suggest those tasks. Each suggestion stays pending until the user accepts it. (§1)

Now the demo. We sign in with Google, which gives the app identity and read-only Gmail access. We accept the disclosure, because no scan runs before that. We start a scan. The app applies our rules first, then sends each email to the model once. (§3.5, §3.2)

Here is a pending suggestion. It shows who owes the task, the deadline, and a quote from the email as evidence. We edit it and approve it, and only now does it become a task. Then we dismiss a second suggestion. We can undo that too. The model never acts on its own output. (§3.3, §3.6)

---

## Slide 3: Evaluation setup (1:00)

**On slide**
- Design: small within-subject comparative usability study, fictional inboxes A and B (§4.2)
- Conditions: human-only, combined (human plus InboxToTask), and an AI-only baseline scored from the unreviewed starting suggestions (§4.2)
- Task battery: Task 1 task list in both conditions; Tasks 2 to 5 in InboxToTask only (§4.4)
- Metrics: precision, recall and F1 against an answer key, time, corrections, satisfaction, UMUX-Lite (§4.5)
- Analysis: paired differences, group medians, exploratory Wilcoxon signed-rank tests (§4.6)
- In-class sessions are the pilot and are excluded from results (§4.7)
- Planned offline ablation: prompt, context, thinking level, model (§4.8)

**Speaker notes (1:00)**
We ran a small within-subject study. Each participant works in two conditions, each on a different one of two matched fictional inboxes. In the human-only condition they read Gmail and dictate the actions. In the combined condition they review suggestions in InboxToTask. AI-only is a baseline: we score the model's unreviewed suggestions against the same answer key. (§4.2)

Task 1 is a task list in both conditions. Tasks 2 to 5 cover changed deadlines, calendar, completion and turning an email into a task, in InboxToTask only. We measure precision, recall and F1, time, corrections, and satisfaction. Analysis is paired and exploratory, so we treat results as evidence from a small study. The in-class sessions were a pilot and are left out. We also plan an offline ablation of prompt, context, thinking level and model. (§4.4, §4.5, §4.6, §4.7, §4.8)

---

## Slide 4: Quantitative results (1:30)

**On slide**
- Results pending: the scored sessions and the ablation have not been run (§5)
- What we will report: precision, recall and F1; deadline and owner accuracy; time; satisfaction; UMUX-Lite (§4.5)
- AI-only baseline: the starting suggestions, scored with the same rules (§4.2)
- Analysis: paired differences and medians; Wilcoxon tests as exploratory only (§4.6)
- Scoring scripts are ready for the session data (§5)

**Speaker notes (1:30)**
We do not have results yet. The scored sessions and the ablation have not been run, so this slide shows what we will measure. Each participant's final task list is matched to an answer key, which gives precision, recall and F1, plus deadline and owner accuracy. We also record time, satisfaction and a UMUX-Lite score for InboxToTask. The model's starting suggestions are scored with the same rules as an AI-only baseline. With five to eight people, we will report paired differences and medians, and treat any test as exploratory. The scoring scripts are already written. (§4.2, §4.5, §4.6, §5)

---

## Slide 5: Qualitative insights (1:00)

**On slide**
- Interview themes pending: trust, usefulness and friction (§4.6)
- Two teammates will code the interviews, then reconcile their codes (§4.6)
- Not written yet: the codebook and the trust and access-understanding questions (§4.1, §4.6)
- The in-class sessions were the pilot and are left out of results (§4.7)

**Speaker notes (1:00)**
We have no interview findings yet. After the scored sessions, two teammates will code the interviews for trust, usefulness and friction, then reconcile their codes. The codebook and the questionnaire items on trust and on what the system can access are not written yet. The in-class sessions were our pilot, so they are not part of the results. (§4.1, §4.6, §4.7)

---

## Slide 6: Limitations and ethics (1:00)

**On slide**
- Study: informal class study, no IRB review, consent sheet instead; a planned five to eight college students (§6.1, §4.3)
- Fictional inboxes of about 15 to 20 emails: no test of real-inbox volume or personal content (§6.1)
- AI-only baseline: one recorded scan per inbox; replies during Task 2 are scanned live (§6.1)
- Privacy: no step removes personal information before Gemini; excerpts hidden after 30 days, not deleted (§6.2)
- Google testing mode; read-only Gmail needs verification before public use (§6.2)
- Model safety: quote checks confirm a quote exists, not that it was read correctly (§6.3)

**Speaker notes (1:00)**
Our study has limits. It was an informal class study without IRB review, so we used a consent sheet. We plan five to eight college students, which supports only exploratory comparison. Participants use fictional inboxes of about 15 to 20 emails, so we do not test the volume or personal content of a real inbox. Every session starts from the same saved suggestions, but replies sent during the session are scanned live. (§6.1)

On privacy, no step removes personal information before an email reaches Gemini. The database stores no full bodies, but it keeps excerpts, which are hidden after 30 days, not deleted. The app runs in Google's testing mode. Our checks reject quotes not found in the email, but a real quote paired with a wrong deadline passes. The user's approval is the last check. (§6.2, §6.3)

---

## Slide 7: Engineering lessons (1:00)

**On slide**
- Human review is the control: only the user's approval creates a task (§3.3, §3.6)
- Validate model output in the backend: strict schema, evidence quotes must appear in the email, failing output is not saved (§3.4)
- No tools, no vector store, no tool-calling agent: this limits what a hidden instruction could do (§3.10)
- Exact lookup of thread messages replaces retrieval (§3.10)
- Checks run only while the app is open; nothing scans with the app closed (§3.7)
- Effect of these choices was not measured (§3.10)
- `TODO(data)`: what worked and failed in practice, and prompt takeaways from the scored runs (#76)

**Speaker notes (1:00)**
Our main design choice was to keep a human in the loop. The model fills in one structured object per email, and only the user's approval creates a task. The backend does not trust the model. It checks the output against a strict schema, rejects quotes that are not in the email, and does not save output that fails. (§3.3, §3.4)

We left things out on purpose. The model request declares no tools, and there is no vector store or tool-calling agent. That limits what an instruction hidden in an email could do. We look up earlier thread messages exactly instead of retrieving them. Automatic checks run only while the app is open. We did not measure the effect of these choices, so we present them as design decisions. (§3.10, §3.7)

---

## Slide 8: Future work and conclusion (0:30)

**On slide**
- Not built: scanning with the app closed (§6.4)
- Not built: account deletion and data export in the app; cleanup of stored excerpts is off (§6.4, §6.2)
- Left out by design, could be revisited: personal information removal before the model, vector store, tool-calling agent (§3.10)
- Conclusion: the model only suggests; the user's approval creates every task and Calendar event (§7)
- Open until the scored sessions run: is this faster or more accurate than working by hand? (§7)

**Speaker notes (0:30)**
Several things are not built. Scanning with the app closed, account deletion and data export are not built, and cleanup of stored excerpts exists but is turned off. We also have no step that removes personal information before the model. The team has not yet chosen which of these to build next. InboxToTask keeps a person between the model and the task list. Whether that beats working by hand waits on the scored sessions. (§6.4, §6.2, §3.10, §7)
