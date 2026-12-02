import { useState } from "react"
import {
  copyStudyLog, downloadPreviousStudyLog, downloadStudyLog, endStudySession, previousStudyLog, studyLogCount,
  studyLogFailed, studyLogSession,
} from "./studyLog"

// Settings › Study log: shown only in study mode, for the facilitator. Its own clicks
// are not logged (data-study-log-ignore).
export default function StudyLogPanel() {
  const [session, setSession] = useState(studyLogSession)
  const [count, setCount] = useState(studyLogCount)
  const [status, setStatus] = useState("")
  const [confirmingEnd, setConfirmingEnd] = useState(false)
  const previous = previousStudyLog()
  if (!session) {
    return (
      <div className="study-log-panel" data-study-log-ignore="">
        <p role="status">Study mode has ended in this browser. Reload the page to hide this section.</p>
      </div>
    )
  }
  const refresh = () => setCount(studyLogCount())
  return (
    <div className="study-log-panel" data-study-log-ignore="">
      <div className="settings-heading">
        <h2>Study log</h2>
        <p>
          For the study facilitator. Participant {session.participant}, Inbox {session.inbox}, started{" "}
          {new Date(session.startedAt).toLocaleString()}. {count} rows recorded in this browser only.
        </p>
      </div>
      <p className="settings-footnote">
        Download the log before closing this window: closing a Guest or private window erases it.
        Shortcuts: Ctrl+Shift+L downloads; F9 adds a facilitator mark (press it at each “Begin” and stop).
      </p>
      {studyLogFailed() && (
        <div className="notice warning" role="alert">
          <span>Some clicks could not be saved (the log is full or browser storage refused). Download what is here now.</span>
        </div>
      )}
      <div className="modal-actions">
        <button className="primary-button" onClick={() => { refresh(); downloadStudyLog(); setStatus("Download started.") }} type="button">
          Download study log (CSV)
        </button>
        <button
          className="secondary-button"
          onClick={() => { refresh(); void copyStudyLog().then((ok) => setStatus(ok ? "Copied to the clipboard." : "Copy was blocked. Use Download instead.")) }}
          type="button"
        >
          Copy log
        </button>
        {previous && (
          <button className="secondary-button" onClick={() => { downloadPreviousStudyLog(); setStatus("Download of the previous log started.") }} type="button">
            Download previous log ({previous.session.participant}, Inbox {previous.session.inbox})
          </button>
        )}
        <button className="secondary-button" onClick={() => setConfirmingEnd(true)} type="button">
          End study session
        </button>
      </div>
      {confirmingEnd && (
        <div className="notice warning" role="alert">
          <span>Ending removes every row from this browser{previous ? ", the previous log included" : ""}. Download first.</span>
          <button className="secondary-button" onClick={() => setConfirmingEnd(false)} type="button">Cancel</button>
          <button className="primary-button" onClick={() => { endStudySession(); setSession(null) }} type="button">End and remove rows</button>
        </div>
      )}
      <p aria-live="polite" role="status">{status}</p>
    </div>
  )
}
