// node --test "Checkpoint 4/docs/figures/scripts/score-sessions.test.mjs"
// Inline synthetic rows only; no study data.
import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { parseCsv, scoreSessions, median, main, InputError } from './score-sessions.mjs';
import { timeChart, successChart, umuxChart, likertChart } from './score-charts.mjs';

const keys = parseCsv(`inbox,key_id,deadline_kind,conditional
A,K1,known,0
A,K2,known,1
A,K3,unresolved,0
A,K4,none,0
A,K5,not_scored,0
B,M1,known,0
B,M2,known,0`);

const sessions = parseCsv(`participant_id,workflow,inbox,order,seconds,stop_reason
P01,gmail,A,1,400,completed
P01,inboxtotask,B,2,300,timeout
P02,gmail,B,1,350,completed
P02,inboxtotask,A,2,250,completed`);

const H = 'participant_id,workflow,inbox,key_id,match,owner_ok,deadline_ok,uncertainty_preserved,condition_ok,no_deadline_preserved';
const actions = parseCsv(`${H}
P01,gmail,A,K1,match,1,1,,,
P01,gmail,A,K2,match,1,0,,1,
P01,gmail,A,K3,match,0,,1,,
P01,gmail,A,,extra,,,,,
P01,gmail,A,K1,duplicate,,,,,
P02,inboxtotask,A,K5,match,1,,,,
SNAPSHOT,ai_snapshot,B,M1,match,1,1,,,`);

const summary = scoreSessions({ keyRows: keys, actionRows: actions, sessionRows: sessions });
const list = (p, w) => summary.lists.find((l) => l.participant_id === p && l.workflow === w);

test('counts TP, FP and FN and computes P/R/F1 (hand-checked)', () => {
  const l = list('P01', 'gmail');
  // 3 matched of 5 keys; 1 extra + 1 duplicate.
  assert.deepEqual([l.tp, l.fp, l.fn], [3, 2, 2]);
  assert.equal(l.precision, 0.6); // 3/5
  assert.equal(l.recall, 0.6); // 3/5
  assert.equal(l.f1, 0.6); // 6/10
  assert.deepEqual(l.missed_key_ids, ['K4', 'K5']);
});

test('deadline accuracy excludes unresolved, none and not_scored keys', () => {
  const l = list('P01', 'gmail');
  assert.equal(l.deadline_denominator, 2); // K1, K2
  assert.equal(l.deadline_accuracy, 0.5);
  assert.equal(l.uncertainty_preserved, 1);
  assert.equal(l.condition_preserved, 1);
  assert.equal(l.owner_accuracy, 0.6667);
  // Only a not_scored key matched: deadline accuracy is N/A.
  assert.equal(list('P02', 'inboxtotask').deadline_accuracy, null);
});

test('an empty list has N/A precision and zero recall', () => {
  const l = list('P01', 'inboxtotask');
  assert.deepEqual([l.tp, l.fp, l.fn, l.precision, l.recall, l.f1], [0, 0, 2, null, 0, 0]);
});

test('paired differences are InboxToTask minus Gmail', () => {
  const p1 = summary.paired.participants.find((p) => p.participant_id === 'P01');
  assert.equal(p1.differences.seconds, -100);
  assert.equal(p1.differences.recall, -0.6);
  assert.equal(p1.differences.precision, null);
  assert.equal(p1.any_timeout, true);
  // P01 InboxToTask and P02 Gmail are empty lists, so both pairs lack precision.
  assert.equal(summary.paired.summary.precision.n_missing, 2);
  assert.equal(summary.ai_snapshot.length, 1);
});

test('rejects bad coding with a readable message', () => {
  const bad = (rows) => () => scoreSessions({ keyRows: keys, actionRows: parseCsv(`${H}\n${rows}`), sessionRows: sessions });
  assert.throws(bad('P01,gmail,A,K1,match,1,,,,'), /deadline_ok is blank/);
  assert.throws(bad('P01,gmail,A,K1,match,1,1,,,\nP01,gmail,A,K1,match,1,1,,,'), /matched twice/);
  assert.throws(bad('P01,gmail,A,K9,match,1,1,,,'), /not a key for inbox A/);
  assert.throws(bad('P01,gmail,A,K1,duplicate,,,,,'), /has no match row/);
  assert.throws(bad('P09,gmail,A,K1,match,1,1,,,'), /no sessions row/);
  assert.throws(bad('Jordan,gmail,A,K1,match,1,1,,,'), /not a coded ID/);
});

test('median handles odd, even and empty input', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([1, 2, 3, 4]), 2.5);
  assert.equal(median([null]), null);
});

test('charts are SVG documents, and questionnaire charts skip without input', () => {
  for (const svg of [timeChart(summary), successChart(summary)]) {
    assert.match(svg, /^<svg[^>]*role="img"/);
    assert.match(svg.trim(), /<\/svg>$/);
    assert.doesNotMatch(svg, /NaN|undefined/);
  }
  assert.equal(umuxChart(null), null);
  assert.equal(likertChart({}), null);
});

test('likert chart shows missing counts (field name from PR #157)', () => {
  const svg = likertChart({ likert_items: { satisfaction_gmail: { scale: [1, 5], counts: { 1: 0, 2: 1, 3: 2, 4: 1, 5: 0 }, missing: 1 } } });
  assert.match(svg, /1 missing/);
});

test('--out in a folder that does not exist is a readable error', () => {
  const out = path.join(os.tmpdir(), `no-such-folder-${process.pid}-${Date.now()}`, 'summary.json');
  assert.throws(
    () => main(['--keys', 'k.csv', '--actions', 'a.csv', '--sessions', 's.csv', '--out', out]),
    (err) => err instanceof InputError && /--out folder not found/.test(err.message),
  );
});
