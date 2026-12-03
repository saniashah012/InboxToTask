import test from 'node:test';
import assert from 'node:assert/strict';
import { median, parseCsv, scoreQuestionnaire } from '../app/study/score-questionnaire.mjs';

const headers = 'participant_id,satisfaction_gmail,satisfaction_inboxtotask,organization_gmail,organization_inboxtotask,mental_effort_gmail,mental_effort_inboxtotask,umux_capabilities,umux_easy';

test('scores UMUX-Lite using the documented 1–7 mean and SUS-equivalent conversion', () => {
  const [participant] = scoreQuestionnaire(parseCsv(`${headers}\nP01,3,5,4,6,3,5,6,5`)).umux_lite.participants;
  assert.equal(participant.umux_mean_1_7, 5.5);
  // Hand calculation: mean 5.5; rescaled raw score (5.5 - 1) × 100 / 6 = 75;
  // regression 0.65 × 75 + 22.9 = 71.65.
  assert.equal(participant.umux_sus_equivalent_0_100, 71.65);
});

test('summarizes Likert distributions and paired condition differences', () => {
  const summary = scoreQuestionnaire(parseCsv(`${headers}\nP01,3,5,4,6,3,5,6,5\nP02,4,2,5,3,6,4,4,4`));
  assert.deepEqual(summary.likert_items.satisfaction_gmail.counts, { 1: 0, 2: 0, 3: 1, 4: 1, 5: 0 });
  assert.equal(summary.paired_comparisons.satisfaction.median_difference, 0);
  assert.equal(summary.paired_comparisons.organization.median_difference, 0);
  assert.equal(summary.paired_comparisons.mental_effort.median_difference, 0);
});

test('keeps unanswered ratings missing and excludes incomplete pairs', () => {
  const result = scoreQuestionnaire(parseCsv(`${headers}\nP01,3,,4,6,3,5,6,\nP02,4,2,5,3,6,4,4,4`));
  assert.equal(result.umux_lite.participants[0].umux_mean_1_7, null);
  assert.equal(result.umux_lite.n_missing, 1);
  assert.equal(result.paired_comparisons.satisfaction.n, 1);
  assert.equal(result.paired_comparisons.satisfaction.missing, 1);
});

test('parses quoted commas, escaped quotes, and line breaks in CSV fields', () => {
  assert.deepEqual(parseCsv('participant_id,comment\r\nP01,"A, ""quoted""\nanswer"'), [
    { participant_id: 'P01', comment: 'A, "quoted"\nanswer' },
  ]);
});

test('rejects invalid scales, duplicate IDs, and non-coded participant identifiers', () => {
  assert.throws(() => scoreQuestionnaire(parseCsv(`${headers}\nP01,6,5,4,6,3,5,6,5`)), /1 to 5/);
  assert.throws(() => scoreQuestionnaire(parseCsv(`${headers}\nP01,3,5,4,6,3,5,6,5\nP01,3,5,4,6,3,5,6,5`)), /Duplicate participant_id/);
  assert.throws(() => scoreQuestionnaire(parseCsv(`${headers}\nAlex,3,5,4,6,3,5,6,5`)), /coded ID/);
});

test('median handles odd, even, and empty samples', () => {
  assert.equal(median([1, 9, 3]), 3);
  assert.equal(median([1, 2, 3, 4]), 2.5);
  assert.equal(median([]), null);
});
