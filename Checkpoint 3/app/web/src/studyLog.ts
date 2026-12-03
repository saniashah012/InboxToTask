// Study click log for the CP4 user study. Off unless the app is opened with a study
// link (?study=P03&inbox=A). It records which controls a participant clicks, the
// screen, tabs, dialog and task card they were on, when the window lost or regained
// focus, and facilitator marks (F9 at each "Begin" and stop). Rows stay in
// this browser's localStorage only: nothing is sent to the backend. Input values and
// typed text are never read, and email addresses in labels are replaced with
// [address]. Labels are the visible text or accessible name of the clicked control
// and can include fictional task titles. The facilitator downloads the log as CSV
// (Settings › Study log, or Ctrl+Shift+L) before closing the Guest window, which
// erases it.

export type StudySession = { participant: string; inbox: "A" | "B"; startedAt: string }
export type StudyEventKind = "load" | "click" | "mark" | "hidden" | "visible" | "blur" | "focus"
export type StudyEvent = {
  seq: number
  at: string
  seconds: number
  kind: StudyEventKind
  input: string
  screen: string
  tabs: string
  dialog: string
  item: string
  control: string
  label: string
  state: string
}
export type StudyTarget = Pick<StudyEvent, "input" | "screen" | "tabs" | "dialog" | "item" | "control" | "label" | "state">
export type PreviousLog = { session: StudySession; events: StudyEvent[] }
type KeyValueStore = Pick<Storage, "getItem" | "setItem" | "removeItem">

export const SESSION_KEY = "inboxtotask.studyLog.session"
export const EVENTS_KEY = "inboxtotask.studyLog.events"
// One earlier session's rows, kept when a different study link starts a new session.
export const PREVIOUS_KEY = "inboxtotask.studyLog.previous"
// Bounds localStorage use; a 45-minute session is far below this.
export const MAX_EVENTS = 5000
const MAX_LABEL = 80
const PARTICIPANT = /^P\d{2}$/

// The participant ID and inbox from a study link, or null when either is missing or
// malformed. IDs follow the protocol's counterbalancing table (P01–P99).
export function parseStudyParams(search: string): Pick<StudySession, "participant" | "inbox"> | null {
  const params = new URLSearchParams(search)
  const participant = (params.get("study") ?? "").trim().toUpperCase()
  const inbox = (params.get("inbox") ?? "").trim().toUpperCase()
  if (!PARTICIPANT.test(participant) || (inbox !== "A" && inbox !== "B")) return null
  return { participant, inbox }
}

function validSession(value: unknown): value is StudySession {
  const v = value as StudySession | null
  return Boolean(v && PARTICIPANT.test(v.participant) && (v.inbox === "A" || v.inbox === "B") && typeof v.startedAt === "string")
}

export function loadSession(store: KeyValueStore): StudySession | null {
  try {
    const value = JSON.parse(store.getItem(SESSION_KEY) ?? "null")
    if (validSession(value)) return value
  } catch { /* unreadable: treated as no session */ }
  return null
}

export function loadEvents(store: KeyValueStore, key = EVENTS_KEY): StudyEvent[] {
  try {
    const value = JSON.parse(store.getItem(key) ?? "[]")
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

export function loadPrevious(store: KeyValueStore): PreviousLog | null {
  try {
    const value = JSON.parse(store.getItem(PREVIOUS_KEY) ?? "null")
    if (value && validSession(value.session) && Array.isArray(value.events)) return value
  } catch { /* unreadable: treated as none */ }
  return null
}

// Starts or resumes a session. The same link (or none, as after the Google sign-in
// redirect) resumes the stored one. A link for a different participant or inbox
// starts a new session; the earlier rows are kept as the previous log rather than
// lost, so a log that was not downloaded can still be.
export function startSession(store: KeyValueStore, search: string, now: Date): StudySession | null {
  const requested = parseStudyParams(search)
  const stored = loadSession(store)
  if (!requested) return stored
  if (stored && stored.participant === requested.participant && stored.inbox === requested.inbox) return stored
  const oldEvents = loadEvents(store)
  if (stored && oldEvents.length) store.setItem(PREVIOUS_KEY, JSON.stringify({ session: stored, events: oldEvents }))
  const session: StudySession = { ...requested, startedAt: now.toISOString() }
  store.setItem(SESSION_KEY, JSON.stringify(session))
  store.setItem(EVENTS_KEY, "[]")
  return session
}

// Adds one row. Returns false when the log is full or storage refuses the write, so
// the caller can warn the facilitator; the page itself keeps working either way.
export function appendEvent(store: KeyValueStore, session: StudySession, kind: StudyEventKind,
  target: Partial<StudyTarget> | null, now: Date): boolean {
  const events = loadEvents(store)
  if (events.length >= MAX_EVENTS) return false
  const last = events[events.length - 1]
  events.push({
    seq: (last?.seq ?? 0) + 1,
    at: now.toISOString(),
    seconds: Math.max(0, Math.round((now.getTime() - Date.parse(session.startedAt)) / 100) / 10),
    kind,
    input: target?.input ?? "",
    screen: target?.screen ?? "",
    tabs: target?.tabs ?? "",
    dialog: target?.dialog ?? "",
    item: target?.item ?? "",
    control: target?.control ?? "",
    label: target?.label ?? "",
    state: target?.state ?? "",
  })
  try {
    store.setItem(EVENTS_KEY, JSON.stringify(events))
    return true
  } catch {
    return false
  }
}

export function clearStudyLog(store: KeyValueStore) {
  store.removeItem(SESSION_KEY)
  store.removeItem(EVENTS_KEY)
  store.removeItem(PREVIOUS_KEY)
}

const COLUMNS = ["participant", "inbox", "seq", "time", "seconds", "event", "input", "screen", "tabs", "dialog", "item", "control", "label", "state"] as const

// One CSV field. Quotes every value, doubles inner quotes, and prefixes values a
// spreadsheet would run as a formula, since labels can come from email text.
export function csvField(value: string | number): string {
  let text = String(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export function toCsv(session: StudySession, events: StudyEvent[]): string {
  const rows = events.map((e) => [session.participant, session.inbox, e.seq, e.at, e.seconds, e.kind, e.input ?? "",
    e.screen ?? "", e.tabs, e.dialog, e.item ?? "", e.control, e.label, e.state].map(csvField).join(","))
  return [COLUMNS.join(","), ...rows].join("\r\n") + "\r\n"
}

export function csvFileName(session: StudySession, now: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${session.participant}-${session.inbox}-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.csv`
}

const ADDRESS = /[^\s<>()"',;:]+@[^\s<>()"',;:]+/g

// Flattens whitespace, replaces email addresses with [address], and shortens.
export function cleanText(text: string | null | undefined, max = MAX_LABEL): string {
  const flat = (text ?? "").replace(ADDRESS, "[address]").replace(/\s+/g, " ").trim()
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat
}

const FIELDS = new Set(["INPUT", "TEXTAREA", "SELECT"])

// Text of an element without anything inside form fields: React mirrors a textarea's
// value into its text content, so a plain textContent could carry typed text.
function ownText(el: Element): string {
  let text = ""
  const walk = (node: Node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) text += child.textContent ?? ""
      else if (child.nodeType === 1 && !FIELDS.has((child as Element).tagName)) walk(child)
    }
  }
  walk(el)
  return text
}

// Tab names carry live counts ("Suggestions 4"); the count is dropped.
function tabName(el: Element): string {
  return cleanText(ownText(el)).replace(/\s*\d+$/, "")
}

const INTERACTIVE = "button, a[href], [role=button], [role=tab], [role=menuitem], [role=checkbox], [role=switch], [role=radio], input, select, textarea, summary, label"
type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

// What was clicked, read from the page without input values. The tabs, dialog and
// screen are as they were just before the click took effect.
export function describeTarget(start: EventTarget | null, keyboard = false, doc: Document = document): StudyTarget {
  const node = start instanceof Element ? start : null
  const el = node?.closest(INTERACTIVE) ?? null
  const screen = cleanText([...doc.querySelectorAll("h1")].map(ownText).find((t) => t.trim()) ?? "", 40)
  const tabs = [...doc.querySelectorAll('[role=tab][aria-selected="true"], nav [aria-current="page"]')].map(tabName).filter(Boolean).join(" › ")
  const dialogEl = node?.closest('[role=dialog], dialog') ?? null
  const titleId = dialogEl?.getAttribute("aria-labelledby")
  const titleEl = titleId ? doc.getElementById(titleId) : null
  const dialog = dialogEl ? cleanText(dialogEl.getAttribute("aria-label") || (titleEl ? ownText(titleEl) : "") || "dialog") : ""
  // The task or email card the click was in, named by its heading.
  const card = node?.closest("article")
  const heading = card?.querySelector("h3")
  const item = heading ? cleanText(ownText(heading)) : ""
  const input = keyboard ? "keyboard" : "pointer"
  if (!el) return { input, screen, tabs, dialog, item, control: "none", label: "", state: "" }
  const isField = (e: Element | null | undefined): e is Field =>
    e instanceof HTMLInputElement || e instanceof HTMLSelectElement || e instanceof HTMLTextAreaElement
  // A click on a field's caption is recorded as that field, by its label.
  const field: Field | null = isField(el) ? el : el instanceof HTMLLabelElement && isField(el.control) ? el.control : null
  const role = el.getAttribute("role")
  const control = field
    ? (field instanceof HTMLInputElement ? `input:${field.type}` : field.tagName.toLowerCase())
    : role ?? el.tagName.toLowerCase()
  // Fields are named by their label, never their value.
  const label = field
    ? cleanText(field.getAttribute("aria-label") || (field.labels?.[0] ? ownText(field.labels[0]) : "") || field.getAttribute("placeholder") || field.name)
    : cleanText(el.getAttribute("aria-label") || ownText(el))
  const states: string[] = []
  for (const name of ["aria-pressed", "aria-selected", "aria-expanded", "aria-checked"]) {
    const value = el.getAttribute(name)
    if (value !== null) states.push(`${name.slice(5)}=${value}`)
  }
  if (field instanceof HTMLInputElement && (field.type === "checkbox" || field.type === "radio")) states.push(`checked=${field.checked}`)
  if (field?.disabled || el.getAttribute("aria-disabled") === "true" || (el instanceof HTMLButtonElement && el.disabled)) states.push("disabled")
  return { input, screen, tabs, dialog, item, control, label, state: states.join(" ") }
}

let active: StudySession | null = null
let failed = false
let store: Storage | null = null

export function studyLogSession(): StudySession | null {
  return active
}

// Whether a row could not be saved (log full or storage refused).
export function studyLogFailed(): boolean {
  return failed
}

export function studyLogCount(): number {
  return active && store ? loadEvents(store).length : 0
}

export function previousStudyLog(): PreviousLog | null {
  return store ? loadPrevious(store) : null
}

function download(session: StudySession, events: StudyEvent[]) {
  // The byte-order mark lets Excel read › and … as UTF-8.
  const blob = new Blob(["﻿", toCsv(session, events)], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  // Detached link: its click is not seen by the page listener, so it is not logged.
  const link = document.createElement("a")
  link.href = url
  link.download = csvFileName(session, new Date())
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadStudyLog() {
  if (active && store) download(active, loadEvents(store))
}

export function downloadPreviousStudyLog() {
  const previous = previousStudyLog()
  if (previous) download(previous.session, previous.events)
}

export async function copyStudyLog(): Promise<boolean> {
  if (!active || !store) return false
  try {
    await navigator.clipboard.writeText(toCsv(active, loadEvents(store)))
    return true
  } catch {
    return false
  }
}

// Ends study mode in this browser and removes its rows (current and previous).
// For use after the log is downloaded, or when a study link was opened by mistake.
export function endStudySession() {
  if (store) clearStudyLog(store)
  active = null
}

function record(kind: StudyEventKind, target: Partial<StudyTarget> | null): boolean {
  if (!active || !store) return false
  if (appendEvent(store, active, kind, target, new Date())) return true
  failed = true
  return false
}

let markTimer: ReturnType<typeof setTimeout> | undefined

// Brief corner badge after F9 so the facilitator can see the mark was saved. Plain
// DOM, since the listener runs outside React. It takes no clicks and is hidden from
// screen readers so it does not interrupt the participant.
function showMarkBadge(saved: boolean) {
  try {
    let badge = document.getElementById("study-mark-badge")
    if (!badge) {
      badge = document.createElement("div")
      badge.id = "study-mark-badge"
      badge.setAttribute("aria-hidden", "true")
      badge.setAttribute("data-study-log-ignore", "")
      Object.assign(badge.style, {
        position: "fixed", right: "12px", bottom: "12px", zIndex: "2147483647", pointerEvents: "none",
        padding: "6px 10px", borderRadius: "6px", font: "600 13px/1.2 system-ui, sans-serif",
        color: "#fff", boxShadow: "0 2px 8px rgba(0,0,0,.25)", transition: "opacity .2s",
      })
      document.body.appendChild(badge)
    }
    const marks = store ? loadEvents(store).filter((e) => e.kind === "mark").length : 0
    // Marks alternate: odd presses are a "Begin", even presses the matching stop.
    const starting = marks % 2 === 1
    const task = Math.ceil(marks / 2)
    badge.textContent = !saved ? "Mark NOT saved: download the log now"
      : starting ? `● Task ${task} started (mark ${marks})` : `■ Task ${task} ended (mark ${marks})`
    badge.style.background = !saved ? "#b42318" : starting ? "#1f7a3a" : "#344054"
    badge.style.opacity = "1"
    clearTimeout(markTimer)
    markTimer = setTimeout(() => { if (badge) badge.style.opacity = "0" }, saved ? 2500 : 5000)
  } catch { /* the badge is a convenience; the mark itself is already handled */ }
}

// Called once before React mounts. Without a stored or requested session it does
// nothing at all, and any storage failure leaves the app running without the log.
export function installStudyLog(): StudySession | null {
  try {
    store = window.localStorage
    active = startSession(store, window.location.search, new Date())
  } catch {
    store = null
    active = null
  }
  if (!active) return null
  // Drop the study parameters from the address bar; the session is already stored.
  const url = new URL(window.location.href)
  if (url.searchParams.has("study") || url.searchParams.has("inbox")) {
    url.searchParams.delete("study")
    url.searchParams.delete("inbox")
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash)
  }
  record("load", null)
  document.addEventListener("click", (event) => {
    // The facilitator's own export controls are not part of the session.
    if (event.target instanceof Element && event.target.closest("[data-study-log-ignore]")) return
    // detail 0: activated from the keyboard (Enter or Space), not a pointer.
    record("click", describeTarget(event.target, event.detail === 0))
  }, true)
  document.addEventListener("visibilitychange", () => record(document.hidden ? "hidden" : "visible", null))
  // A switch to Gmail or Calendar in another window does not hide this page.
  window.addEventListener("blur", () => record("blur", null))
  window.addEventListener("focus", () => record("focus", null))
  document.addEventListener("keydown", (event) => {
    if (!active) return
    if (event.key === "F9" && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      // Facilitator mark at each "Begin" and stop, so task times can be read from the
      // log. F9 has no default action in Chrome or Edge.
      event.preventDefault()
      showMarkBadge(record("mark", { label: "facilitator mark" }))
    } else if (event.ctrlKey && event.shiftKey && !event.altKey && event.key.toLowerCase() === "l") {
      event.preventDefault()
      downloadStudyLog()
    }
  }, true)
  return active
}
