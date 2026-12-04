import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { summarize } from '../../../../Checkpoint 3/app/pipeline/benchmark-score.mjs';

const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const labels = { baseline: 'Current prompt', few_shot: 'Few-shot examples', message_only: 'Message only',
  medium_thinking: 'Medium thinking', alternative_model: 'Alternative model' };
const colors = ['#285e99', '#277a70', '#b46b31', '#765aa4', '#9b3e5e'];
function chart(title, subtitle, variants, getValue, unit, maximum, source, note) {
  const width = 860, left = 225, right = 105, row = 64, top = 110, height = top + variants.length * row + 88;
  const inner = width - left - right, cap = maximum ?? Math.max(...variants.map(v => getValue(v) ?? 0), 1);
  const lines = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escape(title)}">`,
    `<rect width="${width}" height="${height}" fill="#fff"/>`,
    `<text x="35" y="38" font-family="Arial,sans-serif" font-size="23" font-weight="700" fill="#172536">${escape(title)}</text>`,
    `<text x="35" y="64" font-family="Arial,sans-serif" font-size="14" fill="#556576">${escape(subtitle)}</text>`];
  for (let i = 0; i < variants.length; i++) {
    const v = variants[i], y = top + i * row, value = getValue(v);
    lines.push(`<text x="35" y="${y + 21}" font-family="Arial,sans-serif" font-size="15" fill="#172536">${escape(labels[v.name] ?? v.name)}</text>`);
    lines.push(`<rect x="${left}" y="${y}" width="${inner}" height="28" fill="#eef1f4" rx="4"/>`);
    if (value !== null && Number.isFinite(value)) {
      const bar = Math.max(0, Math.min(inner, value / cap * inner));
      lines.push(`<rect x="${left}" y="${y}" width="${bar}" height="28" fill="${colors[i % colors.length]}" rx="4"/>`);
      lines.push(`<text x="${left + inner + 12}" y="${y + 20}" font-family="Arial,sans-serif" font-size="14" fill="#172536">${escape(unit(value))}</text>`);
    } else lines.push(`<text x="${left + inner + 12}" y="${y + 20}" font-family="Arial,sans-serif" font-size="14" fill="#556576">n/a</text>`);
  }
  lines.push(`<text x="35" y="${height - 42}" font-family="Arial,sans-serif" font-size="12" fill="#556576">${escape(source)}</text>`);
  lines.push(`<text x="35" y="${height - 23}" font-family="Arial,sans-serif" font-size="12" fill="#556576">${escape(note)}</text>`);
  lines.push('</svg>');
  return lines.join('\n') + '\n';
}

async function main() {
  const args = process.argv.slice(2);
  const adjAt = args.indexOf('--adjudication');
  const adjudicationPath = adjAt === -1 ? null : args[adjAt + 1];
  if (adjAt !== -1) args.splice(adjAt, 2);
  if (args.length < 4 || args[0] !== '--output-dir' || args[2] !== '--input' || (adjAt !== -1 && !adjudicationPath)) {
    throw new Error('Usage: node benchmark-charts.mjs --output-dir FIGURES_DIR --input RESULTS.json [RESULTS2.json ...] [--adjudication ADJUDICATION.json]');
  }
  const dir = resolve(args[1]), sources = args.slice(3), grouped = new Map();
  // With an adjudication record, F1 comes from the reviewed matches, and latency and cost are
  // summarized over successful calls (a failed call's cost is unknown, not zero).
  const adjudicated = adjudicationPath
    ? new Map(JSON.parse(await readFile(adjudicationPath, 'utf8')).adjudicatedMetrics.map(m => [m.variant, m])) : null;
  for (const source of sources) {
    const data = JSON.parse(await readFile(source, 'utf8'));
    if (data.mode !== 'LIVE_GEMINI_API' || !Array.isArray(data.variants)) throw new Error('LIVE_BENCHMARK_RESULT_REQUIRED');
    for (const variant of data.variants) {
      const group = grouped.get(variant.name) ?? { name: variant.name, rows: [], model: variant.model, pricing: data.pricing?.ratesPerMillionUsd?.[variant.model] ?? null };
      if (group.model !== variant.model) throw new Error('MODEL_MISMATCH_FOR_VARIANT');
      group.rows.push(...variant.rows); grouped.set(variant.name, group);
    }
  }
  const variants = ['baseline', 'few_shot', 'message_only', 'medium_thinking', 'alternative_model']
    .filter(name => grouped.has(name)).map(name => {
      const group = grouped.get(name);
      if (!adjudicated) return { name, summary: summarize(group.rows, group.pricing) };
      const reviewed = adjudicated.get(name);
      if (!reviewed || reviewed.missingDecision.length) throw new Error('ADJUDICATION_INCOMPLETE_FOR_VARIANT');
      const successful = summarize(group.rows.filter(r => r.status === 'extracted'), group.pricing);
      return { name, summary: { ...successful, f1: reviewed.f1, cases: group.rows.length } };
    });
  if (!variants.length) throw new Error('NO_VARIANTS');
  const note = adjudicated
    ? 'Adjudicated task matches; latency and cost over successful calls; cost is an estimate, not an invoice.'
    : 'Provisional automated matching; adjudicate flagged cases before reporting final accuracy.';
  const sourceNote = `Source: ${sources.map(s => basename(s)).join(', ')}; n=${variants[0].summary.cases} case-runs for ${labels[variants[0].name] ?? variants[0].name}.`;
  await mkdir(dir, { recursive: true });
  const files = [
    ['ablation-f1.svg', chart('End-to-end task F1', adjudicated ? 'Adjudicated matches; failed calls count as missed actions' : 'Failed calls count as missed actions; see result JSON for completed-only F1', variants,
      v => v.summary.f1, x => `${(x * 100).toFixed(1)}%`, 1, sourceNote, note)],
    ['ablation-latency.svg', chart('Median latency per case', adjudicated ? 'Successful calls only' : 'Successful and failed pipeline attempts', variants,
      v => v.summary.medianLatencyMs, x => `${(x / 1000).toFixed(1)} s`, null, sourceNote, note)],
    ['ablation-cost.svg', chart('Estimated paid-tier cost per email', adjudicated ? 'USD at the recorded model price; successful calls only' : 'USD at the recorded model price; unknown usage appears as n/a', variants,
      v => v.summary.estimatedCostPerEmailUsd, x => `$${x.toFixed(4)}`, null, sourceNote, note)],
  ];
  const contextVariants = ['baseline', 'message_only'].filter(name => grouped.has(name)).map(name => {
    const group = grouped.get(name), rows = group.rows.filter(r => r.contextCount > 0);
    return rows.length ? { name, summary: summarize(rows, group.pricing) } : null;
  }).filter(Boolean);
  if (contextVariants.length === 2) files.push(['ablation-context-f1.svg',
    chart('Thread-context ablation', 'Only cases with earlier thread messages; all other settings held fixed', contextVariants,
      v => v.summary.f1, x => `${(x * 100).toFixed(1)}%`, 1,
      `Source: ${sources.map(s => basename(s)).join(', ')}; n=${contextVariants[0].summary.cases} context-bearing case-runs.`,
      'Provisional automated matching; adjudicate flagged cases before reporting final accuracy.')]);
  for (const [name, svg] of files) await writeFile(resolve(dir, name), svg);
  console.log(JSON.stringify({ generated: files.map(([name]) => resolve(dir, name)), source: sources.map(s => basename(s)) }));
}
main().catch(e => { console.error(e.message ?? 'CHART_GENERATION_FAILED'); process.exitCode = 1; });
