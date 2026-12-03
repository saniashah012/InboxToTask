# Clearing the November inboxes before the re-send

The study emails were redated on Dec 2 and are being sent again. Before the new copies go out, remove the November copies from both study accounts (Inbox A and Inbox B), in InboxToTask, Gmail and Google Calendar. Otherwise participants see two of every email in the Gmail round and two of every suggestion in InboxToTask.

Do this once per study account, in the order below, all in the InboxToTask app. Do not use the database or the Supabase dashboard; everything here goes through the app's own controls. Never write the study addresses into this file or the session log; use "study account A" and "study account B".

**Do not send any new email until both accounts have passed step 6.**

## What the app does (checked in the code on Dec 2)

- **Move to Suggestions / Move to Dismissed** on a task removes the task. If the task has a Google Calendar event, the app first asks whether to remove the event too.
- **Delete from InboxToTask** (in an email's Source email dialog) removes that email's suggestions, including dismissed ones, its summary and its saved excerpt, and InboxToTask never checks that email again. It changes nothing in Gmail or Calendar. It is offered only when no task (Active or Completed) still comes from that email, so tasks are removed first.
- Deleting the November emails does not block the new copies, even where the text is unchanged (A10, A15, B10, B15): InboxToTask tells emails apart by Gmail message ID, and each new send has a new one.
- Scans skip Gmail Trash and Spam, so moving the old emails to Trash is enough. Nothing needs to be permanently deleted.
- **Move to Suggestions** works only while the email's stored suggestion has not expired. Stored records expire 30 days after they were created, so the November ones start expiring around Dec 16. Do this cleanup well before then.

## Steps for each study account

Use the study account's own Chrome profile (see "Browser profiles" in the task script), and open InboxToTask.

1. **Write down what is there.** Note the counts shown for Suggestions, Active, Completed, Dismissed, Passive communication and Waiting for, and take a screenshot. Leave settings as they are for now.

2. **Remove every task.** For each task in **Active**, then **Completed**, open its menu and choose **Move to Dismissed**. If it asks about a Calendar event, choose to remove the event. For a task that was made from a Passive email ("Turn into task"), use **Move back to Passive** instead. Repeat until Active and Completed are both empty.
   - If a move is refused, the task's stored suggestion may have expired. Stop and record which task. Don't use any other delete route.

3. **Delete every stored email from InboxToTask.** Go through **Suggestions**, **Dismissed**, **Passive communication** and **Waiting for**. For each item, open its source email and choose **Delete from InboxToTask**, then confirm. Repeat until all four lists are empty.
   - If the button is missing, the dialog says why. "A task comes from this email" means one task was missed in step 2: go back and remove it.
   - The financial emails (A11, A12, B11, B12) were skipped by the scan and have nothing stored. They won't appear here; that is expected.

4. **Clear Gmail.** In the study account's Gmail, move these to Trash:
   - every November study email (A01–A15, or B01–B15)
   - any replies that were sent (R01/R02, or B16/B17)
   - any exploration emails from the pilot

   Search by sender role or subject to find them. Leave the Trash as it is.

5. **Clear Google Calendar.** In the study account's primary calendar, delete any study events created so far: Design Project Check-in (Dec 1, or Dec 15 if a new copy exists), Usability Study Planning meeting (Dec 2, or Dec 16), and anything else made during the pilot.

6. **Reset setup and check.** In InboxToTask, go to Settings › Connections › **Clear settings and run setup again**. Then confirm all of the following:
   - InboxToTask opens at setup.
   - After running setup with the scripted values, all six lists are empty once the first check finishes. With the November emails in Trash and outside the 7-day window, nothing should come back.
   - Gmail's inbox has none of the old study emails.
   - Calendar has no study events.

   Then **Clear settings and run setup again** once more, so the account waits at setup until the new emails are sent. After the send, run setup once with the scripted values and keep it saved (see "After both accounts are clean"); never clear it between participants.

7. **Log it.** In the private session log, record the account (A or B), the date and time, who did it, the counts from step 1, and anything refused or unexpected. Then update [current state](<../../../Checkpoint 3/CURRENT_STATE.md>) in the next commit, as the repository rules require for changes made to the hosted project.

## After both accounts are clean

1. Send the redated A01–A15 to study account A and B01–B15 to study account B, from the mapped Sender 1–4 accounts. Hold R01/B16 and R02/B17 for the sessions.
2. In each account, run setup once with the scripted values and let the first check finish. Save the starting suggestions (#67) and compare them with the answer key. Check that A11/A12 and B11/B12 were skipped. (Done Dec 2 for both accounts.)
3. Leave the setup saved. Between participants, use the reset steps at the end of the [facilitator script](task_script.md). Do not use this cleanup for that: deleting emails from InboxToTask would stop them being checked for the next participant.
4. All scored sessions must end within 7 days of the send, and before the first deadline (Dec 7). A07's first option (Friday Dec 4) is already past for sessions on Dec 5–6; record each session's date.
