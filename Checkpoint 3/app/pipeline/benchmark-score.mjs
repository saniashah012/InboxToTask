// Deterministic, provisional task matching for the fictional CP4 benchmark.
// Review borderline and unmatched actions against the answer key before publication.
const STOP = new Set(['a', 'an', 'and', 'at', 'by', 'for', 'in', 'of', 'on', 'our', 'the', 'to', 'your']);
const words = (value) => new Set(String(value ?? '').toLowerCase().match(/[a-z0-9]+/g)?.filter(w => !STOP.has(w)) ?? []);
function similarity(a, b) {
  const left = words(a), right = words(b);
  if (!left.size || !right.size) return 0;
  const shared = [...left].filter(w => right.has(w)).length;
  return 2 * shared / (left.size + right.size);
}
const ratio = (top, bottom) => bottom ? top / bottom : null;
export const round = (n) => n === null || !Number.isFinite(n) ? null : Math.round(n * 10000) / 10000;
const money = n => n === null || !Number.isFinite(n) ? null : Math.round(n * 1e8) / 1e8;

export function scoreCase(output, expected, userEmail) {
  const gold = expected.expectedTasks;
  if (!Array.isArray(gold)) throw new Error('STRICT_EXPECTED_TASKS_REQUIRED');
  const result = output.status === 'extracted' ? output.result : null;
  const predicted = result?.tasks ?? [];
  const pairs = [];
  for (let i = 0; i < gold.length; i++) for (let j = 0; j < predicted.length; j++) {
    pairs.push({ gold: i, predicted: j, score: similarity(gold[i].title, predicted[j].action) });
  }
  pairs.sort((a, b) => b.score - a.score || a.gold - b.gold || a.predicted - b.predicted);
  const matchedGold = new Set(), matchedPredicted = new Set(), matches = [];
  for (const pair of pairs) {
    if (pair.score < 0.5 || matchedGold.has(pair.gold) || matchedPredicted.has(pair.predicted)) continue;
    matchedGold.add(pair.gold); matchedPredicted.add(pair.predicted);
    const want = gold[pair.gold], got = predicted[pair.predicted];
    matches.push({ goldIndex: pair.gold, predictedIndex: pair.predicted, similarity: round(pair.score),
      ownerCorrect: got.owner?.toLowerCase() === want.owner.toLowerCase(),
      deadlineCorrect: (got.deadline?.date ?? null) === want.deadlineDate,
      needsManualReview: pair.score < 0.75 });
  }
  const errors = [];
  if (!result) errors.push(output.status === 'skipped' ? 'pipeline_skipped' : output.error ?? 'invalid_output');
  if (result && result.category !== expected.category) errors.push('wrong_category');
  for (let i = 0; i < gold.length; i++) if (!matchedGold.has(i)) errors.push('missed_task');
  for (let j = 0; j < predicted.length; j++) if (!matchedPredicted.has(j)) errors.push('extra_task');
  for (const m of matches) {
    if (!m.ownerCorrect) errors.push('wrong_owner');
    if (!m.deadlineCorrect) errors.push('wrong_deadline');
  }
  if (result && expected.conditional && !predicted.some(t => typeof t.condition === 'string' && t.condition.trim())) errors.push('missing_condition');
  if (result && expected.conditionTerms && !predicted.some(t => expected.conditionTerms.every(term =>
    t.condition?.toLowerCase().includes(term.toLowerCase())))) errors.push('wrong_condition');
  if (result && expected.before && !predicted.some(t => t.deadline?.boundary === 'before')) errors.push('wrong_deadline_boundary');
  if (result && expected.waiting && !result.waitingFor?.length) errors.push('missing_waiting_for');
  if (result && expected.followUp && !result.suggestedFollowUps?.length) errors.push('missing_follow_up');
  if (result && expected.noFollowUp && result.suggestedFollowUps?.length) errors.push('extra_follow_up');
  return { tp: matches.length, fp: predicted.length - matches.length, fn: gold.length - matches.length,
    categoryCorrect: result?.category === expected.category, matches,
    errors: [...new Set(errors)], requiresAdjudication: errors.length > 0 || matches.some(m => m.needsManualReview) };
}

export function summarize(rows, pricing = null) {
  const sum = (key) => rows.reduce((n, r) => n + (r.score?.[key] ?? 0), 0);
  const tp = sum('tp'), fp = sum('fp'), fn = sum('fn');
  const precision = ratio(tp, tp + fp), recall = ratio(tp, tp + fn);
  const completedRows = rows.filter(r => r.status === 'extracted');
  const completedSum = key => completedRows.reduce((n, r) => n + (r.score?.[key] ?? 0), 0);
  const completedTp = completedSum('tp'), completedFp = completedSum('fp'), completedFn = completedSum('fn');
  const completedPrecision = ratio(completedTp, completedTp + completedFp);
  const completedRecall = ratio(completedTp, completedTp + completedFn);
  const matched = rows.flatMap(r => r.score?.matches ?? []);
  const knownUsage = rows.filter(r => r.usage);
  const tokens = key => knownUsage.reduce((n, r) => n + (r.usage[key] ?? 0), 0);
  const inputTokens = tokens('inputTokens'), cachedInputTokens = tokens('cachedInputTokens');
  const outputTokens = tokens('outputTokens'), thinkingTokens = tokens('thinkingTokens');
  const costs = rows.map(r => {
    if (!pricing || !r.usage || r.usage.inputTokens === null || r.usage.outputTokens === null) return null;
    const u = r.usage;
    return ((u.inputTokens - (u.cachedInputTokens ?? 0)) * pricing.input
      + (u.cachedInputTokens ?? 0) * pricing.cachedInput
      + (u.outputTokens + (u.thinkingTokens ?? 0)) * pricing.output) / 1e6;
  });
  const knownCosts = costs.filter(n => n !== null);
  const latencies = rows.map(r => r.latencyMs).filter(n => Number.isFinite(n)).sort((a, b) => a - b);
  const middle = Math.floor(latencies.length / 2);
  const medianLatencyMs = latencies.length ? (latencies.length % 2 ? latencies[middle] : (latencies[middle - 1] + latencies[middle]) / 2) : null;
  const errorCategories = {};
  for (const row of rows) for (const error of row.score?.errors ?? []) errorCategories[error] = (errorCategories[error] ?? 0) + 1;
  const costUsd = knownCosts.reduce((a, b) => a + b, 0);
  return { cases: rows.length, extracted: rows.filter(r => r.status === 'extracted').length,
    tp, fp, fn, precision: round(precision), recall: round(recall),
    f1: round(tp === 0 && fp + fn > 0 ? 0 : precision === null || recall === null || precision + recall === 0 ? null : 2 * precision * recall / (precision + recall)),
    completedOnlyF1: round(completedTp === 0 && completedFp + completedFn > 0 ? 0
      : completedPrecision === null || completedRecall === null || completedPrecision + completedRecall === 0
        ? null : 2 * completedPrecision * completedRecall / (completedPrecision + completedRecall)),
    categoryAccuracy: round(ratio(rows.filter(r => r.score?.categoryCorrect).length, rows.length)),
    ownerAccuracy: round(ratio(matched.filter(m => m.ownerCorrect).length, matched.length)),
    deadlineAccuracy: round(ratio(matched.filter(m => m.deadlineCorrect).length, matched.length)),
    inputTokens, cachedInputTokens, outputTokens, thinkingTokens,
    usageCoverage: knownUsage.length, medianLatencyMs,
    estimatedPaidTierCostUsd: knownCosts.length === rows.length ? money(costUsd) : null,
    estimatedCostPerEmailUsd: knownCosts.length === rows.length ? money(costUsd / rows.length) : null,
    estimatedCostPerMatchedTaskUsd: knownCosts.length === rows.length && tp ? money(costUsd / tp) : null,
    costCoverage: knownCosts.length, adjudicationCases: rows.filter(r => r.score?.requiresAdjudication).map(r => r.caseId),
    errorCategories };
}
