# InboxToTask — Participant Session Script

**Checkpoint 4 | Issue #59 | Aligned with the Nov 20 [protocol](protocol.md) and the Dec 2 redating (deadlines Dec 7–11, meetings Dec 15 / Dec 16, Task 5 reminder Dec 14). Both study accounts were set up and checked against the answer keys on Dec 2, and setup now stays saved between participants. The full hand reset and the study click log have not been tried with a participant yet; rehearse them in the pilot (#68).**

> **Facilitator note (not read aloud):** Read only the passages labeled **Read aloud** verbatim. All **Facilitator action** text and checklists are for the session runner. Where this script and the protocol disagree, the protocol decides; report the difference. Success criteria, what to record and scoring rules are in the protocol and are not repeated here. Do not commit participant names, email addresses, signed consent, click logs or identifying records to the public repository.

## Before the participant arrives (not read aloud)

**One time, before the first scored session:**

- The redated emails are re-sent Dec 2–3. Before that send, clear the November copies from both study accounts with [resend_cleanup.md](resend_cleanup.md). That cleanup is a one-time step; do not use it between participants (it stops emails being checked again).
- Every scored session must end by **Dec 6**: before the first scenario deadline (Dec 7) and inside the scan's 7-day window from the send.
- Work through the protocol's "Before the first scored participant today" checklist. Its suggested limits apply if the team adopts them (record the adopted values once and use them for everyone): Task 1 eight minutes per condition; Task 2 handling three minutes; Calendar add four minutes; Calendar reschedule three minutes; complete and reopen one minute each; Task 5 three minutes; a two-minute system-wait window from each reply send.
- **Browser profiles.** On the facilitator computer, make one Chrome profile for each study account (profile picture at the top right › **Add**, named "Study A" and "Study B"). In each, sign in to that study account's Google account once and choose to be remembered on this device, so two-step verification is asked only that first time. Use each profile for both Gmail and InboxToTask on its account, and for nothing else. Do not use Guest or Incognito windows: they forget the Google sign-in, so every session would need two-step verification again. Between participants the runner deletes only InboxToTask's site data (see "Reset after the participant"), which clears the app's marks and click log but keeps the Google sign-in.

**Every session:**

- Confirm the participant ID, condition order and inboxes from the protocol's counterbalancing table. Each participant does both conditions on different matched inboxes (A and B). Do not run overlapping sessions on the same study account.
- Confirm the previous participant's reset was completed and logged (see "Reset after the participant" below). Check the starting Gmail inboxes for both conditions: 15 study emails, no R01/R02 or B16/B17 replies, original deadlines and meeting times, no study events in Calendar.
- Confirm the teammate holding the mapped sender accounts is available to send the two replies (Inbox A: R01 and R02; Inbox B: B16 and B17) when signalled. Have the reply texts from the protocol's "Exact facilitator reply scripts" ready.
- **InboxToTask window and click log.** Use the Chrome profile kept for this study account (see "Browser profiles" above). Check that the previous participant's InboxToTask site data was deleted at reset: the app should ask you to sign in. Before anyone signs in, open the study link `<live site>/?study=<ID>&inbox=<A or B>`, using the participant ID from the counterbalancing table and the inbox of the InboxToTask condition (for example `<live site>/?study=P03&inbox=A`). Without the link nothing is logged. Press **F9** each time you say “Begin” and each time you stop a timer; it adds a facilitator mark to the log and shows a brief corner badge, “Task N started” or “Task N ended” with the mark number. If the badge says ended when you meant started, a press was missed or doubled: note the time in the session log. A red “Mark NOT saved” badge means download the log now. Before the first session, check F9 once on the study computer (some laptops need Fn+F9): open `<live site>/?study=P98&inbox=A`, press F9, confirm the badge, then Ctrl+Shift+L, and confirm the file has a “facilitator mark” row; then delete InboxToTask's site data in that profile (see the reset steps). The participant uses only this window for InboxToTask. Only InboxToTask is logged, not the Gmail round.
- **Setup.** Both study accounts were set up and their first check finished on Dec 2, so setup stays saved between participants and nobody waits for the inbox to load. Sign in to the study account and confirm the dashboard opens (not setup) with automatic checks on, 9 suggestions, 5 Passive emails, Active 0 and Completed 0. Compare the suggestions with the saved starting copy (#67). The participant does not choose filters during scored work.
  - If the account opens at setup instead, run setup with exactly these values: permitted sender = the test sender; no categories to check; Financial skipped; no blocked senders, domains or subjects; earlier messages 5 within 90 days, 12000 characters each, 24000 total; consent ticked; automatic checks on. With identical values the next check reuses the earlier results in seconds ("13 reused without a model call", "2 skipped by topic words"). A different value makes the app analyse existing email again.
  - Calendar is connected for both accounts (Gmail and Calendar) and the Add to calendar dialog shows Central Time.
  - The app needs a due date to add any task. 07 and 15 (no usable date in the email) need a date the participant chooses; record it as a planning date, not an email deadline. 05 arrives with the meeting start as its deadline; the email states no separate task deadline.
- Have ready: the approved consent form (#60), a timer, the blank Gmail task log (action, owner, due date/time, conditions), the private data sheet, the questionnaire and this script. Keep answer keys out of the participant's view.

## 1. Welcome and introduction

**Read aloud:**

“Thank you for joining our study. We are evaluating two ways of working with email and organizing tasks. You will try both ways using fictional study emails. We are interested in how the process works for you, not in testing your ability. Some steps may feel easy and others may feel confusing. That is useful feedback for us.”

“Please follow the instructions for each activity. You can ask me to repeat an instruction, but I may not be able to tell you what action to take while you are completing a task.”

## 2. Consent

**Read aloud:**

“Before we begin, please read the study consent information. Participation is voluntary. You may skip a question or stop participating at any time. We will use a participant code in our study records. We will not ask you to connect your personal inbox to the application.”

“Please take your time reading the form. What questions do you have before deciding whether to participate?”

**Facilitator action:** Present the approved consent form from #60 and follow its procedure. Do not proceed without consent. Store the signed form in the team's private consent folder, never in the repository. Assign the study ID after consent.

- [ ] The consent form covers click logging in InboxToTask (time, screen, tabs, dialog, task card, control type and label, window switches; no typed text or input values; email addresses replaced). If it does not, do not use the study link for this session and record that no click log was taken.
- [ ] Any other recording (screen, audio, quotes) is covered by the form.

## 3. Think-aloud instruction

**Read aloud:**

“While you work, please say what you are thinking. For example, you can tell us what you are looking for, what you expect to happen, or why you choose an action. You do not need to explain everything perfectly. If you become quiet, I may remind you to keep talking.”

**Neutral reminder, if needed:** “Could you tell me what you are thinking right now?” or “What would you try next?”

## 4. Session order (not read aloud)

Follow the counterbalancing row; do not always run Gmail first.

- **InboxToTask block:** Task 1 → satisfaction → Tasks 2–5 (Section 6) → UMUX-Lite.
- **Gmail block:** Task 1 → satisfaction.
- After both blocks: remaining questionnaire (Section 7) → interview (Section 8) → optional exploration (Section 9) → closing (Section 10) → reset.

Restart the stopwatch for every scored activity on “Begin”. Stop when the participant finishes, stops trying, or reaches the adopted limit. At a limit, say: “The time for this activity is over. Thank you.” Use the same Task 1 limit for both conditions.

## 5. Task 1 — Prepare an email task list

### Gmail condition

**Read aloud:**

“Imagine you’re catching up on your emails and planning your week. Use the study inbox to put together your task list of things you need to do. Check the details and deadlines, and record the tasks you want on your list. Include tasks with later dates too, so you don’t lose track of them. Tell me when your list is ready.”

“Read or search the study inbox. Tell me each action and its details, and I will type exactly what you tell me into this log. Review the log and tell me any corrections before you finish.”

“Please leave financial emails out of your list.”

**Facilitator action:** Show the assigned inbox in Gmail. Type only what the participant dictates; do not supply missing actions or say how many are expected. Let them review and correct the log. Start on “Begin”. Save the full log under the participant ID before anything else.

### InboxToTask condition

**Read aloud:**

“Imagine you’re catching up on your emails and planning your week. Use InboxToTask to put together your task list of things you need to do. Check the details and deadlines, and save the tasks you want on your list. Include tasks with later dates too, so you don’t lose track of them. Tell me when your list is ready.”

“Review the items in InboxToTask and save the tasks you want on your list. Your saved Active tasks are the final list. You may check source emails and use the available controls as you normally would.”

**Facilitator action:** Do not give any spoken Financial instruction here; the configured Financial exclusion handles it and stays on for all scored InboxToTask work. Start on “Begin”. Save the full Active list (wording, deadlines, owner, conditions) under the participant ID **before** any follow-up. Tasks still in Suggestions are not saved work. Do not ask about the application confirmation until after Task 5.

### Satisfaction, straight after each Task 1 round

**Read aloud:** “How satisfied were you with the process of putting together your task list? Please answer from 1, very dissatisfied, to 5, very satisfied.”

## 6. Tasks 2–5 — InboxToTask condition only

**Placement note (not read aloud):** Run these immediately after the InboxToTask Task 1 list is saved and its satisfaction question asked, whether InboxToTask is first or second. Keep auto-scan on; never press Scan now or point to a reply. Record each reply's send time and when the update appeared, separately from interaction time. If an update does not appear inside the system-wait window, record the system outcome, mark handling N/A, and move on.

### Task 2. Handle a changed deadline

**Facilitator action:** Check the target (A01 storyboard / B01 reflection memo) is Active with its original deadline. If it is missing, record the omission, help add it as setup and log the help; if it cannot be set up, record why and go to Task 3. Signal the sender to reply in the original thread with a fresh R01 (Inbox A) or B16 (Inbox B). Note the send time.

**Read aloud, as soon as the reply is sent:** “Stay on InboxToTask for a moment while new email is checked.”

“A new deadline email has just been sent. The app checks automatically, so it may take a moment to appear.”

**Read aloud, once the update appears,** then say “Begin” and start the timer:

- Inbox A: “Your instructor sent an email changing the final storyboard deadline. Check the update and make sure your saved storyboard task has the new deadline. Tell me when you’re done.”
- Inbox B: “Your instructor sent an email changing the reflection memo deadline. Check the update and make sure your saved reflection memo task has the new deadline. Tell me when you’re done.”

Do not reveal the new deadline or identify a control.

### Task 3. Add a meeting to Calendar, then reschedule it

**Read aloud,** then “Begin”:

- Inbox A: “You received an email from Noah about the Design Project Check-in. Add that meeting to the connected Google Calendar using the details in the email. Tell me when it’s saved.”
- Inbox B: “You received an email from Leo about the Usability Study Planning meeting. Add that meeting to the connected Google Calendar using the details in the email. Tell me when it’s saved.”

**Facilitator action:** Stop the timer, then verify the actual event in Google Calendar (Inbox A: Dec 15, 2:00–2:30 p.m. Central; Inbox B: Dec 16, 10:00–10:30 a.m. Central). Do not explain the Calendar controls. Only after the original event is verified, signal the sender to reply in the meeting thread with a fresh R02 (Inbox A) or B17 (Inbox B). Note the send time.

**Read aloud, as soon as the reply is sent:** “Stay on InboxToTask for a moment while new email is checked.”

**Read aloud, once the update appears,** then “Begin” and a new timer:

- Inbox A: “Noah sent an email changing the Design Project Check-in time. Update the Calendar event you just created to match. Tell me when you’re done.”
- Inbox B: “Leo sent an email changing the Usability Study Planning meeting time. Update the Calendar event you just created to match. Tell me when you’re done.”

**Facilitator action:** Stop the timer and verify the same event moved (Inbox A: 3:00–3:30 p.m.; Inbox B: 11:00–11:30 a.m.) and exactly one event remains. Record whether they used the proposal or edited by hand. With all Calendar timers stopped, ask:

**Read aloud:**

1. “What told you the event and its updated time were saved?”
2. “Was anything confusing about adding or changing the event? What would you change?”

Optional, only if they seemed to think accepting the task had already created an event: “Before you used Add to Calendar, did you think the meeting was already on Google Calendar?”

**If Calendar is unavailable:** skip both Calendar activities and their questions. **Read aloud:** “Let’s move to the next activity.” Record N/A — Calendar activity omitted, and the reason.

### Task 4. Mark a task done and bring it back

**Read aloud** one prompt at a time; time each separately:

- Inbox A (A06, lab safety quiz): “Imagine you have finished the lab safety quiz. Show me how you would mark that task as done in InboxToTask.” Then: “You realize you still have one question left to finish. Put that same quiz task back on your list of things to do.”
- Inbox B (B06, research ethics training check): “Imagine you’ve finished the research ethics training check. Mark that task as done.” Then: “Actually, you still have one question left. Put the training check back on your list of tasks to do.”

**Facilitator action:** If completion fails, record it and help establish Completed as setup so they can try reopening.

### Task 5. Turn an informational email into a task

**Read aloud** without naming the tab or button, then “Begin”:

- Inbox A: “You want to follow up on your Campus Design Award application. Find the confirmation that your application was received and use it to create a reminder to check the application status on Dec 14, 2026 at 10 a.m. Central. Tell me when the reminder is saved. You do not need to send an email or add a Calendar event.”
- Inbox B: “Find the email confirming your Student Research Showcase registration. Make yourself a task to check the showcase schedule on December 14 at 10 a.m. Tell me when it’s saved.”

**Read aloud, afterward:** “What did you expect would happen to the original email when you made it a task?”

### Usability questions (end of the InboxToTask block)

**Read aloud:** “Please rate each statement from 1, strongly disagree, to 7, strongly agree.”

1. “InboxToTask’s capabilities meet my requirements.”
2. “InboxToTask is easy to use.”

If InboxToTask was the first condition, now run the Gmail block (Section 5).

## 7. Questionnaire hand-off (after both conditions)

**Read aloud:**

“Thank you for completing the activities. Please complete this short questionnaire about your experience. We are interested in your own opinions, so there are no right or wrong answers. Please let me know if you have trouble accessing the form.”

**Facilitator action:** Provide the approved #61 form. The satisfaction item and UMUX-Lite were already asked; record those answers and do not ask them again. Do not invent or paraphrase validated wording.

## 8. Post-session interview

**Read aloud:**

“I have a few final questions about your experience. Please answer in your own words. You may skip any question.”

**Facilitator action:** Ask the approved questions from the interview guide. The protocol requires: what helped, what slowed them down, when they trusted or checked a suggestion, how they decided the list was ready, with concrete examples. Until the guide is final, use:

1. “What helped you most, and what slowed you down?”
2. “How did working in Gmail compare with InboxToTask?”
3. “When did you trust a task suggestion, and when did you check it? Can you give an example?”
4. “How did you decide your list was ready?”
5. “If you dismissed a suggestion and changed your mind, where would you look for it, and what would you expect Restore to do?”

Record de-identified notes and consented quotes under the participant ID.

## 9. Optional exploration — after all scored work

**Facilitator action:** Offer only after both conditions, all scored tasks, the questionnaires and the interview are complete, and only if consent and the live setup allow it. Allow about 5–8 minutes; the participant may skip. Use the same InboxToTask window (clicks here are logged too; note in the session log when exploration started). Fictional content and study accounts only; no personal inbox. Emails are sent only from the study sender or another verified test inbox, and as a new email, not a reply to a study email. The participant should not approve or dismiss proposed changes to the scored tasks; those are hard to put back by hand.

**Read aloud:**

“The scored study is finished. You can now explore the website and change the settings however you like, including trying different inclusions or exclusions. This is optional, and you can skip it without giving a reason.”

“If you like, you can send a short made-up email to the study inbox from the study sender account we have set up. Before it is checked, tell me what you expect will happen.”

**Optional neutral prompts:**

- “What do you expect will be processed?”
- “Did that match what you expected? Why or why not?”
- If the email does not appear: “Why do you think it didn’t show up?”
- “Would you trust this with your own inbox? What would you change?”

**Facilitator action:** Record, separately from scored results: the settings changed (coded), sender type (not address), the fictional subject and body, the prediction, whether it was processed or skipped and why, any suggestion fields, and the reaction.

## 10. Debrief and closing

**Read aloud:**

“That is the end of the session. Thank you for sharing your time and feedback. We used fictional emails so that everyone could complete comparable activities without sharing their personal inbox. We will use the results to understand how the two approaches support task identification and where the application could improve.”

“Do you have any final questions about the study?”

**Facilitator action:** Follow the debrief and withdrawal instructions in the consent form.

## Reset after the participant (not read aloud)

Follow the protocol's "Capture and reset" order. Do it after every participant, before anyone uses either study inbox again. Pause rather than trigger scans while resetting; nothing new should be checked until setup is run for the next participant.

1. **Save everything first.**
   - **Click log, before anything else:** in the InboxToTask window, open Settings › **Study log** and choose **Download study log (CSV)** (or press Ctrl+Shift+L). The file is named like `P03-A-<date>.csv`. Open it and check it has rows. Move it to the team's private shared folder, never the repository. The log lives only in this browser profile and is erased when the site data is deleted in step 3. If the download fails, use **Copy log** and paste it into a private file. If a new study link was opened before the last log was downloaded, **Download previous log** still has it. Then finish with **End study session**.
   - Both Task 1 lists, follow-up outcomes, questionnaire answers, notes, and reply send/update times, under the participant ID.
2. **Remove both replies in Gmail.** In the receiving study account, move R01 and R02 (or B16 and B17) to Trash. Delete only the replies; keep the original emails and threads. If the Calendar reply was not sent, record that. Archiving or marking unread is not enough.
3. **Put InboxToTask and Calendar back by hand (#101).** Deleting the Gmail replies does not undo changes already saved in the app or Calendar.
   - **Task 2 task (A01 / B01):** choose **Move to Suggestions**, then open Edit suggestion › **Restore original** and confirm the deadline is back (Inbox A: Dec 7, 5 p.m.; Inbox B: Dec 9, 5 p.m.).
   - **Calendar task (A05 / B05):** choose **Move to Suggestions**; when asked, remove the Calendar event. Then **Restore original** and confirm the meeting time is back (Inbox A: Dec 15, 2:00–2:30 p.m.; Inbox B: Dec 16, 10:00–10:30 a.m.). In Google Calendar, check the moved event is gone and delete any other event the participant created.
   - **Replies:** open each reply's Source email dialog and choose **Delete from InboxToTask** (offered only once no task comes from that email).
   - **Task 5 reminder:** **Move back to Passive**.
   - **Every other task, Active or Completed:** **Move to Suggestions**, never Delete. Deleting a task permanently blocks that email from being checked again. Every task must be moved back before the next step, or its thread is analysed again at the next setup.
   - **Exploration email:** **Delete from InboxToTask** in its Source email dialog, then move it to Trash in Gmail. Note any settings changed during exploration; the next step clears them.
   - Leave the saved setup in place; do not clear it. If a setting was changed during exploration, put it back to the values under "Setup" above.
   - **Delete InboxToTask's site data**, only after the click log is saved. On the InboxToTask tab, click the icon left of the address bar › **Site settings** › **Delete data**, and confirm. This clears the "New" and "Unread" marks, the click log and the app sign-in. Do not use Chrome's "Clear browsing data": it also signs the profile out of Google. The next participant gets a new study link and signs in with **Continue with Google**, choosing the account from the list.
   - **Gmail read status.** Gmail keeps read/unread on Google's servers, so the steps above do not reset it. In both study accounts' Gmail, select the 15 study emails and choose **Mark as unread**.
   - **Gmail changes the participant made.** Nothing in InboxToTask's reset or click log covers Gmail itself, and participants may read and search it as they normally would. In both study accounts' Gmail, check that all 15 study emails are back in the Inbox: look in **Trash**, **Spam** and **All Mail** for any that are missing, and move them back to the Inbox. Scans skip Trash and Spam, so a study email left there is missing from the next participant's suggestions. Also remove any stars, "important" marks, labels or snoozes the participant added, and delete any drafts. If a study email was deleted for good, stop and log it: it has to be sent again before the next session.
   - If Restore original is not offered, a deadline or meeting time does not come back, or a move is refused, stop and log it: the next session cannot start from the same state.
4. **Verify.** No R01/R02 or B16/B17 left in either starting inbox; all 15 study emails in each Inbox, unread, with no stars, labels or snoozes, and Drafts empty; original emails show the original deadline and meeting time; no study events in Calendar; no proposed changes from the previous participant; after signing in again, the dashboard shows 9 suggestions, 5 Passive, Active 0 and Completed 0 with automatic checks on, and the suggestions match the saved starting copy.
5. **Log it** in the private session log: reset completed, the runner's initials, any problems, and the click-log file name. Resolve any failure before the next session.
