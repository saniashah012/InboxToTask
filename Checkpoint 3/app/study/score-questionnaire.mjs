#!/usr/bin/env node

import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ITEMS = {
  satisfaction_gmail: { label: 'satisfaction_gmail', min: 1, max: 5, pair: 'satisfaction' },
  satisfaction_inboxtotask: { label: 'satisfaction_inboxtotask', min: 1, max: 5, pair: 'satisfaction' },
  organization_gmail: { label: 'organization_gmail', min: 1, max: 7, pair: 'organization' },
  organization_inboxtotask: { label: 'organization_inboxtotask', min: 1, max: 7, pair: 'organization' },
  mental_effort_gmail: { label: 'mental_effort_gmail', min: 1, max: 7, pair: 'mental_effort' },
  mental_effort_inboxtotask: { label: 'mental_effort_inboxtotask', min: 1, max: 7, pair: 'mental_effort' },
  umux_capabilities: { label: 'umux_capabilities', min: 1, max: 7 },
  umux_easy: { label: 'umux_easy', min: 1, max: 7 },
};

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const source = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') { field += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && field === '') quoted = true;
    else if (char === ',') { row.push(field); field = ''; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') i += 1;
      row.push(field); field = '';
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
    } else field += char;
  }
  if (quoted) throw new Error('CSV has an unclosed quoted field.');
  row.push(field);
  if (row.some((cell) => cell !== '')) rows.push(row);
  if (rows.length === 0) throw new Error('CSV is empty.');

  const headers = rows.shift().map((header) => header.trim());
  if (headers.some((header) => !header)) throw new Error('CSV headers must not be blank.');
  if (new Set(headers).size !== headers.length) throw new Error('CSV headers must be unique.');
  return rows.map((cells, index) => {
    if (cells.length !== headers.length) throw new Error(`CSV row ${index + 2} has ${cells.length} fields; expected ${headers.length}.`);
    return Object.fromEntries(headers.map((header, column) => [header, cells[column].trim()]));
  });
}

export function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return round(sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2);
}

function round(value) { return Math.round((value + Number.EPSILON) * 100) / 100; }

function rating(value, header, bounds, participantId) {
  if (value === '') return null;
  if (!/^\d+$/.test(value) || Number(value) < bounds.min || Number(value) > bounds.max) {
    throw new Error(`${participantId}: ${header} must be blank or an integer from ${bounds.min} to ${bounds.max}.`);
  }
  return Number(value);
}

function distribution(values, min, max) {
  const present = values.filter((value) => value !== null);
  const counts = Object.fromEntries(Array.from({ length: max - min + 1 }, (_, i) => [String(min + i), 0]));
  for (const value of present) counts[String(value)] += 1;
  return {
    n: present.length,
    missing: values.length - present.length,
    mean: present.length ? round(present.reduce((sum, value) => sum + value, 0) / present.length) : null,
    median: median(present),
    counts,
  };
}

export function scoreQuestionnaire(rows) {
  if (!rows.length) throw new Error('CSV contains a header but no participant rows.');
  const headers = Object.keys(rows[0]);
  if (!headers.includes('participant_id')) throw new Error('CSV must include a participant_id column.');
  for (const required of ['umux_capabilities', 'umux_easy']) {
    if (!headers.includes(required)) throw new Error(`CSV must include the ${required} column (leave unanswered values blank).`);
  }

  const seen = new Set();
  const scored = rows.map((row) => {
    const id = row.participant_id;
    if (!/^P\d{2,}$/.test(id)) throw new Error(`Invalid participant_id ${JSON.stringify(id)}; use a coded ID such as P01.`);
    if (seen.has(id)) throw new Error(`Duplicate participant_id ${id}; provide one consolidated row per participant.`);
    seen.add(id);
    const ratings = {};
    for (const [header, bounds] of Object.entries(ITEMS)) {
      if (headers.includes(header)) ratings[header] = rating(row[header] ?? '', header, bounds, id);
    }
    const { umux_capabilities: capabilities, umux_easy: ease } = ratings;
    const mean = capabilities === null || ease === null ? null : round((capabilities + ease) / 2);
    // UMUX-Lite's commonly used SUS-equivalent regression; the study protocol
    // separately specifies reporting the raw mean on its original 1–7 scale.
    const susEquivalent = mean === null ? null : round(0.65 * (((capabilities + ease - 2) * 100) / 12) + 22.9);
    return { participant_id: id, ratings, umux_mean_1_7: mean, umux_sus_equivalent_0_100: susEquivalent };
  });

  const likert = {};
  for (const [header, bounds] of Object.entries(ITEMS)) {
    if (headers.includes(header)) likert[header] = { scale: [bounds.min, bounds.max], ...distribution(scored.map((person) => person.ratings[header]), bounds.min, bounds.max) };
  }
  const paired = {};
  for (const [name, conditionA, conditionB] of [
    ['satisfaction', 'satisfaction_gmail', 'satisfaction_inboxtotask'],
    ['organization', 'organization_gmail', 'organization_inboxtotask'],
    ['mental_effort', 'mental_effort_gmail', 'mental_effort_inboxtotask'],
  ]) {
    if (!headers.includes(conditionA) || !headers.includes(conditionB)) continue;
    const differences = scored.map((person) => {
      const a = person.ratings[conditionA]; const b = person.ratings[conditionB];
      return a === null || b === null ? null : round(b - a);
    });
    const complete = differences.filter((value) => value !== null);
    paired[name] = {
      difference: 'InboxToTask minus Gmail',
      n: complete.length,
      missing: differences.length - complete.length,
      median_difference: median(complete),
      participant_differences: scored.map((person, index) => ({ participant_id: person.participant_id, difference: differences[index] })),
    };
  }

  const umuxMeans = scored.map((person) => person.umux_mean_1_7).filter((value) => value !== null);
  const susScores = scored.map((person) => person.umux_sus_equivalent_0_100).filter((value) => value !== null);
  return {
    schema_version: 1,
    participant_count: scored.length,
    umux_lite: {
      items: ['umux_capabilities', 'umux_easy'],
      mean_scale: '1–7',
      n_scored: umuxMeans.length,
      n_missing: scored.length - umuxMeans.length,
      group_mean: umuxMeans.length ? round(umuxMeans.reduce((sum, value) => sum + value, 0) / umuxMeans.length) : null,
      group_median: median(umuxMeans),
      sus_equivalent_0_100_mean: susScores.length ? round(susScores.reduce((sum, value) => sum + value, 0) / susScores.length) : null,
      participants: scored.map(({ participant_id, umux_mean_1_7, umux_sus_equivalent_0_100 }) => ({ participant_id, umux_mean_1_7, umux_sus_equivalent_0_100 })),
    },
    likert_items: likert,
    paired_comparisons: paired,
  };
}

async function main(args) {
  const outIndex = args.indexOf('--out');
  if (args.length !== 3 || outIndex !== 1 || !args[0] || !args[2] || args[2].startsWith('--')) {
    throw new Error('Usage: node study/score-questionnaire.mjs <anonymized-export.csv> --out <summary.json>');
  }
  const rows = parseCsv(await readFile(args[0], 'utf8'));
  const summary = scoreQuestionnaire(rows);
  await writeFile(args[outIndex + 1], `${JSON.stringify(summary, null, 2)}\n`, { flag: 'wx' });
  console.log(`Wrote coded questionnaire summary for ${summary.participant_count} participants to ${args[outIndex + 1]}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main(process.argv.slice(2)).catch((error) => { console.error(error.message); process.exitCode = 1; });
}
