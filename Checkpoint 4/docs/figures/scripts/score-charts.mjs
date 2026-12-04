#!/usr/bin/env node
// Draws the study charts as standalone SVG files.
// Inputs: session and/or questionnaire summary JSON. A chart whose input is missing is skipped;
// nothing is drawn from placeholder numbers.
// Node ESM, no dependencies.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const USAGE = `Usage:
  node score-charts.mjs [--sessions <summary.json>] [--questionnaire <questionnaire-summary.json>]
                        --out-dir <folder> [--force]

Writes time-on-task.svg and task-success.svg from a session summary, and umux-lite.svg and
likert.svg from a questionnaire summary. Supply at least one summary. Refuses to overwrite an existing
SVG unless --force is given. Write to Checkpoint 4/docs/figures/ only for real study data.`;

class InputError extends Error {}

// Light theme from the dataviz reference palette.
const INK = '#191919';
const INK_2 = '#666666';
const GRID = '#e5e5e5';
const POINT = '#257de0';
const LINK = '#9c9c9c';
const REF = '#f47230';
const RAMP = ['#84b9f3', '#6aabf1', '#519ced', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];
const FONT = 'font-family="system-ui, -apple-system, Segoe UI, sans-serif"';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmtNum = (x, digits = 2) => (x === null || x === undefined ? 'N/A' : Number(x.toFixed(digits)).toString());

function svgDoc(id, width, height, title, desc, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${id}-title ${id}-desc" ${FONT}>
<title id="${id}-title">${esc(title)}</title>
<desc id="${id}-desc">${esc(desc)}</desc>
<rect width="${width}" height="${height}" fill="#ffffff"/>
<text x="16" y="24" font-size="15" font-weight="600" fill="${INK}">${esc(title)}</text>
${body}
</svg>
`;
}

function median(values) {
  const v = values.filter((x) => x !== null && x !== undefined).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

// One panel: Gmail on the left, InboxToTask on the right, one line per participant.
function pairedPanel({ x0, y0, w, h, title, yMin, yMax, ticks, fmt, pairs, refs = [] }) {
  const top = y0 + 28;
  const bottom = y0 + h - 36;
  const left = x0 + 44;
  const right = x0 + w - 40;
  const xs = { gmail: left + (right - left) * 0.22, inboxtotask: left + (right - left) * 0.78 };
  const y = (v) => bottom - ((v - yMin) / (yMax - yMin)) * (bottom - top);
  const out = [`<text x="${x0 + 8}" y="${y0 + 14}" font-size="13" font-weight="600" fill="${INK}">${esc(title)}</text>`];
  for (const t of ticks) {
    out.push(`<line x1="${left}" x2="${right}" y1="${y(t)}" y2="${y(t)}" stroke="${GRID}" stroke-width="1"/>`);
    out.push(`<text x="${left - 6}" y="${y(t) + 4}" font-size="11" fill="${INK_2}" text-anchor="end">${esc(fmt(t))}</text>`);
  }
  out.push(`<text x="${xs.gmail}" y="${bottom + 20}" font-size="12" fill="${INK_2}" text-anchor="middle">Gmail</text>`);
  out.push(`<text x="${xs.inboxtotask}" y="${bottom + 20}" font-size="12" fill="${INK_2}" text-anchor="middle">InboxToTask</text>`);
  refs.forEach((r, i) => {
    if (r.value === null || r.value === undefined) return;
    out.push(`<line x1="${left}" x2="${right}" y1="${y(r.value)}" y2="${y(r.value)}" stroke="${REF}" stroke-width="2" stroke-dasharray="${i ? '2 3' : '6 4'}"/>`);
    out.push(`<text x="${left + 4}" y="${y(r.value) - 4}" font-size="10" fill="${INK}">${esc(r.label)}</text>`);
  });
  for (const p of pairs) {
    if (p.gmail !== null && p.inboxtotask !== null) {
      out.push(`<line x1="${xs.gmail}" x2="${xs.inboxtotask}" y1="${y(p.gmail)}" y2="${y(p.inboxtotask)}" stroke="${LINK}" stroke-width="1.5"/>`);
    }
  }
  for (const p of pairs) {
    for (const wf of ['gmail', 'inboxtotask']) {
      if (p[wf] === null) continue;
      const open = p.open?.[wf];
      out.push(`<circle cx="${xs[wf]}" cy="${y(p[wf])}" r="4.5" fill="${open ? '#ffffff' : POINT}" stroke="${open ? POINT : '#ffffff'}" stroke-width="2"><title>${esc(`${p.id}, ${wf === 'gmail' ? 'Gmail' : 'InboxToTask'}: ${fmt(p[wf])}${open ? ` (${open})` : ''}`)}</title></circle>`);
    }
    if (p.inboxtotask !== null) out.push(`<text x="${xs.inboxtotask + 9}" y="${y(p.inboxtotask) + 4}" font-size="10" fill="${INK_2}">${esc(p.id)}</text>`);
  }
  for (const wf of ['gmail', 'inboxtotask']) {
    const m = median(pairs.map((p) => p[wf]));
    if (m === null) continue;
    out.push(`<line x1="${xs[wf] - 16}" x2="${xs[wf] + 16}" y1="${y(m)}" y2="${y(m)}" stroke="${INK}" stroke-width="2.5"/>`);
    out.push(`<text x="${xs[wf] - 20}" y="${y(m) + 4}" font-size="10" fill="${INK}" text-anchor="end">median ${esc(fmt(m))}</text>`);
  }
  return out.join('\n');
}

function pairsFrom(summary, metric, openReasons = false) {
  const byP = new Map();
  for (const l of summary.lists.filter((x) => x.workflow === 'gmail' || x.workflow === 'inboxtotask')) {
    if (!byP.has(l.participant_id)) byP.set(l.participant_id, { id: l.participant_id, gmail: null, inboxtotask: null, open: {}, has: {} });
    const p = byP.get(l.participant_id);
    p[l.workflow] = l[metric];
    p.has[l.workflow] = true;
    if (openReasons && l.stop_reason && l.stop_reason !== 'completed') p.open[l.workflow] = l.stop_reason;
  }
  return [...byP.values()].sort((a, b) => a.id.localeCompare(b.id));
}

function describePairs(pairs, fmt) {
  const show = (p, wf) => (!p.has?.[wf] ? 'no session' : p[wf] === null ? 'N/A' : fmt(p[wf]));
  return pairs.map((p) => `${p.id}: Gmail ${show(p, 'gmail')}${p.open.gmail ? ` (${p.open.gmail})` : ''}, InboxToTask ${show(p, 'inboxtotask')}${p.open.inboxtotask ? ` (${p.open.inboxtotask})` : ''}`).join('; ');
}

export function timeChart(summary) {
  const pairs = pairsFrom(summary, 'seconds', true).map((p) => ({
    ...p, gmail: p.gmail === null ? null : p.gmail / 60, inboxtotask: p.inboxtotask === null ? null : p.inboxtotask / 60,
  }));
  if (!pairs.length) return null;
  const maxMin = Math.max(8, Math.ceil(Math.max(...pairs.flatMap((p) => [p.gmail ?? 0, p.inboxtotask ?? 0]))));
  const step = maxMin <= 10 ? 2 : 5;
  const yMax = Math.ceil(maxMin / step) * step;
  const ticks = [];
  for (let t = 0; t <= yMax; t += step) ticks.push(t);
  const fmt = (v) => `${fmtNum(v, 1)} min`;
  const body = pairedPanel({ x0: 16, y0: 40, w: 440, h: 360, title: 'Minutes from Begin to end of Task 1', yMin: 0, yMax, ticks, fmt, pairs })
    + `\n<text x="16" y="428" font-size="11" fill="${INK_2}">Filled dot: completed. Open dot: timeout or early stop. Line joins one participant's two sessions.</text>`;
  const desc = `Paired time on task, Gmail versus InboxToTask, ${pairs.length} participants. ${describePairs(pairs, fmt)}.`;
  return svgDoc('time', 472, 440, 'Time on task by workflow', desc, body);
}

export function successChart(summary) {
  const metrics = [['precision', 'Precision'], ['recall', 'Recall'], ['f1', 'F1']];
  const pairs0 = pairsFrom(summary, 'recall');
  if (!pairs0.length) return null;
  const fmt = (v) => fmtNum(v, 2);
  const refs = (m) => (summary.ai_snapshot ?? []).map((s) => ({
    label: `AI snapshot${s.participant_id === 'SNAPSHOT' ? '' : ` ${s.participant_id}`}, Inbox ${s.inbox}: ${fmt(s[m])}`, value: s[m],
  }));
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  let body = '';
  const desc = [];
  metrics.forEach(([m, label], i) => {
    const pairs = pairsFrom(summary, m);
    body += pairedPanel({ x0: 16 + i * 300, y0: 40, w: 290, h: 340, title: label, yMin: 0, yMax: 1, ticks, fmt, pairs, refs: refs(m) }) + '\n';
    desc.push(`${label}: ${describePairs(pairs, fmt)}; ${refs(m).map((r) => r.label).join('; ') || 'no AI snapshot'}`);
  });
  body += `<text x="16" y="406" font-size="11" fill="${INK_2}">Final saved list scored against the answer key. Dashed lines: AI starting suggestions scored with the same rules. N/A values are not drawn.</text>`;
  return svgDoc('success', 932, 420, 'Task 1 success by workflow', desc.join('. ') + '.', body);
}

export function umuxChart(q) {
  const people = q?.umux_lite?.participants;
  if (!Array.isArray(people) || !people.length) return null;
  const rowH = 26;
  const top = 64;
  const left = 80;
  const right = 520;
  const x = (v) => left + ((v - 1) / 6) * (right - left);
  const height = top + people.length * rowH + 56;
  const out = [];
  for (let t = 1; t <= 7; t += 1) {
    out.push(`<line x1="${x(t)}" x2="${x(t)}" y1="${top - 10}" y2="${top + people.length * rowH - 10}" stroke="${GRID}"/>`);
    out.push(`<text x="${x(t)}" y="${top + people.length * rowH + 8}" font-size="11" fill="${INK_2}" text-anchor="middle">${t}</text>`);
  }
  people.forEach((p, i) => {
    const cy = top + i * rowH;
    out.push(`<text x="${left - 10}" y="${cy + 4}" font-size="11" fill="${INK_2}" text-anchor="end">${esc(p.participant_id)}</text>`);
    if (p.umux_mean_1_7 === null || p.umux_mean_1_7 === undefined) {
      out.push(`<text x="${left + 4}" y="${cy + 4}" font-size="11" fill="${INK_2}">no score (an item is missing)</text>`);
    } else {
      out.push(`<circle cx="${x(p.umux_mean_1_7)}" cy="${cy}" r="5" fill="${POINT}" stroke="#ffffff" stroke-width="2"><title>${esc(`${p.participant_id}: ${p.umux_mean_1_7}`)}</title></circle>`);
    }
  });
  const med = median(people.map((p) => p.umux_mean_1_7));
  if (med !== null) {
    out.push(`<line x1="${x(med)}" x2="${x(med)}" y1="${top - 18}" y2="${top + people.length * rowH - 10}" stroke="${INK}" stroke-width="2" stroke-dasharray="4 3"/>`);
    out.push(`<text x="${x(med)}" y="${top - 22}" font-size="11" fill="${INK}" text-anchor="middle">median ${fmtNum(med, 2)}</text>`);
  }
  out.push(`<text x="${(left + right) / 2}" y="${top + people.length * rowH + 26}" font-size="11" fill="${INK_2}" text-anchor="middle">UMUX-Lite mean, 1–7 (InboxToTask)</text>`);
  const desc = `UMUX-Lite mean on the 1–7 scale per participant. ${people.map((p) => `${p.participant_id}: ${p.umux_mean_1_7 ?? 'no score'}`).join('; ')}. Median ${med === null ? 'N/A' : fmtNum(med, 2)}.`;
  return svgDoc('umux', 560, height, 'UMUX-Lite per participant', desc, out.join('\n'));
}

export function likertChart(q) {
  const items = Object.entries(q?.likert_items ?? {}).filter(([, v]) => v && v.counts);
  if (!items.length) return null;
  const left = 190;
  const right = 640;
  const top = 76;
  const rowH = 34;
  const maxN = Math.max(...items.map(([, v]) => Object.values(v.counts).reduce((a, b) => a + b, 0)), 1);
  const scaleW = (right - left) / maxN;
  const out = [];
  const maxOptions = Math.max(...items.map(([, v]) => Object.keys(v.counts).length));
  const colorFor = (idx, n) => RAMP[n === 1 ? 3 : Math.round((idx * (RAMP.length - 1)) / (n - 1))];
  // Legend: shared for the longest scale; shorter scales use the same light-to-dark order.
  for (let i = 0; i < maxOptions; i += 1) {
    out.push(`<rect x="${left + i * 44}" y="40" width="12" height="12" rx="2" fill="${colorFor(i, maxOptions)}"/>`);
    out.push(`<text x="${left + i * 44 + 16}" y="50" font-size="11" fill="${INK_2}">${i + 1}</text>`);
  }
  out.push(`<text x="${left - 8}" y="50" font-size="11" fill="${INK_2}" text-anchor="end">Response (low to high)</text>`);
  const desc = [];
  items.forEach(([name, v], row) => {
    const y = top + row * rowH;
    const opts = Object.keys(v.counts).sort((a, b) => Number(a) - Number(b));
    out.push(`<text x="${left - 8}" y="${y + 15}" font-size="11" fill="${INK}" text-anchor="end">${esc(name)}</text>`);
    let x = left;
    opts.forEach((o, i) => {
      const n = v.counts[o];
      if (!n) return;
      const w = n * scaleW;
      const fill = colorFor(i, opts.length);
      out.push(`<rect x="${x}" y="${y}" width="${Math.max(w - 2, 1)}" height="22" fill="${fill}"><title>${esc(`${name}, response ${o}: ${n}`)}</title></rect>`);
      if (w >= 18) out.push(`<text x="${x + (w - 2) / 2}" y="${y + 15}" font-size="11" fill="${RAMP.indexOf(fill) <= 2 ? '#0b0b0b' : '#ffffff'}" text-anchor="middle">${n}</text>`);
      x += w;
    });
    const missing = v.missing ?? null;
    if (missing) out.push(`<text x="${x + 6}" y="${y + 15}" font-size="10" fill="${INK_2}">${missing} missing</text>`);
    desc.push(`${name} (scale ${v.scale?.join('–') ?? opts[0] + '–' + opts.at(-1)}): ${opts.map((o) => `${o}: ${v.counts[o]}`).join(', ')}${missing ? `, ${missing} missing` : ''}`);
  });
  const height = top + items.length * rowH + 30;
  out.push(`<text x="16" y="${height - 10}" font-size="11" fill="${INK_2}">Bar length is the number of participants. Each item keeps its own scale (1–5 or 1–7).</text>`);
  return svgDoc('likert', 680, height, 'Questionnaire item responses', `Response counts per item. ${desc.join('. ')}.`, out.join('\n'));
}

function parseArgs(argv) {
  const args = { force: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--force') args.force = true;
    else if (['--sessions', '--questionnaire', '--out-dir'].includes(a)) {
      if (!argv[i + 1] || argv[i + 1].startsWith('--')) throw new InputError(`${a} needs a path.`);
      args[a.slice(2)] = argv[i + 1]; i += 1;
    } else throw new InputError(`Unknown argument "${a}".`);
  }
  return args;
}

function readJson(file, label) {
  if (!existsSync(file)) throw new InputError(`${label}: file not found: ${file}`);
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch (e) { throw new InputError(`${label}: not valid JSON (${e.message}).`); }
}

export function main(argv) {
  const args = parseArgs(argv);
  if (args.help) { console.log(USAGE); return; }
  if ((!args.sessions && !args.questionnaire) || !args['out-dir']) throw new InputError(`A summary and --out-dir are required.\n\n${USAGE}`);
  const summary = args.sessions ? readJson(args.sessions, 'sessions') : null;
  if (summary && !Array.isArray(summary.lists)) throw new InputError('sessions: no "lists" array; pass the JSON written by score-sessions.mjs.');
  const q = args.questionnaire ? readJson(args.questionnaire, 'questionnaire') : null;
  const charts = [
    ['time-on-task.svg', summary ? timeChart(summary) : null],
    ['task-success.svg', summary ? successChart(summary) : null],
    ['umux-lite.svg', q ? umuxChart(q) : null],
    ['likert.svg', q ? likertChart(q) : null],
  ];
  mkdirSync(args['out-dir'], { recursive: true });
  for (const [name, svg] of charts) {
    const file = path.join(args['out-dir'], name);
    if (!svg) { console.log(`skipped ${name} (no input for it)`); continue; }
    if (existsSync(file) && !args.force) throw new InputError(`${file} already exists; add --force to replace it.`);
    writeFileSync(file, svg);
    console.log(`wrote ${file}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    if (err instanceof InputError) { console.error(`Error: ${err.message}`); process.exit(1); }
    throw err;
  }
}
