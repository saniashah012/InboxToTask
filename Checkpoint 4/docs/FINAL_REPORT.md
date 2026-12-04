# InboxToTask: Human-Reviewed Extraction of Tasks from Email with a Large Language Model

**Authors:** Matthew Zheng, Yuchen Zhang, Hua Tong, Sania Shah\
**Course:** IS 492: Generative AI & Human-AI Systems, Fall 2026, University of Illinois Urbana-Champaign\
**Repository:** <https://github.com/saniashah012/InboxToTask>\
**Live application:** <https://inboxtotask-web.vercel.app>

## Abstract

Requests, promises and deadlines arrive by email mixed in with everything else, and the reader
has to find them and decide whose they are. InboxToTask is a web application that reads a
user's filtered Gmail messages with a large language model (Gemini) and suggests tasks with an
owner, a deadline and an evidence quote. Each suggestion stays pending until the user accepts
it, and backend checks reject quotes that are not in the email. An optional Calendar step writes
one event only when the user confirms it. We designed a within-subject usability study with two
matched fictional inboxes. It compares task lists made by hand in Gmail with lists made by
reviewing InboxToTask's suggestions, and scores the model's unreviewed suggestions as an AI-only
baseline. By December 4, four participants had session records and all four had submitted the post-task
questionnaire. In the three paired time records, the app round was faster by a median 5:51
(60.1% within participant); paired process satisfaction improved by a median three points on
the 1–5 scale. P01's log shows only eight Active tasks after its app round. Four questionnaire
respondents averaged 6.75/7 on the protocol's UMUX-Lite items. Final list accuracy and verified Calendar
outcomes remain unavailable.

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
2. A counterbalanced study using matched fictional inboxes and an unreviewed AI baseline (§4).
3. An answer-key evaluation harness; it prepares inputs offline, while scoring model output
   requires a live run. Tests use fake Gmail and Google responses.

Section 5 reports the available study findings and outstanding outcome checks.

## 2. Related Work

InboxToTask draws on three lines of work: email overload, task-centred email tools and
commitment detection, and human oversight of AI agents.

### 2.1 Email overload and personal information management

Whittaker and Sidner (1996) introduced the term "email overload" for the use of email for
functions it was not designed for, such as task management and personal archiving. In their
study of 20 users' mailboxes and interviews, inboxes held outstanding tasks, partly read
documents and ongoing conversations, and users' attempts to file messages often failed, so
important messages were overlooked. Kern et al. (2024) studied the consequences in two surveys
with 444 and 257 participants. High email load predicted later strain even when time pressure
and interruptions were controlled for. In their second study, the number of
communication-related emails received contributed to high email load, while the number of
task-related emails did not. These studies frame the problem InboxToTask addresses: obligations
arrive mixed with other mail, and the reader has to find them. InboxToTask does not try to
reduce email load in general, only to find and record the tasks that email contains.

### 2.2 Task-centred email tools and commitment detection

Bellotti et al. (2003) built Taskmaster, which recast the email client as a task manager. A
two-week study with users' live email suggested that this task-centred design could help
overloaded users, but users still identified the tasks themselves.
Faulring et al. (2010) went further with RADAR, a multiagent system whose Email Classifier
learned to find tasks in email and listed them in a to-do interface. In an email overload test, novice users
assisted by RADAR scored 37% better overall and made a quarter as many errors. Later work
treated extraction as a language-processing problem. Azarbonyad et al. (2019) showed that
commitments such as a promise to send a report can be detected reliably when a model is
trained and tested on the same email corpus, but performance drops on a different corpus.
Transfer learning reduced this domain bias. Mukherjee et al. (2020) defined the task of
generating to-do items from email: their system first detects a commitment sentence, then
generates the item from that sentence and its context. It performed on par with human
judgments on several metrics. InboxToTask follows these systems' task-centred approach but
uses a general-purpose large language model guided by instructions, not a model trained on
one corpus. Whether this avoids the domain problem Azarbonyad et al.
describe remains open; our evaluation, on fictional study inboxes, tests it only in part.

### 2.3 Human oversight and autonomy of AI agents

Geninatti Cossatin et al. (2026) compared a manual baseline with two agentic systems in a study
with 230 participants. The medium-autonomy system drafted actions for users to confirm, and the
high-autonomy system carried out low-stakes actions on its own. Both agentic systems raised
productivity and reduced workload compared with the baseline, and they received equal or
slightly higher trust. The medium-autonomy system best balanced productivity gains with users'
preference for control. Mitchell et al. (2026) argue in a position paper that a human in the
loop does not guarantee effective oversight. Current agent designs make oversight hard, and
extended use of automation can erode the skills that overseers rely on. They call for design
features that support overseers' critical judgement. In these terms InboxToTask has medium
autonomy: the model suggests tasks, each suggestion is stored as pending, and it becomes a task
only when the user accepts it, with or without edits. The model takes no action on its own.
Following Mitchell et al., we do not assume that this review is effective, so the evaluation
compares human-only, AI-only and hybrid conditions.

## 3. Methodology

### 3.1 Architecture

InboxToTask is a React app with Supabase sign-in, storage and Edge Functions for Gmail scans
and Calendar writes. Database functions enforce scan leases and budgets. Initial Gemini
settings name `gemini-3.8-flash`, low thinking, one attempt and an 8,192-token output limit;
an environment override makes the hosted model name unconfirmed.

The flow is Gmail → filtering → Gemini → validation → pending suggestion → user-approved task,
with a separate, confirmed Calendar action.

### 3.2 From Gmail to a pending suggestion

A requested or automatic scan requires consent and an unpaused account. The first covers
seven days; later scans overlap by five minutes. Before a model call, backend rules require a
permitted source and exclude private topics and messages missing required topic words.
Earlier thread messages may provide context only after the same checks. Batches handle at
most 200 candidates in 90 seconds; validated results become pending suggestions.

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
All users share three requests per minute per model. A scan batch makes at most three model
calls and refuses a request over 60,000 characters, or over 150,000 bytes with reserved output.

### 3.10 What is not built, and why

The code has no vector store, no tool-calling agent and no step that removes personal
information before an email reaches the model; we searched the code for each. The team's CP4
plan gives the reasons. Exact lookup of earlier thread messages replaces retrieval.
Having no tools limits what an instruction hidden in an email could do. Data minimization
replaces sanitization: rules and private topics decide what is sent, and only sender, subject, the structured result and short excerpts are stored. The effect of these choices was not measured.
## 4. Evaluation Design

### 4.1 Research questions

The study asks three questions from the team's CP4 plan. Does the combined workflow find tasks
more accurately or faster than working by hand, and how does it compare with unreviewed AI
output? Do people catch the model's mistakes, or do they over-trust it? Do people understand
what the system can access? Trust is asked about in the interview, but no study item yet asks
what the system can access.

### 4.2 Design and conditions

This is a small comparative usability study with a within-subject design. Each participant
completes two conditions, each with a different one of two matched fictional inboxes, A and B.
An eight-row assignment table crosses condition order with inbox, so each of the four
combinations appears twice. The [study protocol](study_materials/protocol.md) gives the full
procedure.

In the human-only condition, the participant reads the inbox in Gmail and dictates each action.
The facilitator types exactly what is dictated into a log with the action, owner, due date and
any condition, and the participant corrects it. In the combined condition, the participant
reviews suggestions in the hosted InboxToTask app, and the saved Active tasks are the final
list. Financial mail is out of scope in both: InboxToTask excludes it through setup, and Gmail
participants are told to leave it out.

AI-only is a scored baseline rather than a participant condition. The team recorded each
inbox's starting suggestions once, from its first scan on December 2. Every session is reset to
that saved state rather than scanned again, so no per-session snapshot is taken. This record, the
model's unreviewed output, is scored once per inbox against the answer key with the same rules
as the final lists. No errors are planted or corrected.

### 4.3 Participants

The protocol planned to recruit five to eight college students from outside the team; consent
requires participants to be 18 or older. The available December 3 recording sheet has four
participant session rows (P01, P03, P05 and P07), and the post-task form has four responses
(P01, P03, P05 and P07). No scored data are recorded for the other planned IDs.

### 4.4 Tasks and answer keys

Participants prepare a task list (Task 1) in both conditions. Tasks 2 to 5 follow it in
InboxToTask only: handling a reply that changes a deadline, adding a meeting to Calendar and
rescheduling it, marking a task done and bringing it back, and turning an informational email
into a task with a requested date. Task 3 uses Calendar on the live site (§3.8); if Calendar is
unavailable, both Calendar activities are skipped and recorded as N/A. The inboxes include hard cases such as an ambiguous date, a
conditional action, two actions in one email, someone else's promise and a prompt injection.
Each answer key lists nine participant actions. The protocol requires the keys and matching
rules to be locked before scored sessions. The fictional inboxes were re-sent with December dates
for the later sessions. Graders must compare each list with the email version actually visible
during that round and keep the later deadline and meeting-change replies distinct from the
re-sent starting packet. The facilitator reports nine app suggestions moved to Active, but
P01's log shows eight after its round. Counts do not establish field correctness.

### 4.5 Metrics and scoring

Final actions are matched to the key by meaning and owner, and each gold action matches once.
Extra and duplicate rows are false positives, and missed actions are false negatives. From these
we compute precision, recall and F1 on the final saved list. Owner, due date and condition are
scored separately for matched actions; a stale date after a change is a deadline error. Time
runs from "Begin" to completion, stop or timeout. Corrections count once per changed field or
decision, and source checks once per deliberate verification. Each error in the starting
snapshot is coded as caught, accepted or unresolved. Tasks 2 to 5 are coded as independent
success, success with help, unsuccessful, or not applicable. Questionnaires collect a 1–5
satisfaction rating after each Task 1, two exploratory 1–7 items on organization and mental
effort, and UMUX-Lite once for InboxToTask. A post-task form repeats UMUX-Lite and an overall
satisfaction rating and adds four optional open questions (Appendix D). This study did not
administer the ten SUS questions, so a SUS score cannot be calculated.

### 4.6 Analysis plan

For each participant we compute paired differences between conditions in coverage, extras,
deadline accuracy, satisfaction and time, and report group medians with the individual
differences, ties and timeouts. Faster time counts as better only alongside accuracy. Wilcoxon
signed-rank tests on the paired scores were planned as exploratory, with an effect size
reported. The currently available three complete time and satisfaction pairs support only
descriptive comparisons; no significance test is reported. Even a completed five-to-eight-person
sample would be evidence from a small study, not proof. Two teammates will code the interviews for trust, usefulness and friction, then
reconcile their codes.

### 4.7 Pilot

The in-class sessions are the pilot and are excluded from scored results.

### 4.8 Ablation benchmark

A small offline benchmark supplements the study. It measures the extraction pipeline on
labeled fictional emails, not participant performance, and does not use the study inboxes. The
dataset is 15 held-out cases written for evaluation and not used for prompt tuning
([set 1](<../../Checkpoint 3/tests/fixtures/issue-73-set1/>)). Each case's answer key lists
the expected category, tasks, owner, deadline and, where relevant, a condition. A planned
second held-out set was not run.

Five variants change one setting at a time from the configured pipeline (§3.4): the current
prompt and settings (baseline); the same prompt with five of the stored few-shot examples
appended; the current message only, with thread context removed; MEDIUM rather than LOW
thinking; and gemini-3.6-flash rather than gemini-3.8-flash. Each variant ran three times on all
15 cases through the same validation code as the app, with one model attempt per call, for 225
planned calls. None of the 15 cases has earlier thread messages, so the message-only variant
received the same input as the baseline and this benchmark cannot measure a thread-context
effect.

The [benchmark command](study_materials/benchmark/README.md) first matches predicted tasks to
the key automatically, by title-word similarity. That match is provisional: a correct task worded
differently, or with its condition moved out of the title, can be counted as one miss and one
extra. Every flagged or unmatched row was therefore adjudicated against the email and the key by
the rules of §4.5, without changing the key. Flagged rows were first adjudicated by an AI model
(Claude Opus 5.5) under written rules and re-checked by a second model (Claude Fable 5.2). A team
member reviewed and approved the three decisions that required judgment; the other 18 applied
the same rules (a reworded task
or a moved condition is still a match, dates must equal the key, and a failed call misses every
expected task) and were not reviewed one by one. From the adjudicated matches we report
precision, recall and F1, owner and deadline accuracy for matched tasks, failed calls, median
latency, tokens, and estimated cost per email and per matched task. Costs are estimates at the
provider's standard paid-tier prices on December 3, 2026, not invoices. A failed call counts its
expected tasks as missed.

The first three variants ran serially with a 20-second gap between calls. After a pause in
network access, the remaining two variants ran as six parallel batches, one per variant and
run, with the same settings and spacing within each batch; 13 calls from the interrupted serial
run were discarded and are not reported.

## 5. Results & Discussion

The December 3 records include four sessions, three complete paired Task 1 times
and ratings, four post-task forms received by December 4, and app logs for P01, P03, P05
and P07. The complete saved lists and starting-suggestion snapshots have not been graded.

### 5.1 Task-list preparation

| Participant | Gmail inbox | App inbox | Gmail | App | Time saved | Process satisfaction, Gmail → app |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| P01 | B | A | 9:23 | 2:10 | 7:13 (76.9%) | 2/5 → 5/5 |
| P03 | B | A | 9:44 | 3:53 | 5:51 (60.1%) | 2/5 → 5/5 |
| P05 | A | B | 6:00 | 3:00 | 3:00 (50.0%) | 4/5 → 5/5 |
| P07 | A | B | Missing | 3:57 | N/A | 2/5 → missing |

All three paired time records favored the app. Among those pairs, median Gmail time was 9:23,
median app time 3:00, and median **paired** saving 5:51 (60.1%). The paired
satisfaction gains were +3, +3 and +1 points (median +3). P07's app round took 3:57;
without a Gmail time, it has no paired saving. P01's log shows eight Active tasks after its
app round, with one starting suggestion still pending. Its 2:10 time therefore does not
represent a completed nine-task list. The other logs support nine moves, but counts do not
establish correct actions, deadlines or conditions. P03's photographed Gmail list includes an
informational gallery item and requires two-grader action and field adjudication against
the emails visible during that round. Final precision, recall, F1, deadline accuracy
and paired list-accuracy scores remain unavailable.

### 5.2 Questionnaire and follow-up tasks

Four questionnaire respondents had UMUX-Lite item means of 6.5 (two responses) and
7 (two responses), giving a group mean and median of 6.75/7. All four gave 5/5
overall app satisfaction and selected “Agree” on the separate organization/cognitive-load item.
The [UMUX-Lite chart](figures/umux-lite.svg) and [rating distribution](figures/likert.svg)
use the [de-identified score summary](study_materials/results/questionnaire-summary-2026-12-04.json).
Paired organization and mental-effort ratings were not present in the available records. SUS was not administered and cannot be scored.

P01's log shows approval of a proposed storyboard deadline edit; its saved value needs
checking. The sheet reports 0:45 for this activity. P05's deadline update took 0:56,
Calendar add 1:54 and Calendar
update in 0:53; marked click-log intervals corroborate those times. P03 checked
the source and approved a deadline edit in 1:03, but the saved deadline and duplicate
state need verification. P07's 8:17 deadline row does not separate system waiting
from handling. P01 clicked Add to Google Calendar and later saw Manage event; its log
does not verify the saved event time. P01 inspected a later meeting-change proposal without
approving it. P03's Calendar add was not checked in Google Calendar; P07 encountered
a disabled Save control. A verified Calendar success rate is unavailable.

P03 and P05 completed and reopened a task (0:22/0:12 and 0:31/0:36,
respectively). P07's reopening put the task in Suggestions rather than Active and
did not meet that goal. P01 clicked Complete, but its log does not show reopening the task.
For Task 5, P03 converted the assigned informational
email into an Active task, with saved fields unverified. P05 converted a different
Passive message from the assigned source; P07's log shows no requested conversion.
Form answers and notes describe difficulty finding Passive communication or Create
Task, understanding Scan, locating updates across Active and Suggestions, and confirming saved changes. These are paraphrased
observations, not reconciled interview themes.

### 5.3 Interpretation

The pairs suggest faster preparation and higher satisfaction. List quality remains unanswered
until graders score the saved lists and suggestions against the December emails shown. The
AI-only baseline has no scored output, so model accuracy on the study inboxes cannot be
reported. The separate benchmark (§5.4) measures the pipeline only on 15 fictional held-out
emails. Final-state checks and qualitative coding remain pending.

### 5.4 Ablation benchmark

All 225 planned calls were made on December 4 (§4.8). The table gives the adjudicated results;
each variant has 45 email runs (15 cases × 3) and 45 expected tasks.

| Variant | Failed calls | Precision | Recall | F1 | Deadline accuracy | Median latency | Tokens per email | Est. cost per email |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline (3.8 Flash, LOW) | 0 | 1.00 | 1.00 | 1.00 | 42/45 | 5.8 s | 3,077 | $0.0032 |
| Few-shot examples | 0 | 1.00 | 1.00 | 1.00 | 42/45 | 5.7 s | 3,919 | $0.0035 |
| Message only | 2 | 1.00 | 0.96 | 0.98 | 39/43 | 6.1 s | 3,083 | $0.0033 |
| MEDIUM thinking | 2 | 1.00 | 0.96 | 0.98 | 40/43 | 13.7 s | 4,286 | $0.0074 |
| gemini-3.6-flash | 0 | 1.00 | 1.00 | 1.00 | 42/45 | 2.9 s | 3,066 | $0.0036 |

*Adjudicated benchmark results. Deadline accuracy is over matched tasks. Latency,
tokens and cost are over successful calls; cost is an estimate (§4.8). Owner accuracy was 100%
for matched tasks in every variant. Source: [result file](study_materials/results/benchmark/set1-2026-12-04.json)
and its [adjudication record](study_materials/results/benchmark/set1-2026-12-04-adjudication.json).
Charts: [F1](figures/ablation-f1.svg), [latency](figures/ablation-latency.svg) and
[estimated cost](figures/ablation-cost.svg).*

Every successful call found every expected task with the right owner, and no variant added a
task. The four misses are all failed calls. Two message-only calls failed during a network
interruption; they are infrastructure failures, and that variant's input was identical to the
baseline's. Two MEDIUM-thinking calls on the same case (H06) exceeded the pipeline's 60-second
timeout, the only timeouts in the run. MEDIUM thinking also doubled median latency and
estimated cost, with a slowest successful call of 54 seconds. gemini-3.6-flash was the fastest
(median 2.9 s, slowest 3.8 s) at similar accuracy and cost. The few-shot examples added about
840 input tokens per email without a measurable gain.

Before adjudication, automatic title matching gave F1 between 0.91 and 0.96. Nearly all of the
difference came from one conditional case (H13): the model put "if the error persists" in the
condition field rather than the task title, which the word match read as a miss plus an extra.
The remaining errors were deadlines. In 14 of 15 H13 runs the model set November 23 as the
deadline; the key treats that date as a conditional checkpoint with no deadline. One
message-only run read "next Friday" as November 20 instead of November 27 (H06), and one
gemini-3.6-flash run added a November 30 deadline the key does not have (H07).

These results show the configured pipeline handled this small fictional set well and that
MEDIUM thinking costs time and money without a gain here. Accuracy is near the ceiling, so 15
cases cannot separate the variants on accuracy; only latency, tokens and cost differ clearly.
The set has no thread context, so the message-only comparison measures nothing about context.
Three runs per variant show little run-to-run variation but are not a measure of variance.

## 6. Limitations & Ethics

### 6.1 Study design

This informal class study did not go through IRB review; the team used a consent sheet instead.
The sheet identifies participants by an ID rather than a name, makes the click log, screen
recording and exploration separate opt-ins, and keeps signed forms outside the repository.

The protocol planned five to eight college students from outside the team (§4.3). The
available analysis has only four session rows, three complete paired time and satisfaction
records, and four post-task forms (§5). This convenience sample is too small for causal or
population claims and may not represent people with heavier email loads or less technical
experience.

Participants work only in fictional inboxes of about 15 to 20 emails and never connect their own
Gmail. This protects privacy but does not test the volume, noise or personal content of
a real inbox.

Each session starts from the same saved suggestions (§4.2), but automatic checks stay on and the
model runs with default sampling, so suggestions for the reply sent during Task 2 can differ
between participants. The AI-only baseline uses one recorded scan per inbox, which may not show
the model's full range of errors.

The ablation benchmark (§4.8) has 15 fictional cases, no thread context and three runs per
variant, so it cannot separate the variants on accuracy or measure run-to-run variance. AI
adjudication of its rule-based matches may share the reviewing models' blind spots; a person
checked only the three judgment calls.

### 6.2 Privacy and data handling

Connecting grants identity and read-only Gmail access (§3.5). Read-only Gmail is a restricted
scope that needs Google verification and a security assessment before public use. The team's
records state that the app runs in Google's testing mode; the plan lists adding the study
accounts as test users and reassessing verification before anyone else is admitted.

No step removes personal information before an email reaches Gemini (§3.10). The cleaned body
and the sender are sent as they are, and no provider data terms are recorded. The database
stores no full bodies, but it keeps sender, subject, a summary of up to 500 characters and
evidence excerpts of up to 600 characters, all as plain text. After 30 days, excerpts are hidden
from the user, not deleted. Deletion needs a cleanup function that is off unless a deployment
switch is set and a daily schedule is installed by hand; the team's records say cleanup is off
and unscheduled. Until December 3 the in-app disclosure differed from the code: it mentioned only
manual scans, called the 30-day limit expiry, and kept some records "until account deletion",
which the app does not offer. It now names automatic checks, says expired items are deleted only
when cleanup is on, and says an administrator deletes accounts.

### 6.3 Model safety

The design guards against prompt injection and hallucination; the study tests them only through
an injection email in each inbox and the snapshot scoring (§4.2, §4.4). The prompt marks email
text as untrusted data, the request declares no tools, and the backend rejects evidence quotes
not found in the email and unsupported follow-ups (§3.4). These checks confirm that a quote
exists, not that the model read it correctly. A real quote paired with a wrong deadline or owner
passes, and the user's approval is the last check (§3.6).

### 6.4 Features not built

Scanning with the app closed is not built; checks run only in an open browser (§3.7). Users
cannot delete their account or export their data in the app. They can disconnect Google, which
revokes the grant, and delete individual scanned emails. Removing the account itself requires an
administrator.

## 7. Conclusion

InboxToTask keeps a person between the model and the task list. The model only suggests;
backend code checks its output and quotes, and only the user's approval creates a task or a
Calendar event (§3.3, §3.4, §3.6). In the three complete paired sessions, list preparation was faster with the app and process
satisfaction was higher (§5). Whether the combined workflow produces a more accurate list,
and whether people correct model mistakes, remains unmeasured with the available final lists
and snapshots.

The design has known gaps. The checks confirm that a quote exists, not that its deadline or
owner is right (§6.3). No step removes personal information before the model (§3.10).
Scanning with the app closed, account deletion and data export are not built (§6.4). The next evaluation steps are to grade the actual saved lists, verify follow-up final states,
and complete the planned qualitative coding. Those results should guide which gaps to close first.

## References

Azarbonyad, H., Sim, R., & White, R. W. (2019). Domain adaptation for commitment detection in
email. In *Proceedings of the Twelfth ACM International Conference on Web Search and Data
Mining (WSDM '19)* (pp. 672–680). ACM. https://doi.org/10.1145/3289600.3290984

Bellotti, V., Ducheneaut, N., Howard, M., & Smith, I. (2003). Taking email to task: The design
and evaluation of a task management centered email tool. In *CHI '03* (pp. 345–352). ACM.
https://doi.org/10.1145/642611.642672

Faulring, A., Myers, B., Mohnkern, K., Schmerl, B., Steinfeld, A., Zimmerman, J., Smailagic, A.,
Hansen, J., & Siewiorek, D. (2010). Agent-assisted task management that reduces email overload.
In *IUI '10* (pp. 61–70). ACM. https://doi.org/10.1145/1719970.1719980

Geninatti Cossatin, A., Ferrero, F., Ardissono, L., & Mauro, N. (2026). The autonomy equation:
How agentic AI reshapes trust and workload in routine productivity applications. *Information
Processing & Management, 63*(5), Article 104681. https://doi.org/10.1016/j.ipm.2026.104681

Kern, M., Ohly, S., Ďuranová, L., & Friedrichs, J. (2024). Drowning in emails: Investigating
email classes and work stressors as antecedents of high email load and implications for
well-being. *Frontiers in Psychology, 15*, Article 1439070.
https://doi.org/10.3389/fpsyg.2024.1439070

Mitchell, M., Ghosh, A., & Passi, S. (2026). *AI agents push humans out of the loop*
(arXiv:2608.23642). arXiv. https://doi.org/10.48550/arXiv.2608.23642

Mukherjee, S., Mukherjee, S., Hasegawa, M., Hassan Awadallah, A., & White, R. (2020). Smart
To-Do: Automatic generation of To-Do items from emails. In *Proceedings of the 58th Annual
Meeting of the Association for Computational Linguistics* (pp. 8680–8689). Association for
Computational Linguistics. https://doi.org/10.18653/v1/2020.acl-main.767

Whittaker, S., & Sidner, C. (1996). Email overload: Exploring personal information management
of email. In *CHI '96* (pp. 276–283). ACM. https://doi.org/10.1145/238386.238530

## Appendices

### Appendix A. Extraction prompt and model settings

The complete [system prompt](<../../Checkpoint 3/app/prompts/extraction.system.txt>) and [model settings](<../../Checkpoint 3/app/prompts/model-settings.json>) are versioned with the application; the [output schema](<../../Checkpoint 3/app/prompts/extraction.schema.mjs>) and [Gemini adapter](<../../Checkpoint 3/app/pipeline/gemini.mjs>) specify the request and response contract. The prompt treats email and quoted instructions as untrusted data, distinguishes the inbox owner’s tasks from others’ commitments, preserves conditional and ambiguous dates, and requires a verbatim evidence quote for each suggested action. Its current settings name gemini-3.8-flash, low thinking, an 8,192-token output limit, and one attempt per call. Default sampling applies. The hosted model name is unconfirmed because an environment override is possible (§3.1).

### Appendix B. Consent form

The consent form is in [study_materials/consent.md](study_materials/consent.md).

### Appendix C. Task prompts

The five task prompts and session order are in the
[facilitator script](study_materials/task_script.md); the older
[protocol](study_materials/protocol.md) describes four scored tasks.

### Appendix D. Questionnaires

The [protocol](study_materials/protocol.md) gives the satisfaction, organization,
mental-effort and UMUX-Lite items and scoring. The [facilitator script](study_materials/task_script.md)
links the post-task form and specifies when it was administered.

### Appendix E. Interview guide

The interim interview prompts are in the [facilitator script](study_materials/task_script.md).
The final guide is pending (#58).

### Appendix F. Codebook

The interview codebook remains pending (#79); §4.6 states the planned coding approach.
