// Study click log: pure rules for the study link, browser storage and CSV export.
// No network and no DOM; the click listener itself is checked in a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendEvent, cleanText, clearStudyLog, csvField, csvFileName, EVENTS_KEY, loadEvents, loadPrevious, loadSession, MAX_EVENTS,
  parseStudyParams, PREVIOUS_KEY, SESSION_KEY, startSession, toCsv,
} from '../app/web/src/studyLog.ts';

function memoryStore() {
  const map = new Map();
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

const t0 = new Date('2026-12-03T15:00:00.000Z');
const later = (s) => new Date(t0.getTime() + s * 1000);
const target = { input: 'pointer', screen: 'Tasks', tabs: 'Tasks › Suggestions', dialog: '', item: 'Upload storyboard', control: 'button', label: 'Move to Active', state: '' };

test('study link needs a P-number and inbox A or B', () => {
  assert.deepEqual(parseStudyParams('?study=P03&inbox=A'), { participant: 'P03', inbox: 'A' });
  assert.deepEqual(parseStudyParams('?study=p12&inbox=b'), { participant: 'P12', inbox: 'B' });
  for (const bad of ['', '?study=P03', '?inbox=A', '?study=P3&inbox=A', '?study=P003&inbox=A', '?study=P03&inbox=C', '?study=Jordan&inbox=A']) {
    assert.equal(parseStudyParams(bad), null, bad);
  }
});

test('no link and no stored session means study mode stays off', () => {
  const store = memoryStore();
  assert.equal(startSession(store, '', t0), null);
  assert.equal(store.map.size, 0);
});

test('a session survives the sign-in redirect and restarts for a new participant', () => {
  const store = memoryStore();
  const first = startSession(store, '?study=P01&inbox=A', t0);
  assert.equal(first.startedAt, t0.toISOString());
  appendEvent(store, first, 'load', null, later(1));
  // The Google redirect returns without the parameters: same session, rows kept.
  assert.deepEqual(startSession(store, '', later(30)), first);
  // Reopening the same link does not reset the clock or the rows.
  assert.deepEqual(startSession(store, '?study=P01&inbox=A', later(60)), first);
  assert.equal(loadEvents(store).length, 1);
  // A different participant starts clean; the earlier rows are kept, not lost.
  const second = startSession(store, '?study=P02&inbox=A', later(90));
  assert.equal(second.participant, 'P02');
  assert.equal(loadEvents(store).length, 0);
  assert.deepEqual(loadSession(store), second);
  const previous = loadPrevious(store);
  assert.equal(previous.session.participant, 'P01');
  assert.equal(previous.events.length, 1);
  // Ending study mode removes everything.
  clearStudyLog(store);
  for (const key of [SESSION_KEY, EVENTS_KEY, PREVIOUS_KEY]) assert.equal(store.getItem(key), null);
});

test('unreadable storage is treated as empty, not as an error', () => {
  const store = memoryStore();
  store.setItem(SESSION_KEY, '{not json');
  store.setItem(EVENTS_KEY, '{"also": "not an array"}');
  assert.equal(loadSession(store), null);
  assert.deepEqual(loadEvents(store), []);
});

test('rows are numbered and timed from the session start', () => {
  const store = memoryStore();
  const session = startSession(store, '?study=P04&inbox=B', t0);
  appendEvent(store, session, 'load', null, later(0));
  appendEvent(store, session, 'click', target, later(12.34));
  appendEvent(store, session, 'mark', { label: 'facilitator mark' }, later(20));
  const rows = loadEvents(store);
  assert.deepEqual(rows.map((r) => r.seq), [1, 2, 3]);
  assert.deepEqual(rows.map((r) => r.seconds), [0, 12.3, 20]);
  assert.equal(rows[1].label, 'Move to Active');
  assert.equal(rows[1].item, 'Upload storyboard');
  assert.equal(rows[2].kind, 'mark');
  assert.equal(rows[2].control, '');
});

test('the log stops at its cap and reports it', () => {
  const store = memoryStore();
  const session = startSession(store, '?study=P05&inbox=A', t0);
  store.setItem(EVENTS_KEY, JSON.stringify(Array.from({ length: MAX_EVENTS }, (_, i) => ({ seq: i + 1 }))));
  assert.equal(appendEvent(store, session, 'click', target, later(1)), false);
  assert.equal(loadEvents(store).length, MAX_EVENTS);
});

test('a refused storage write is reported, not thrown', () => {
  const store = memoryStore();
  const session = startSession(store, '?study=P06&inbox=A', t0);
  store.setItem = () => { throw new Error('QuotaExceededError'); };
  assert.equal(appendEvent(store, session, 'click', target, later(1)), false);
});

test('CSV quotes every field and defuses spreadsheet formulas', () => {
  assert.equal(csvField('Move to Active'), '"Move to Active"');
  assert.equal(csvField('Say "hi", then go'), '"Say ""hi"", then go"');
  for (const risky of ['=SUM(A1)', '+1', '-2', '@cmd', '\tx']) {
    assert.ok(csvField(risky).startsWith(`"'`), risky);
  }
  assert.equal(csvField(12.3), '"12.3"');
});

test('CSV has a header and one row per event', () => {
  const store = memoryStore();
  const session = startSession(store, '?study=P07&inbox=B', t0);
  appendEvent(store, session, 'click', { ...target, label: 'Complete, then "undo"' }, later(5));
  const csv = toCsv(session, loadEvents(store));
  const lines = csv.trimEnd().split('\r\n');
  assert.equal(lines[0], 'participant,inbox,seq,time,seconds,event,input,screen,tabs,dialog,item,control,label,state');
  assert.equal(lines.length, 2);
  assert.ok(lines[1].startsWith('"P07","B","1","2026-12-03T15:00:05.000Z","5","click","pointer","Tasks"'));
  assert.ok(lines[1].includes('"Complete, then ""undo"""'));
});

test('file name carries participant, inbox and local date', () => {
  assert.equal(csvFileName({ participant: 'P08', inbox: 'A', startedAt: '' }, new Date(2026, 11, 4, 9)), 'P08-A-2026-12-04.csv');
});

test('email addresses in labels are replaced', () => {
  assert.equal(cleanText('Remove noah.lee@example.edu'), 'Remove [address]');
  assert.equal(cleanText('From Leo <leo@example.edu>, Dec 16'), 'From Leo <[address]>, Dec 16');
});

test('labels are flattened and shortened', () => {
  assert.equal(cleanText('  Move\n   to   Active '), 'Move to Active');
  assert.equal(cleanText(null), '');
  const long = cleanText('x'.repeat(200));
  assert.equal(long.length, 80);
  assert.ok(long.endsWith('…'));
});
