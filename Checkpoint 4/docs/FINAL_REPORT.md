# InboxToTask: Human-Reviewed Extraction of Tasks from Email with a Large Language Model

**Authors:** Matthew Zheng, Yuchen Zhang, Hua Tong, Sania Shah\
**Course:** IS 492: Generative AI & Human-AI Systems, Fall 2026, University of Illinois Urbana-Champaign\
**Repository:** <https://github.com/saniashah012/InboxToTask>\
**Live application:** <https://inboxtotask-web.vercel.app>

## Abstract

InboxToTask is a web application that reads a user's filtered Gmail messages with a large language model (Gemini)
and suggests tasks with an owner, a deadline and an evidence quote. Each suggestion stays pending
until the user accepts it, backend checks reject quotes that are not in the email, and an optional
Calendar step writes an event only on confirmation. A within-subject usability study with two
matched fictional inboxes compares task lists made by hand in Gmail with lists made by reviewing
the app's suggestions. Four participants took part; three have recorded times in both conditions. Facilitator times show savings of 7:13 (P01), 5:51 (P03) and 3:00 (P05). Their process satisfaction rose 3, 3 and 1 points on a 1–5 scale. UMUX-Lite averaged 6.75/7.
List accuracy and the AI-only baseline remain unscored. In a five-variant ablation on 15 fictional
emails, F1 was 0.98–1.00, and MEDIUM thinking more than doubled latency and cost.

## 1. Introduction

Email mixes requests, promises and deadlines with announcements. Readers must identify their
own obligations and record them elsewhere; inboxes used as task lists can hide unfinished work
(Whittaker & Sidner, 1996), and high email load predicts strain (Kern et al., 2024).
Earlier tools either left task identification to users (Bellotti et al., 2003) or automated
detection (Faulring et al., 2010; Mukherjee et al., 2020). Commitment detectors can lose
accuracy across corpora (Azarbonyad et al., 2019). Medium-autonomy systems can balance
productivity and user control (Geninatti Cossatin et al., 2026), but human review does not
guarantee oversight (Mitchell et al., 2026). InboxToTask therefore keeps model suggestions
pending until a user accepts them.

This report makes three contributions:

1. A Gmail-connected, evidence-linked task suggestion system with human approval (§3).
2. A within-subject study design using matched fictional inboxes and an unreviewed AI baseline (§4).
3. An ablation benchmark of five pipeline variants on labeled fictional emails (§4.8, §5.4).



## 2. Related Work

InboxToTask draws on three lines of work: email overload, task-centred email tools and
commitment detection, and human oversight of AI agents.

### 2.1 Email overload and personal information management

Whittaker and Sidner (1996) found that inboxes held outstanding tasks alongside documents
and conversations, while filing attempts often failed. Kern et al. (2024) found that high
email load predicted later strain in two surveys, even after controlling for time pressure
and interruptions. Communication-related, rather than task-related, messages drove high
load in the second survey. InboxToTask addresses one part of this problem: finding and
recording obligations mixed with other mail.

### 2.2 Task-centred email tools and commitment detection

Taskmaster recast email as a task manager but left task identification to users
(Bellotti et al., 2003). RADAR classified tasks automatically; assisted novices scored
37% better and made a quarter as many errors in an overload test (Faulring et al., 2010).
Commitment detection weakened across email corpora (Azarbonyad et al., 2019), while
Smart To-Do generated items from detected commitment sentences and context (Mukherjee
et al., 2020). InboxToTask uses an instructed general-purpose model rather than training
on one corpus. Whether it avoids domain shift remains untested by these fictional inboxes.

### 2.3 Human oversight and autonomy of AI agents

In a 230-person study, systems that drafted or performed actions raised productivity
and reduced workload; the draft-and-confirm system best balanced gains with control
(Geninatti Cossatin et al., 2026). Human approval alone does not guarantee effective
oversight (Mitchell et al., 2026). InboxToTask therefore keeps suggestions pending
until acceptance, and the evaluation considers manual work, unreviewed AI output and
the reviewed workflow without assuming review catches errors.

## 3. Methodology

### 3.1 Architecture

InboxToTask is a React app with Supabase sign-in, storage and Edge Functions for Gmail scans
and Calendar writes. Database functions enforce scan leases and budgets. Initial Gemini
settings name `gemini-3.8-flash`, low thinking, one attempt and an 8,192-token output limit;
an environment override makes the hosted model name unconfirmed.

The flow is Gmail → filtering → Gemini → validation → pending suggestion → user-approved task,
with a separate, confirmed Calendar action ([Figure 1](figures/architecture.md)).

### 3.2 From Gmail to a pending suggestion

A scan requires consent and an unpaused account. The first covers seven days; later
scans overlap by five minutes. Backend rules exclude unpermitted sources, private
topics and messages missing required topic words before any model call. Context
messages pass the same checks. Batches handle at most 200 candidates in 90 seconds;
validated results become pending suggestions.

### 3.3 What the model decides and what it never does

For each email, the model returns an Actionable or Passive classification, owner tasks,
others' commitments, follow-ups, proposed task changes and topic relevance, each with email
evidence. It has no tools and cannot act on its output. Gmail access is read-only. User
approval creates a task; a separately confirmed function writes one Calendar event.

### 3.4 Prompt and output validation

The prompt treats email text as untrusted data and requires explicit uncertainty for unclear
task changes. A fixed response schema and backend checks reject malformed output, unsupported
follow-ups and evidence quotes absent from the email. Failed output is not saved; later checks
may retry it. Warnings, missing deadlines and ambiguous changes trigger closer review.

### 3.5 Permissions and consent

Connecting asks Google only for identity and read-only Gmail access; Calendar access is
requested separately. The app stores tokens encrypted. Consent is a separate step: a new account
starts without consent and paused, and no scan runs until the user accepts the disclosure. No
table stores full email bodies. The app keeps sender, subject, the structured result and
evidence quotes up to 600 characters, which are hidden after 30 days.

### 3.6 Human review

Pending suggestions become tasks only when the user approves them. The user
can edit a suggestion or restore its scanned values, dismiss or restore it, and complete a task.
Each move can be undone. A Passive email can be turned into a task by hand. When the model
cannot tell which task a proposed change belongs to, the user picks the task or dismisses the
change. The user marks Waiting-for items resolved.

### 3.7 Automatic checks while the app is open

Automatic checks are off by default and run in the browser only while the app is open: on
opening, then 60 seconds after the last check finished, or sooner while a backlog remains. The
database has no scheduled scan job and scanning requires a signed-in user, so nothing runs with the
app closed.

### 3.8 Calendar

Calendar code exists behind two switches, in the backend and the web build, and both must be on;
otherwise the dashboard offers only a calendar file download. The backend switch was set on the
hosted project on November 16, and the live site's published code, checked on December 3, has the
web switch on, so the live site offers Calendar events. The team confirmed on December 3 that the
Calendar API is set up in the production Google Cloud project and that a study account can
connect Calendar and save an event.

### 3.9 Usage limits

Each user has a daily budget of 50 model requests, adjustable from 1 to 100, and 200,000 tokens.
All users share three requests per minute per model. Each email gets one model attempt (the setting allows up to three), and a request over 60,000 characters, or over 150,000 bytes with reserved output, is refused.

### 3.10 What is not built, and why

The code has no vector store, tool-calling agent or step that removes personal
information before the model. Exact thread lookup replaces retrieval. Having no
model tools limits potential actions from email instructions; permission rules and
private topics limit what is sent. Stored data include sender, subject, structured
results and short excerpts. These design choices were not evaluated separately.

## 4. Evaluation Design

### 4.1 Research questions

The study asks three questions from the team's CP4 plan. Does the combined workflow find tasks
more accurately or faster than working by hand, and how does it compare with unreviewed AI
output? Do people catch the model's mistakes, or do they over-trust it? Do people understand
what the system can access? The interview guide asks about trust, but no interview records were analyzed, and no study item asks what the system can access.

### 4.2 Design and conditions

The study uses a within-subject design. Each participant
completes two conditions, each with a different one of two matched fictional inboxes, A and B.
An eight-row assignment table crosses condition order with inbox, so each of the four
combinations appears twice. The recording sheet instead lists P01's Gmail round on B and app round on A. It lists P07's app round on B, contrary to the assignment table; all four completed sessions are Gmail-first, so order may be confounded with condition. The [study protocol](study_materials/protocol.md) gives the full
procedure.

In the human-only condition, the participant reads the inbox in Gmail and dictates each action.
The facilitator types exactly what is dictated into a log with the action, owner, due date and
any condition, and the participant corrects it. In the combined condition, the participant
reviews suggestions in the hosted InboxToTask app, and the saved Active tasks are the final
list. Financial mail is out of scope in both: InboxToTask excludes it through setup, and Gmail
participants are told to leave it out.

AI-only is a planned baseline, not a condition: each inbox's starting suggestions, recorded once from its first scan and restored for every session, are to be scored against the key; no snapshot is committed.

### 4.3 Participants

The protocol planned to recruit five to eight college students from outside the team; consent
requires participants to be 18 or older. The available December 3 recording sheet has four
participant session rows (P01, P03, P05 and P07), and the post-task form has four responses
(P01, P03, P05 and P07). No scored data are recorded for the other planned IDs. Three participants have recorded Task 1 times in both conditions; P07's Gmail time is missing. The team reports that recruitment closed after four completed sessions (planned: five to eight) because the remaining sessions could not be scheduled before the course deadline. The study is formative: it can surface usability problems, not estimate population effects (Nielsen & Landauer, 1993).

### 4.4 Tasks and answer keys

Task 1 is list preparation in both conditions. App-only Tasks 2 to 5 cover a changed
deadline, Calendar creation and rescheduling, completing and reopening a task, and
turning an informational email into a dated task. If Calendar is unavailable, Task 3
is N/A. Both inboxes include ambiguous dates, conditional actions, multiple actions,
another person's promise and a prompt injection. Each key has nine participant actions;
the re-sent inboxes use December dates, so grading follows the version shown in each round.

### 4.5 Metrics and scoring

Final actions are matched to the key by meaning and owner, and each gold action matches once.
Extra and duplicate rows are false positives, and missed actions are false negatives. From these
we compute precision, recall and F1 on the final saved list. Owner, due date and condition are
scored separately for matched actions; a stale date after a change is a deadline error. Time
runs from "Begin" to completion, stop or timeout. Corrections count once per changed field or
decision, and source checks once per deliberate verification. Each error in the starting
snapshot is coded as caught, accepted or unresolved. Tasks 2 to 5 are coded as independent
success, success with help, unsuccessful, or not applicable. Questionnaires collect a 1–5
satisfaction rating after each Task 1, one Agree/Disagree item on organization and cognitive load (replacing two planned 1–7 items), and UMUX-Lite (Lewis et al., 2013) once for InboxToTask. A post-task form repeats UMUX-Lite and an overall
satisfaction rating and adds four optional open questions (Appendix D). This study did not
administer the ten SUS questions, so a SUS score cannot be calculated.

### 4.6 Analysis plan

For each participant we compute paired differences between conditions in coverage, extras,
deadline accuracy, satisfaction and time, and report individual differences, ties and timeouts. Faster time counts as better only alongside accuracy. The CP4 plan proposed exploratory Wilcoxon signed-rank tests with an effect size. Three participants (P01, P03, P05) have recorded times in both conditions; their differences are reported individually, without a significance test. Two-coder coding was not completed; open answers were coded provisionally with AI assistance (§5.5, Appendix F).

### 4.7 Pilot

The [protocol](study_materials/protocol.md) run sheet excludes pilot and in-class sessions from scored results; the team reports that P01, P03, P05 and P07 ran later, under the reworked protocol.

### 4.8 Ablation benchmark

An offline benchmark used 15 labeled fictional emails outside prompt tuning
([set 1](<../../Checkpoint 3/tests/fixtures/issue-73-set1/>)). Five variants changed
examples, message context, thinking level or model; each ran three times (225 calls).
None had thread history, so the message-only variant cannot test a context effect.
The [benchmark command](study_materials/benchmark/README.md) matched task titles;
two Claude models adjudicated 21 flagged rows under written rules, with three decisions
reviewed by a team member. Thirteen interrupted calls were discarded after a network
interruption. Failed calls count as misses.

## 5. Results & Discussion

Four sessions (P01, P03, P05, P07) have app logs and post-task forms; three have recorded times in both Task 1 conditions. Times and ratings come from the facilitator's recording sheet; the click
logs and questionnaire summary are committed. Saved lists have not been graded.

### 5.1 Task-list preparation

| Participant | Gmail inbox | App inbox | Gmail | App | Time saved | Process satisfaction, Gmail → app |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| P01 | B | A | 9:23 | 2:10 | 7:13 (76.9%) | 2/5 → 5/5 |
| P03 | B | A | 9:44 | 3:53 | 5:51 (60.1%) | 2/5 → 5/5 |
| P05 | A | B | 6:00 | 3:00 | 3:00 (50.0%) | 4/5 → 5/5 |
| P07 | A | B | Missing | 3:57 (marks: about 8:35) | N/A | 2/5 → missing |

Facilitator times are the primary measure: P01 saved 7:13, P03 5:51 and P05 3:00. Satisfaction rose +3, +3 and +1, respectively. Click logs record interaction events, not the facilitator's Task 1 start and stop marks. P05's log spans 4:32 from first suggestion opened to last task added, with a hidden-tab interval during which Scan was explained; P01's log includes a later action at 3:59 on a suggestion left pending by choice; P07's 3:57 has no matching log interval. These discrepancies do not replace the sheet times. P07's Gmail time is missing. List precision, recall and F1 remain unscored.

### 5.2 Questionnaire and follow-up tasks

Four questionnaire respondents had UMUX-Lite item means of 6.5 (two responses) and
7 (two responses), giving a group mean and median of 6.75/7. All four gave 5/5
overall app satisfaction and selected “Agree” on the separate organization/cognitive-load item.
Both charts use the [de-identified score summary](study_materials/results/questionnaire-summary-2026-12-04.json).


![UMUX-Lite item means by respondent](figures/umux-lite.svg)

![Distribution of post-task ratings](figures/likert.svg)

The study team confirms that all four participants completed each follow-up task:
4/4 for Tasks 2, 3, 4 and 5. This count comes from team confirmation; the
recording sheet supplies observations, and click logs do not independently verify every
final app state. Notes record friction: P01 looked for edits in Active and struggled to find Create
Task; P03 changed the Calendar time manually; P05 needed an explanation of Scan and
some task details still need verification; P07 needed a subject reminder, encountered
a disabled Calendar Save button, and saw a reopened item return to Suggestions.
The sheet does not consistently distinguish independent success from success with help;
log omissions alone cannot establish failure. Themes are in §5.5.

### 5.3 Interpretation

All three participants with recorded Task 1 times were faster and rated the app higher in the app round. The team reports 4/4 completion on each follow-up task, with guidance or friction noted (§5.2). Different inboxes, Gmail-first order and unscored list accuracy prevent a causal or quality claim. The recording sheet supplies Task 1 timings; click logs provide context rather than equivalent start and stop times.

### 5.4 Ablation benchmark

All 225 reported calls ran on December 4 (UTC); each variant has 45 runs and 45 expected tasks.

| Variant | Failed calls | Precision | Recall | F1 | Deadline accuracy | Median latency | Tokens per email | Est. cost per email |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline (3.8 Flash, LOW) | 0 | 1.00 | 1.00 | 1.00 | 42/45 | 5.8 s | 3,077 | $0.0032 |
| Few-shot examples | 0 | 1.00 | 1.00 | 1.00 | 42/45 | 5.7 s | 3,919 | $0.0035 |
| Message only | 2 | 1.00 | 0.96 | 0.98 | 39/43 | 6.1 s | 3,083 | $0.0033 |
| MEDIUM thinking | 2 | 1.00 | 0.96 | 0.98 | 40/43 | 13.7 s | 4,286 | $0.0074 |
| gemini-3.6-flash | 0 | 1.00 | 1.00 | 1.00 | 42/45 | 2.9 s | 3,066 | $0.0036 |

*Adjudicated; deadline accuracy over matched tasks; latency, tokens and cost over successful
calls (the chart script computes cost for the two variants with failures, which the result files leave blank; the adjudication file's medians include failed calls); owner accuracy 100% throughout. Data: [results](study_materials/results/benchmark/set1-2026-12-04.json),
[adjudication](study_materials/results/benchmark/set1-2026-12-04-adjudication.json).*

![Median latency by variant](figures/ablation-latency.svg)

![Estimated cost per email by variant](figures/ablation-cost.svg)

All four misses are failed calls, which latency marks as two network drops (message-only) and two timeouts
(MEDIUM thinking, case H06). MEDIUM thinking also more than doubled latency and cost; gemini-3.6-flash was
fastest; few-shot examples added about 840 tokens per email for no gain. The remaining errors
were deadlines, mostly one conditional case (H13) given its checkpoint date as a deadline. The
set is too easy to separate the variants on accuracy; they differ in latency and cost.

### 5.5 Qualitative themes

Sixteen open answers were coded into five overlapping
[themes](analysis/themes.md) using a [codebook](study_materials/codebook.md).
Counts are participants; coding was AI-assisted and awaits human review.

| Theme | Participants |
| --- | ---: |
| Perceived usefulness and reduced organizational effort | 4/4 |
| Verification and confidence in system state | 4/4 |
| Discoverability and guidance friction | 4/4 |
| Timing, deadline and calendar-update concerns | 3/4 |
| Requests for workflow improvements | 3/4 |

- **Usefulness.** P01 expected less effort reviewing emails; notes record P01 liking that tasks were consolidated and P03 valuing easy undo.
- **Verification.** P03 checked that a Calendar change saved, while P05 was certain other
  changes had saved. In the notes, P03 and P07 opened source emails to verify tasks, and P07
  found the Save change button disabled after a Calendar change.
- **Discoverability.** P05 was confused by Scan, and P03 had overlooked Passive communication.
  Notes add P05 struggling to find Create Task, P01 unsure what an unlabeled checkbox did, and
  P03 searching pending replies before Passive.
- **Timing.** P07 wanted ambiguous deadlines made clear; after approving a date change, P03
  moved the Calendar event by hand.
- **Requests.** P01 asked for updates on both Active and Suggestions, P03 for approved direct
  Calendar edits, and P05 for an export of unfinished tasks.

P01 would reply to a quick request rather than track it, suggesting an in-place
"done" action. P07 found new-email waiting slow; a reopened task went to Suggestions.

## 6. Limitations & Ethics

### 6.1 Study design

This informal class study had no IRB review. Participants read the consent form, which uses participant IDs and makes the click log, screen recording and exploration separate opt-ins, and, the team reports, agreed verbally; collecting no signatures departs from the form.

With four sessions and three recorded timing pairs (§5), against five to eight planned, this
convenience sample is too small for causal or
population claims and may not represent people with heavier email loads or less technical
experience. Order may also be confounded with condition (§4.2). P05 reported using InboxToTask in daily studies (form answer and facilitator note), which may favor the app in that pair. The themes (§5.5) rest on short self-reports and notes, coded provisionally with AI assistance and not yet reviewed by human coders.

Follow-up completion counts rely on team confirmation; the sheet and click logs do not independently verify every final state or consistently distinguish assisted success.

Participants work only in fictional inboxes of 15 starting emails each and never connect their own
Gmail. This protects privacy but does not test the volume, noise or personal content of
a real inbox.

Each session starts from the same saved suggestions (§4.2), but automatic checks stay on and the
model runs with default sampling, so suggestions for the reply sent during Task 2 can differ
between participants. The AI-only baseline uses one recorded scan per inbox, which may not show
the model's full range of errors.

The benchmark (§4.8) is small and easy, has no thread context, and 18 of its 21 adjudications had no human review.

### 6.2 Privacy and data handling

Connecting grants identity and read-only Gmail access (§3.5). Read-only Gmail is a restricted
scope that needs Google verification and a security assessment before public use.

No step removes personal information before Gemini (§3.10), and no provider data terms
are recorded. The database stores no full bodies, but keeps sender, subject, a summary
up to 500 characters and evidence excerpts up to 600 characters as plain text. Excerpts
are hidden after 30 days, not deleted; cleanup is off by default. The in-app
[disclosure](<../../Checkpoint 3/app/web/src/scanConsent.ts>) reflects this. De-identified
study logs remain public until grading and will be removed within 30 days afterward,
although git history retains them.

### 6.3 Model safety

The design guards against prompt injection and hallucination; the study tests them only through
an injection email in each inbox and the snapshot scoring (§4.2, §4.4). The prompt marks email
text as untrusted data, the request declares no tools, and the backend rejects evidence quotes
not found in the email and unsupported follow-ups (§3.4). These checks confirm that a quote
exists, not that the model read it correctly. A real quote paired with a wrong deadline or owner
passes, and the user's approval is the last check (§3.6).

### 6.4 Features not built

Checks run only while the app is open (§3.7). Users can disconnect Google and delete
individual scanned emails, but in-app account deletion and data export are absent.

## 7. Conclusion

InboxToTask keeps a person between the model and the task list. The model only suggests;
backend code checks its output and quotes, and only the user's approval creates a task or a
Calendar event (§3.3, §3.4, §3.6). In all three recorded timing pairs, the app round was faster and process satisfaction was higher (§5). Whether the combined workflow produces a more accurate list,
and all four participants reportedly completed Tasks 2–5. Whether the combined workflow produces a more accurate list,
and whether people correct model mistakes, remains unmeasured with the available final lists
and snapshots. On the fictional benchmark, every successful call found every expected task, and
MEDIUM thinking added latency, cost and the only timeouts (§5.4).

The design has known gaps. The checks confirm that a quote exists, not that its deadline or
owner is right (§6.3). No step removes personal information before the model (§3.10).
Future work includes faster, parallel scans; masking personal details before Gemini;
easier in-place completion and Passive-to-task conversion; harder benchmarks with
thread context; closed-app scanning; account deletion; and Google verification.

## References

Azarbonyad, H., Sim, R., & White, R. W. (2019). Domain adaptation for commitment detection in
email. In *Proceedings of the Twelfth ACM International Conference on Web Search and Data
Mining* (pp. 672–680). Association for Computing Machinery. https://doi.org/10.1145/3289600.3290984

Bellotti, V., Ducheneaut, N., Howard, M., & Smith, I. (2003). Taking email to task: The design
and evaluation of a task management centered email tool. In *Proceedings of the SIGCHI Conference on Human Factors in Computing
Systems* (pp. 345–352). Association for Computing Machinery.
https://doi.org/10.1145/642611.642672

Faulring, A., Myers, B., Mohnkern, K., Schmerl, B., Steinfeld, A., Zimmerman, J., Smailagic, A.,
Hansen, J., & Siewiorek, D. (2010). Agent-assisted task management that reduces email overload.
In *Proceedings of the 15th International Conference on Intelligent User Interfaces* (pp. 61–70).
Association for Computing Machinery. https://doi.org/10.1145/1719970.1719980

Geninatti Cossatin, A., Ferrero, F., Ardissono, L., & Mauro, N. (2026). The autonomy equation:
How agentic AI reshapes trust and workload in routine productivity applications. *Information
Processing & Management, 63*(5), Article 104681. https://doi.org/10.1016/j.ipm.2026.104681

Kern, M., Ohly, S., Ďuranová, L., & Friedrichs, J. (2024). Drowning in emails: Investigating
email classes and work stressors as antecedents of high email load and implications for
well-being. *Frontiers in Psychology, 15*, Article 1439070.
https://doi.org/10.3389/fpsyg.2024.1439070

Lewis, J. R., Utesch, B. S., & Maher, D. E. (2013). UMUX-LITE: When there's no time for the SUS.
In *Proceedings of the SIGCHI Conference on Human Factors in Computing Systems* (pp. 2099–2102).
Association for Computing Machinery. https://doi.org/10.1145/2470654.2481287

Mitchell, M., Ghosh, A., & Passi, S. (2026). *AI agents push humans out of the loop*
(arXiv:2608.23642). arXiv. https://doi.org/10.48550/arXiv.2608.23642

Mukherjee, S., Mukherjee, S., Hasegawa, M., Hassan Awadallah, A., & White, R. (2020). Smart
To-Do: Automatic generation of To-Do items from emails. In *Proceedings of the 58th Annual
Meeting of the Association for Computational Linguistics* (pp. 8680–8689). Association for
Computational Linguistics. https://doi.org/10.18653/v1/2020.acl-main.767

Nielsen, J., & Landauer, T. K. (1993). A mathematical model of the finding of usability problems.
In *Proceedings of the INTERACT '93 and CHI '93 Conference on Human Factors in Computing Systems* (pp. 206–213). Association for Computing Machinery. https://doi.org/10.1145/169059.169166

Whittaker, S., & Sidner, C. (1996). Email overload: Exploring personal information management
of email. In *Proceedings of the SIGCHI Conference on Human Factors in Computing Systems* (pp. 276–283).
Association for Computing Machinery. https://doi.org/10.1145/238386.238530

## Appendices

### Appendix A. Extraction prompt and model settings

The complete [system prompt](<../../Checkpoint 3/app/prompts/extraction.system.txt>) and [model settings](<../../Checkpoint 3/app/prompts/model-settings.json>) are versioned with the application; the [output schema](<../../Checkpoint 3/app/prompts/extraction.schema.mjs>) and [Gemini adapter](<../../Checkpoint 3/app/pipeline/gemini.mjs>) specify the request and response contract. The prompt treats email and quoted instructions as untrusted data, distinguishes the inbox owner’s tasks from others’ commitments, preserves conditional and ambiguous dates, and requires a verbatim evidence quote for each suggested action. Settings are given in §3.1; default sampling applies.

### Appendix B. Consent form

The consent form is in [study_materials/consent.md](study_materials/consent.md).

### Appendix C. Task prompts

The task prompts are in [study_materials/task_prompts.md](study_materials/task_prompts.md);
session order is in the [facilitator script](study_materials/task_script.md) and
[protocol](study_materials/protocol.md).

### Appendix D. Questionnaires

The session questionnaires and the post-task form, transcribed from the Google Form, are in
[study_materials/questionnaires.md](study_materials/questionnaires.md).

### Appendix E. Interview guide

The interim interview guide is in [study_materials/interview_guide.md](study_materials/interview_guide.md).

### Appendix F. Codebook

The provisional codebook is in [study_materials/codebook.md](study_materials/codebook.md); themes and response-level coding are in [analysis/themes.md](analysis/themes.md) and [analysis/second_coder_analysis.md](analysis/second_coder_analysis.md).
