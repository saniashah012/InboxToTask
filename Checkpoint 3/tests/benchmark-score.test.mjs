import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreCase, summarize } from '../app/pipeline/benchmark-score.mjs';

const expected = { category: 'Actionable', expectedTasks: [
  { title: 'Upload revised poster', owner: 'student@example.edu', deadlineDate: '2026-12-05' },
  { title: 'Email meeting agenda', owner: 'student@example.edu', deadlineDate: null },
] };

test('one-to-one matching scores tasks, owner and deadline separately', () => {
  const output = { status: 'extracted', result: { category: 'Actionable', tasks: [
    { action: 'Upload the revised poster', owner: 'student@example.edu', deadline: { date: '2026-12-05' } },
    { action: 'Email the meeting agenda', owner: 'other@example.edu', deadline: { date: '2026-12-06' } },
    { action: 'Buy posters', owner: 'student@example.edu', deadline: null },
  ] } };
  const scored = scoreCase(output, expected, 'student@example.edu');
  assert.deepEqual([scored.tp, scored.fp, scored.fn], [2, 1, 0]);
  assert.deepEqual(scored.errors, ['extra_task', 'wrong_owner', 'wrong_deadline']);
  assert.equal(scored.matches.filter(m => m.deadlineCorrect).length, 1);
});

test('failed extraction counts missed gold actions and unknown cost is not zero', () => {
  const score = scoreCase({ status: 'failed', error: 'PROVIDER_HTTP_429' }, expected, 'student@example.edu');
  assert.deepEqual([score.tp, score.fp, score.fn], [0, 0, 2]);
  assert.deepEqual(score.errors, ['PROVIDER_HTTP_429', 'missed_task']);
  const summary = summarize([{ caseId: 'H01', status: 'failed', score, usage: null, latencyMs: 1000 }],
    { input: 0.75, cachedInput: 0.075, output: 3.75 });
  assert.equal(summary.estimatedPaidTierCostUsd, null);
  assert.equal(summary.f1, 0);
  assert.equal(summary.completedOnlyF1, null);
  assert.equal(summary.errorCategories.missed_task, 1);
});

test('condition and follow-up omissions receive explicit error categories', () => {
  const score = scoreCase({ status: 'extracted', result: { category: 'Actionable', tasks: [
    { action: 'Email meeting agenda', owner: 'student@example.edu', deadline: null, condition: null },
  ], waitingFor: [], suggestedFollowUps: [] } }, {
    category: 'Actionable', conditional: true, conditionTerms: ['if the room is available'],
    followUp: true, expectedTasks: [expected.expectedTasks[1]],
  }, 'student@example.edu');
  assert.deepEqual(score.errors, ['missing_condition', 'wrong_condition', 'missing_follow_up']);
});
