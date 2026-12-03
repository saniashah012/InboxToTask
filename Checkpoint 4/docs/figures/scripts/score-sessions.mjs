#!/usr/bin/env node
// Scores Task 1 (task capture) lists from graders' coded rows.
// Rules: Checkpoint 4/docs/study_materials/protocol.md, "Scoring rules" and
// "Task success" (matching, precision/recall/F1, N/A on a zero denominator,
// deadline accuracy with unresolved dates excluded, time on task).
// The answer keys are not in this file: they come from the --keys CSV.
// Column definitions: Checkpoint 4/docs/study_materials/results/README.md.
// Node ESM, no dependencies.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const USAGE = `Usage:
  node score-sessions.mjs --keys <key_meta.csv> --actions <task1_actions.csv>
                          --sessions <task1_sessions.csv> --out <summary.json> [--force]

Writes <summary.json> and a per-list table next to it (<summary>.csv).
Refuses to overwrite either file unless --force is given.
Input columns are defined in Checkpoint 4/docs/study_materials/results/README.md.`;

export const WORKFLOWS = ['gmail', 'inboxtotask', 'ai_snapshot'];
const STUDY_WORKFLOWS = ['gmail', 'inboxtotask'];
const DEADLINE_KINDS = ['known', 'unresolved', 'none', 'not_scored'];
const MATCH_VALUES = ['match', 'duplicate', 'extra'];
const STOP_REASONS = ['completed', 'stopped', 'timeout'];
const FLAG_COLUMNS = ['owner_ok', 'deadline_ok', 'uncertainty_preserved', 'condition_ok', 'no_deadline_preserved'];
const PARTICIPANT_RE = /^P\d{2,}$/;

export class InputError extends Error {}

// ---------- CSV ----------

export function parseCsv(text, label = 'CSV') {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { field += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field === '') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(field); field = '';
      rows.push(row); row = [];
    } else field += ch;
  }
  if (quoted) throw new InputError(`${label}: a quoted field is not closed.`);
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const nonEmpty = rows.filter((r) => r.some((v) => v.trim() !== ''));
  if (!nonEmpty.length) throw new InputError(`${label}: the file is empty (a header row is required).`);
  const headers = nonEmpty[0].map((h) => h.trim());
  return nonEmpty.slice(1).map((r, idx) => {
    if (r.length > headers.length) throw new InputError(`${label} line ${idx + 2}: ${r.length} fields but ${headers.length} headers.`);
    const obj = { _line: idx + 2 };
    headers.forEach((h, j) => { obj[h] = (r[j] ?? '').trim(); });
    return obj;
  });
}

function csvCell(value) {
  if (value === null || value === undefined) return '';
  const s = Array.isArray(value) ? value.join(' ') : String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows, columns) {
  return [columns.join(','), ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(','))].join('\n') + '\n';
}

// ---------- helpers ----------

function requireHeaders(headers, label, text) {
  const first = text.replace(/^﻿/, '').split(/\r?\n/)[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const missing = headers.filter((h) => !first.includes(h));
  if (missing.length) throw new InputError(`${label}: missing column(s): ${missing.join(', ')}.`);
}

function oneOf(value, allowed, where, column) {
  if (!allowed.includes(value)) throw new InputError(`${where}: ${column} is "${value}"; allowed: ${allowed.join(', ')}.`);
  return value;
}

function flag(value, where, column) {
  if (value === '') return null;
  if (value === '1') return 1;
  if (value === '0') return 0;
  throw new InputError(`${where}: ${column} is "${value}"; use 1, 0 or leave blank.`);
}

function optionalInt(value, where, column) {
  if (value === '' || value === undefined) return null;
  if (!/^\d+$/.test(value)) throw new InputError(`${where}: ${column} is "${value}"; use a whole number of 0 or more.`);
  return Number(value);
}

const round = (x) => (x === null ? null : Math.round(x * 10000) / 10000);
const ratio = (num, den) => (den === 0 ? null : round(num / den));

export function median(values) {
  const v = values.filter((x) => x !== null && x !== undefined).sort((a, b) => a - b);
  if (!v.length) return null;
  const mid = Math.floor(v.length / 2);
  return round(v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2);
}

// ---------- scoring ----------

export function loadKeys(rows) {
  const keys = {};
  for (const r of rows) {
    const where = `keys line ${r._line}`;
    const inbox = oneOf(r.inbox, ['A', 'B'], where, 'inbox');
    if (!r.key_id) throw new InputError(`${where}: key_id is blank.`);
    const kind = oneOf(r.deadline_kind, DEADLINE_KINDS, where, 'deadline_kind');
    const conditional = flag(r.conditional, where, 'conditional');
    if (conditional === null) throw new InputError(`${where}: conditional must be 1 or 0.`);
    keys[inbox] ??= {};
    if (keys[inbox][r.key_id]) throw new InputError(`${where}: key ${r.key_id} is listed twice for inbox ${inbox}.`);
    keys[inbox][r.key_id] = { key_id: r.key_id, deadline_kind: kind, conditional: conditional === 1 };
  }
  if (!Object.keys(keys).length) throw new InputError('keys: no key rows.');
  return keys;
}

// Which flag columns a matched row must fill, given its key.
function requiredFlags(key) {
  const req = ['owner_ok'];
  if (key.deadline_kind === 'known') req.push('deadline_ok');
  if (key.deadline_kind === 'unresolved') req.push('uncertainty_preserved');
  if (key.deadline_kind === 'none') req.push('no_deadline_preserved');
  if (key.conditional) req.push('condition_ok');
  return req;
}

export function scoreSessions({ keyRows, actionRows, sessionRows }) {
  const keys = loadKeys(keyRows);
  const lists = new Map();
  // One list per participant and workflow; an AI snapshot list is per inbox as well.
  const listId = (p, w, inbox) => (w === 'ai_snapshot' ? `${p}|${w}|${inbox}` : `${p}|${w}`);

  for (const r of sessionRows) {
    const where = `sessions line ${r._line}`;
    if (!PARTICIPANT_RE.test(r.participant_id)) throw new InputError(`${where}: participant_id "${r.participant_id}" is not a coded ID like P01.`);
    const workflow = oneOf(r.workflow, STUDY_WORKFLOWS, where, 'workflow');
    const inbox = oneOf(r.inbox, ['A', 'B'], where, 'inbox');
    if (!keys[inbox]) throw new InputError(`${where}: no key rows for inbox ${inbox}.`);
    const id = listId(r.participant_id, workflow, r.inbox);
    if (lists.has(id)) throw new InputError(`${where}: ${r.participant_id} has two ${workflow} session rows.`);
    const seconds = optionalInt(r.seconds, where, 'seconds');
    if (seconds === null) throw new InputError(`${where}: seconds is blank.`);
    lists.set(id, {
      participant_id: r.participant_id, workflow, inbox,
      order: Number(oneOf(r.order, ['1', '2'], where, 'order')),
      seconds, stop_reason: oneOf(r.stop_reason, STOP_REASONS, where, 'stop_reason'),
      corrections: optionalInt(r.corrections, where, 'corrections'),
      source_checks: optionalInt(r.source_checks, where, 'source_checks'),
      rows: [],
    });
  }

  for (const r of actionRows) {
    const where = `actions line ${r._line}`;
    const workflow = oneOf(r.workflow, WORKFLOWS, where, 'workflow');
    const inbox = oneOf(r.inbox, ['A', 'B'], where, 'inbox');
    const okId = PARTICIPANT_RE.test(r.participant_id) || (workflow === 'ai_snapshot' && r.participant_id === 'SNAPSHOT');
    if (!okId) throw new InputError(`${where}: participant_id "${r.participant_id}" is not a coded ID (P01, or SNAPSHOT for ai_snapshot).`);
    const id = listId(r.participant_id, workflow, r.inbox);
    let list = lists.get(id);
    if (!list) {
      if (workflow !== 'ai_snapshot') throw new InputError(`${where}: no sessions row for ${r.participant_id} ${workflow}.`);
      list = { participant_id: r.participant_id, workflow, inbox, order: null, seconds: null, stop_reason: null, corrections: null, source_checks: null, rows: [] };
      lists.set(id, list);
    }
    if (list.inbox !== inbox) throw new InputError(`${where}: inbox ${inbox} but ${r.participant_id} ${workflow} is inbox ${list.inbox}.`);
    const match = oneOf(r.match, MATCH_VALUES, where, 'match');
    const flags = Object.fromEntries(FLAG_COLUMNS.map((c) => [c, flag(r[c] ?? '', where, c)]));
    const key = keys[inbox][r.key_id];
    if (match === 'match' || match === 'duplicate') {
      if (!key) throw new InputError(`${where}: key_id "${r.key_id}" is not a key for inbox ${inbox} (a ${match} row needs one).`);
    }
    if (match === 'match') {
      if (list.rows.some((x) => x.match === 'match' && x.key_id === r.key_id)) {
        throw new InputError(`${where}: key ${r.key_id} is matched twice in ${r.participant_id} ${workflow}; code the second row as duplicate.`);
      }
      const need = requiredFlags(key);
      for (const c of FLAG_COLUMNS) {
        if (need.includes(c) && flags[c] === null) throw new InputError(`${where}: ${c} is blank; key ${key.key_id} needs it (1 or 0).`);
        if (!need.includes(c) && flags[c] !== null) throw new InputError(`${where}: ${c} does not apply to key ${key.key_id}; leave it blank.`);
      }
    } else if (FLAG_COLUMNS.some((c) => flags[c] !== null)) {
      throw new InputError(`${where}: a ${match} row is not scored for fields; leave ${FLAG_COLUMNS.join(', ')} blank.`);
    }
    list.rows.push({ match, key_id: r.key_id, ...flags, _line: r._line });
  }

  const scored = [];
  for (const list of lists.values()) {
    for (const d of list.rows.filter((x) => x.match === 'duplicate')) {
      if (!list.rows.some((x) => x.match === 'match' && x.key_id === d.key_id)) {
        throw new InputError(`actions line ${d._line}: duplicate of ${d.key_id} but that key has no match row in ${list.participant_id} ${list.workflow}.`);
      }
    }
    scored.push(scoreList(list, keys[list.inbox]));
  }
  scored.sort((a, b) => a.participant_id.localeCompare(b.participant_id) || WORKFLOWS.indexOf(a.workflow) - WORKFLOWS.indexOf(b.workflow));

  return {
    schema_version: 1,
    note: 'Scored from coded rows. null = N/A (zero denominator or not recorded).',
    expected_actions: Object.fromEntries(Object.entries(keys).map(([inbox, k]) => [inbox, Object.keys(k).length])),
    lists: scored,
    by_workflow: summarizeByWorkflow(scored),
    paired: pairLists(scored),
    ai_snapshot: scored.filter((l) => l.workflow === 'ai_snapshot'),
  };
}

function scoreList(list, inboxKeys) {
  const matched = list.rows.filter((x) => x.match === 'match');
  const extras = list.rows.filter((x) => x.match === 'extra').length;
  const duplicates = list.rows.filter((x) => x.match === 'duplicate').length;
  const tp = matched.length;
  const fp = extras + duplicates;
  const expected = Object.keys(inboxKeys).length;
  const fn = expected - tp;
  const count = (col) => {
    const coded = matched.filter((x) => x[col] !== null);
    return { ok: coded.filter((x) => x[col] === 1).length, n: coded.length };
  };
  const deadline = count('deadline_ok');
  const owner = count('owner_ok');
  const cond = count('condition_ok');
  const unc = count('uncertainty_preserved');
  const nod = count('no_deadline_preserved');
  const matchedIds = new Set(matched.map((x) => x.key_id));
  return {
    participant_id: list.participant_id,
    workflow: list.workflow,
    inbox: list.inbox,
    order: list.order,
    rows_listed: list.rows.length,
    tp, fp, extras, duplicates, fn, expected,
    precision: ratio(tp, tp + fp),
    recall: ratio(tp, tp + fn),
    f1: ratio(2 * tp, 2 * tp + fp + fn),
    deadline_correct: deadline.ok,
    deadline_denominator: deadline.n,
    deadline_accuracy: ratio(deadline.ok, deadline.n),
    owner_correct: owner.ok,
    owner_denominator: owner.n,
    owner_accuracy: ratio(owner.ok, owner.n),
    condition_preserved: cond.n ? cond.ok : null,
    condition_denominator: cond.n,
    uncertainty_preserved: unc.n ? unc.ok : null,
    uncertainty_denominator: unc.n,
    no_deadline_preserved: nod.n ? nod.ok : null,
    no_deadline_denominator: nod.n,
    missed_key_ids: Object.keys(inboxKeys).filter((k) => !matchedIds.has(k)),
    seconds: list.seconds,
    stop_reason: list.stop_reason,
    corrections: list.corrections,
    source_checks: list.source_checks,
  };
}

const METRICS = ['precision', 'recall', 'f1', 'deadline_accuracy', 'owner_accuracy'];

function summarizeByWorkflow(scored) {
  const out = {};
  for (const w of WORKFLOWS) {
    const ls = scored.filter((l) => l.workflow === w);
    if (!ls.length) continue;
    const entry = { n_lists: ls.length };
    for (const m of METRICS) entry[`median_${m}`] = median(ls.map((l) => l[m]));
    if (w !== 'ai_snapshot') {
      entry.median_seconds_all = median(ls.map((l) => l.seconds));
      entry.median_seconds_completed = median(ls.filter((l) => l.stop_reason === 'completed').map((l) => l.seconds));
      for (const s of STOP_REASONS) entry[`n_${s}`] = ls.filter((l) => l.stop_reason === s).length;
    }
    out[w] = entry;
  }
  return out;
}

const PAIRED_METRICS = ['precision', 'recall', 'f1', 'extras_and_duplicates', 'deadline_accuracy', 'seconds'];

function pairLists(scored) {
  const byP = new Map();
  for (const l of scored.filter((x) => STUDY_WORKFLOWS.includes(x.workflow))) {
    if (!byP.has(l.participant_id)) byP.set(l.participant_id, {});
    byP.get(l.participant_id)[l.workflow] = l;
  }
  const participants = [];
  const unpaired = [];
  for (const [pid, w] of [...byP.entries()].sort()) {
    if (!w.gmail || !w.inboxtotask) { unpaired.push(pid); continue; }
    const value = (l, m) => (m === 'extras_and_duplicates' ? l.fp : l[m]);
    const differences = {};
    for (const m of PAIRED_METRICS) {
      const a = value(w.inboxtotask, m);
      const b = value(w.gmail, m);
      differences[m] = a === null || b === null ? null : round(a - b);
    }
    participants.push({
      participant_id: pid,
      gmail_inbox: w.gmail.inbox,
      inboxtotask_inbox: w.inboxtotask.inbox,
      inboxtotask_order: w.inboxtotask.order,
      any_timeout: w.gmail.stop_reason === 'timeout' || w.inboxtotask.stop_reason === 'timeout',
      any_stopped: w.gmail.stop_reason === 'stopped' || w.inboxtotask.stop_reason === 'stopped',
      differences,
    });
  }
  const summary = {};
  for (const m of PAIRED_METRICS) {
    const d = participants.map((p) => p.differences[m]);
    const present = d.filter((x) => x !== null);
    summary[m] = {
      n: present.length,
      n_missing: d.length - present.length,
      median_difference: median(present),
      n_positive: present.filter((x) => x > 0).length,
      n_zero: present.filter((x) => x === 0).length,
      n_negative: present.filter((x) => x < 0).length,
    };
  }
  return {
    direction: 'InboxToTask minus Gmail, per participant',
    n_pairs: participants.length,
    n_pairs_with_timeout: participants.filter((p) => p.any_timeout).length,
    n_pairs_with_early_stop: participants.filter((p) => p.any_stopped).length,
    unpaired_participants: unpaired,
    participants,
    summary,
  };
}

export const LIST_COLUMNS = ['participant_id', 'workflow', 'inbox', 'order', 'rows_listed', 'tp', 'fp', 'extras', 'duplicates', 'fn', 'expected',
  'precision', 'recall', 'f1', 'deadline_correct', 'deadline_denominator', 'deadline_accuracy', 'owner_correct', 'owner_denominator', 'owner_accuracy',
  'condition_preserved', 'condition_denominator', 'uncertainty_preserved', 'uncertainty_denominator', 'no_deadline_preserved', 'no_deadline_denominator',
  'missed_key_ids', 'seconds', 'stop_reason', 'corrections', 'source_checks'];

// ---------- CLI ----------

function parseArgs(argv) {
  const args = { force: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--force') args.force = true;
    else if (['--keys', '--actions', '--sessions', '--out'].includes(a)) {
      if (!argv[i + 1] || argv[i + 1].startsWith('--')) throw new InputError(`${a} needs a file path.`);
      args[a.slice(2)] = argv[i + 1]; i += 1;
    } else throw new InputError(`Unknown argument "${a}".`);
  }
  return args;
}

function readInput(file, label, headers) {
  if (!existsSync(file)) throw new InputError(`${label}: file not found: ${file}`);
  const text = readFileSync(file, 'utf8');
  requireHeaders(headers, label, text);
  return parseCsv(text, label);
}

export function main(argv) {
  const args = parseArgs(argv);
  if (args.help) { console.log(USAGE); return; }
  const missing = ['keys', 'actions', 'sessions', 'out'].filter((k) => !args[k]);
  if (missing.length) throw new InputError(`Missing ${missing.map((m) => `--${m}`).join(', ')}.\n\n${USAGE}`);
  const outDir = path.dirname(path.resolve(args.out));
  if (!existsSync(outDir)) throw new InputError(`--out folder not found: ${outDir}`);
  const keyRows = readInput(args.keys, 'keys', ['inbox', 'key_id', 'deadline_kind', 'conditional']);
  const actionRows = readInput(args.actions, 'actions', ['participant_id', 'workflow', 'inbox', 'key_id', 'match', ...FLAG_COLUMNS]);
  const sessionRows = readInput(args.sessions, 'sessions', ['participant_id', 'workflow', 'inbox', 'order', 'seconds', 'stop_reason']);
  const summary = scoreSessions({ keyRows, actionRows, sessionRows });
  const csvOut = args.out.replace(/\.json$/i, '') + '.csv';
  for (const f of [args.out, csvOut]) {
    if (existsSync(f) && !args.force) throw new InputError(`${f} already exists; choose another --out or add --force.`);
  }
  writeFileSync(args.out, `${JSON.stringify(summary, null, 2)}\n`);
  writeFileSync(csvOut, toCsv(summary.lists, LIST_COLUMNS));
  console.log('participant workflow    inbox  TP FP FN  precision recall  F1     deadline  seconds stop');
  for (const l of summary.lists) {
    const f = (x) => (x === null ? 'N/A' : x.toFixed(2)).padEnd(7);
    console.log(`${l.participant_id.padEnd(11)} ${l.workflow.padEnd(12)} ${l.inbox}    ${String(l.tp).padStart(2)} ${String(l.fp).padStart(2)} ${String(l.fn).padStart(2)}  ${f(l.precision)}   ${f(l.recall)} ${f(l.f1)} ${f(l.deadline_accuracy)}   ${String(l.seconds ?? '-').padEnd(7)} ${l.stop_reason ?? '-'}`);
  }
  console.log(`Pairs: ${summary.paired.n_pairs} (unpaired: ${summary.paired.unpaired_participants.join(', ') || 'none'}). Wrote ${args.out} and ${csvOut}.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    if (err instanceof InputError) { console.error(`Error: ${err.message}`); process.exit(1); }
    throw err;
  }
}
