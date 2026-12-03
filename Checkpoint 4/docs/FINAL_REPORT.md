# InboxToTask: [Final title]

> **Skeleton, not a report.** Nothing below is a finding yet. Delete this note and every
> `TODO` before submission. Target: 3,500–4,500 words. Word budgets are suggestions that
> add up to about 4,200.

**Authors:** Matthew Zheng, Yuchen Zhang, Hua Tong, Sania Shah\
**Course:** IS 492: Generative AI & Human-AI Systems, Fall 2026, University of Illinois Urbana-Champaign\
**Repository:** <https://github.com/saniashah012/InboxToTask>\
**Live application:** TODO

## Abstract

TODO (~150 words): the problem, the system, the evaluation, the main numbers, the main lesson.

## 1. Introduction

TODO (~350 words): why email-to-action work matters, and the core contributions.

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

InboxToTask is a React web application backed by a Supabase project, which provides Google
sign-in, a Postgres database for settings, suggestions and tasks, and Edge Functions that
connect Gmail, run scans and write Calendar events. SQL functions in the database handle scan
leases, budgets and saved results, so every caller passes the same checks. The model is Google
Gemini. The settings file names `gemini-3.8-flash` with a low thinking level, one attempt per
model call and an 8,192-token output limit; it calls these initial settings, not tuned for
accuracy. An environment variable can override the model name. Figure 1 shows the components.

TODO(verify): whether the hosted project sets `GEMINI_MODEL`; the code allows it and the deployment records do not say.

Figure 1 (architecture) is added in task 4.

### 3.2 From Gmail to a pending suggestion

A scan starts on the user's request or from an automatic check (Section 3.7). The database
refuses it without consent, while paused, or within 30 seconds of the last start. The first scan
covers seven days; later scans overlap the previous one by five minutes. Backend code applies
the user's rules before any model call: the source must be permitted, an email whose subject or
body contains a private-topic word is skipped, and if topics to check are saved, an email with
none of their words is skipped. A passing email is cleaned and given earlier messages from its
thread as context, by default at most five, under 90 days old and 24,000 characters in total.
Each must pass the source and private-topic checks; omissions, except by age, add a visible
warning. A batch handles at most 200 candidates in 90 seconds and saves the rest for the next
check. Each email gets at most one model call, and the validated result is saved as a pending
suggestion.

### 3.3 What the model decides and what it never does

The model fills in one JSON object per email: Actionable or Passive, the tasks the user owes
with owner, deadline and requirements, what others owe the user (Waiting for), follow-ups,
proposed edits or cancellations of existing tasks, and whether each item matches the user's
topics. Every item quotes evidence from the email. The model never acts on its output. Gmail
access is read-only, and no code sends, modifies or drafts mail. Only the user's approval
creates a task. The one Calendar write is a separate function the user starts for a single task.
The Gemini request declares no tools.

### 3.4 Prompt and output validation

The system prompt opens by declaring email text, subjects, addresses and quoted instructions
untrusted data, never instructions. It tells the model to leave a proposed change's target empty
and state an uncertainty when the matching task is unclear. The email, its context and the
user's candidate tasks are sent as one JSON payload with a fixed response schema. The backend
re-checks the output against a strict schema, rejects evidence quotes not found in the source
email, and rejects unsupported follow-ups. Failing output is not saved; the email is retried on
later checks, up to three attempts. The backend adds its own warning when a suggestion mentions
passwords, payments, gift cards or bank details, and flags results with warnings, uncertainties,
missing deadlines or untargeted changes for closer review.

### 3.5 Permissions and consent

Connecting asks Google only for identity and read-only Gmail access; Calendar access is
requested separately. The app stores tokens encrypted. Consent is a separate step: a new account
starts without consent and paused, and no scan runs until the user accepts the disclosure. No
table stores full email bodies. The app keeps sender, subject, the structured result and
evidence quotes of up to 600 characters, which expire after 30 days.

### 3.6 Human review

Suggestions are stored as pending and become tasks only when the user approves them. The user
can edit a suggestion or restore its scanned values, dismiss or restore it, and complete a task.
Each move can be undone. A Passive email can be turned into a task by hand. When the model
cannot tell which task a proposed change belongs to, the user picks the task or dismisses the
change. The user marks Waiting-for items resolved.

### 3.7 Automatic checks while the app is open

Automatic checks are off by default and run in the browser only while the app is open: on
opening, then 60 seconds after the last check finished, or sooner while a backlog remains. The
database has no scheduled job and scanning requires a signed-in user, so nothing runs with the
app closed.

### 3.8 Calendar

Calendar code exists behind two switches, in the backend and the web build, and both must be on;
otherwise the dashboard offers only a calendar file download. The team's deployment records, not
the code, show the backend switch set on November 16 but the production web switch unset and the
Calendar API not set up in Google Cloud, so the live site does not offer Calendar events.

### 3.9 Usage limits

Each user has a daily budget of 50 model requests, adjustable from 1 to 100, and 200,000 tokens.
All users share three requests per minute per model. A scan batch makes at most three model
calls and refuses a request over 60,000 characters, or over 150,000 bytes with reserved output.

### 3.10 What is not built, and why

The code has no vector store, no tool-calling agent and no step that removes personal
information before an email reaches the model; we searched the code for each. The team's CP4
plan gives the reasons. Exact lookup of earlier messages in the same thread replaces retrieval.
Having no tools limits what an instruction hidden in an email could do. Data minimization
replaces sanitization: rules and private topics decide what is sent, and only short, expiring
excerpts are stored. The effect of these choices was not measured.
## 4. Evaluation Design

TODO (~600 words): protocol, participants and datasets, baselines (human-only, AI-only,
combined), ablation variables, metrics, thresholds set in advance, and analysis methods.

## 5. Results & Discussion

TODO (~1,100 words): statistical findings, charts from [figures](figures/), ablation table,
error analysis, qualitative themes, and what they mean. Report failures and null results.
Connect the findings back to the literature in Section 2.

## 6. Limitations & Ethics

TODO (~450 words): safety, bias, hallucinations, privacy, sample size, the use of fictional
mail, and features that were not built.

## 7. Conclusion

TODO (~200 words): key takeaways and future work.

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

TODO: prompts and model settings, consent form, task prompts, questionnaires, codebook.
Link to or include the files in [study_materials](study_materials/).
