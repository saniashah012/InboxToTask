import { readFile, mkdir, writeFile, access, unlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extract, PipelineError } from './core.mjs';
import { createGeminiGenerator } from './gemini.mjs';
import { checkFiles } from './check-fixtures.mjs';
import { scoreCase, summarize } from './benchmark-score.mjs';

const FIXTURES = new URL('../../tests/fixtures/issue-73-set1/', import.meta.url);
const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const DEFAULT_PAIR = [new URL('cp4-heldout-set1-inbox.json', FIXTURES), new URL('cp4-heldout-set1-expected.json', FIXTURES)];
const VARIANTS = ['baseline', 'few_shot', 'message_only', 'medium_thinking', 'alternative_model'];
// Standard paid-tier text prices, USD per million tokens, checked December 3, 2026.
// The run records these estimates; actual billing/free-tier charges may differ.
const PRICES = { 'gemini-3.8-flash': { input: 0.75, cachedInput: 0.075, output: 3.75 },
  'gemini-3.6-flash': { input: 0.75, cachedInput: 0.075, output: 3.75 } };
const PRICE_SOURCE = 'https://ai.google.dev/gemini-api/docs/pricing/';
const readJson = async path => JSON.parse(await readFile(path, 'utf8'));
const sleep = ms => new Promise(done => setTimeout(done, ms));
function usage() {
  console.log('Usage: npm run benchmark -- [--variant all|baseline|few_shot|message_only|medium_thinking|alternative_model] [--pair inbox.json expected.json]... [--case ID] [--runs 3] [--alternative-model MODEL] [--delay-ms 20000] [--live --max-calls N --out results.json]');
}
function args() {
  const options = { variant: 'all', pairs: [], runs: 3, alternativeModel: 'gemini-3.6-flash', delayMs: 20000, live: false };
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help') { usage(); process.exit(0); }
    if (arg === '--live') options.live = true;
    else if (arg === '--pair' && argv[i + 2]) options.pairs.push([resolve(argv[++i]), resolve(argv[++i])]);
    else if (['--variant', '--case', '--runs', '--alternative-model', '--delay-ms', '--max-calls', '--out'].includes(arg) && argv[i + 1]) {
      const key = { '--alternative-model': 'alternativeModel', '--delay-ms': 'delayMs', '--max-calls': 'maxCalls' }[arg] ?? arg.slice(2);
      options[key] = ['runs', 'delayMs', 'maxCalls'].includes(key) ? Number(argv[++i]) : argv[++i];
    } else throw new Error('INVALID_BENCHMARK_ARGUMENTS');
  }
  if (!['all', ...VARIANTS].includes(options.variant) || !/^[a-z0-9.-]+$/.test(options.alternativeModel)
    || !Number.isInteger(options.runs) || options.runs < 1 || options.runs > 10
    || !Number.isInteger(options.delayMs) || options.delayMs < 0 || options.delayMs > 120000) throw new Error('INVALID_BENCHMARK_ARGUMENTS');
  if (options.live && (!options.out || !Number.isInteger(options.maxCalls) || options.maxCalls < 1)) throw new Error('LIVE_REQUIRES_OUT_AND_MAX_CALLS');
  if (!options.live && (options.out || options.maxCalls)) throw new Error('OUTPUT_AND_CALL_CAP_REQUIRE_LIVE');
  if (!options.pairs.length) options.pairs.push(DEFAULT_PAIR);
  return options;
}
async function fewShotText() {
  const files = [new URL('../prompts/few-shot/task-cases.json', import.meta.url),
    new URL('../prompts/few-shot/non-task-and-update-cases.json', import.meta.url)];
  const examples = (await Promise.all(files.map(readJson))).flatMap(file => file.cases);
  const selected = ['L01', 'L02', 'L03', 'L04', 'L05'].map(id => examples.find(e => e.id === id)).filter(Boolean);
  if (selected.length !== 5) throw new Error('FEW_SHOT_EXAMPLES_MISSING');
  const examplesText = selected.map(e => JSON.stringify({ email: e.input.message,
    interpretation: { category: e.expectedOutput.category, tasks: e.expectedOutput.tasks.map(t => ({
      action: t.action, owner: t.owner, deadline: t.deadline, condition: t.condition })) } }));
  return '\n\nFictional examples from the stored few-shot set (illustrative task decisions; always follow the response schema and evidence rules above):\n'
    + examplesText.join('\n') + '\nEnd of examples.';
}
async function loadCases(pairs) {
  const cases = [], seen = new Set(), datasets = [];
  for (const [inboxPath, expectedPath] of pairs) {
    const checked = await checkFiles(inboxPath, expectedPath);
    if (checked.errors.length) throw new Error(`INVALID_FIXTURE_PAIR: ${checked.errors.join('; ')}`);
    const inbox = await readJson(inboxPath), expected = await readJson(expectedPath);
    const publicPath = value => {
      const path = relative(REPO_ROOT, value instanceof URL ? fileURLToPath(value) : value);
      if (path.startsWith('..') || path.startsWith('/')) throw new Error('FIXTURES_MUST_BE_IN_REPOSITORY');
      return path;
    };
    datasets.push({ inbox: publicPath(inboxPath), expected: publicPath(expectedPath), count: inbox.cases.length });
    const last = datasets.at(-1);
    last.inboxSha256 = createHash('sha256').update(await readFile(inboxPath)).digest('hex');
    last.expectedSha256 = createHash('sha256').update(await readFile(expectedPath)).digest('hex');
    for (const item of inbox.cases) {
      const id = item.message.id;
      if (seen.has(id)) throw new Error('DUPLICATE_CASE_ID_ACROSS_PAIRS');
      seen.add(id);
      cases.push({ id, expected: expected[id], input: { user: inbox.user, analysisTime: inbox.analysisTime,
        rules: inbox.rules, ...item, contract: 'gmail-v1', existingTaskContext: [] } });
    }
  }
  return { cases, datasets };
}
function variantSettings(variant, base, systemPrompt, examples, alternativeModel) {
  const settings = structuredClone(base);
  if (variant === 'medium_thinking') settings.thinkingLevel = 'MEDIUM';
  if (variant === 'alternative_model') settings.model = alternativeModel;
  return { settings, prompt: variant === 'few_shot' ? systemPrompt + examples : systemPrompt };
}
async function main() {
  const options = args();
  const { cases: allCases, datasets } = await loadCases(options.pairs);
  const cases = options.case ? allCases.filter(c => c.id === options.case) : allCases;
  if (!cases.length) throw new Error('NO_MATCHING_CASES');
  const variants = options.variant === 'all' ? VARIANTS : [options.variant];
  const maxPlannedCalls = cases.length * variants.length * options.runs;
  if (options.live && options.maxCalls < maxPlannedCalls) throw new Error('MAX_CALLS_BELOW_PLANNED_CASES');
  const base = await readJson(new URL('../prompts/model-settings.json', import.meta.url));
  const systemPrompt = await readFile(new URL('../prompts/extraction.system.txt', import.meta.url), 'utf8');
  const examples = variants.includes('few_shot') ? await fewShotText() : '';
  const contextCases = cases.filter(c => c.input.threadContext.length > 0).length;
  const manifest = { mode: options.live ? 'LIVE_GEMINI_API' : 'PLAN_ONLY_NO_MODEL_CALLS', datasets,
    cases: cases.length, variants, runs: options.runs, plannedCalls: maxPlannedCalls,
    contextCases, contextAblationInformative: contextCases > 0,
    model: base.model, alternativeModel: options.alternativeModel,
    settingsVersion: base.version, settingsSha256: createHash('sha256').update(JSON.stringify(base)).digest('hex'),
    schema: 'gmail-v1', schemaMode: base.schemaMode, maxAttempts: base.maxAttempts,
    scoring: 'provisional title-token match; manually adjudicate flagged and unmatched actions',
    pricing: { source: PRICE_SOURCE, checked: '2026-12-03', tier: 'standard paid text', ratesPerMillionUsd: PRICES },
    promptSha256: createHash('sha256').update(systemPrompt).digest('hex') };
  if (!options.live) { console.log(JSON.stringify(manifest, null, 2)); return; }
  const out = resolve(options.out), partial = `${out}.partial`;
  for (const path of [out, partial]) {
    try { await access(path); throw new Error('OUTPUT_ALREADY_EXISTS'); }
    catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
  try { process.loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url))); }
  catch (e) { if (e.code !== 'ENOENT') throw new Error('ENV_LOAD_FAILED'); }
  const generate = createGeminiGenerator({ apiKey: process.env.GEMINI_API_KEY });
  const results = { ...manifest, runAt: new Date().toISOString(), variants: [] };
  let completed = 0;
  for (const variant of variants) {
    const rows = [], { settings, prompt } = variantSettings(variant, base, systemPrompt, examples, options.alternativeModel);
    for (let run = 1; run <= options.runs; run++) for (const item of cases) {
      const input = variant === 'message_only' ? { ...item.input, threadContext: [] } : item.input;
      const start = Date.now();
      let output;
      try { output = await extract(input, { settings, systemPrompt: prompt, generate }); }
      catch (e) { output = { status: 'failed', error: e instanceof PipelineError ? e.code : 'BENCHMARK_ERROR', usage: e.usage ?? null }; }
      const row = { caseId: item.id, run, contextCount: item.input.threadContext.length,
        status: output.status, error: output.error ?? null,
        modelVersion: output.returnedModelVersion ?? null, usage: output.usage ?? null,
        latencyMs: Date.now() - start, modelLatencyMs: output.latencyMs ?? null,
        predictedCategory: output.result?.category ?? null,
        predictedTasks: output.result?.tasks.map(t => ({ action: t.action, owner: t.owner,
          deadlineDate: t.deadline?.date ?? null, condition: t.condition })) ?? [],
        score: scoreCase(output, item.expected, input.user.email) };
      rows.push(row); completed++;
      console.log(JSON.stringify({ variant, run, caseId: item.id, status: row.status, completed, total: maxPlannedCalls }));
      await mkdir(dirname(out), { recursive: true });
      await writeFile(partial, JSON.stringify({ ...results, completed, currentVariant: variant, currentRows: rows }, null, 2) + '\n');
      if (completed < maxPlannedCalls) await sleep(options.delayMs);
    }
    results.variants.push({ name: variant, model: settings.model, thinkingLevel: settings.thinkingLevel,
      promptSha256: createHash('sha256').update(prompt).digest('hex'),
      contextMessages: variant === 'message_only' ? 0 : contextCases,
      summary: summarize(rows, PRICES[settings.model] ?? null),
      contextSubsetSummary: contextCases ? summarize(rows.filter(r => r.contextCount > 0), PRICES[settings.model] ?? null) : null,
      rows });
  }
  await writeFile(out, JSON.stringify(results, null, 2) + '\n', { flag: 'wx' });
  await unlink(partial);
  console.log(JSON.stringify({ saved: out, summaries: results.variants.map(v => ({ name: v.name, ...v.summary })) }, null, 2));
}
main().catch(error => { console.error(error instanceof PipelineError ? error.code : error.message || 'BENCHMARK_FAILED'); process.exitCode = 1; });
