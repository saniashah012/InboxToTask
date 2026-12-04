# CP4 ablation benchmark

This benchmark uses fictional, labeled email cases. It measures the extraction pipeline,
not participant task performance. The five variants hold the cases and scoring rule fixed:
the current prompt and settings; a prompt with examples derived from the stored few-shot
templates; current message only; MEDIUM rather than LOW thinking; and Gemini 3.6 Flash
rather than the configured Gemini 3.8 Flash. The few-shot variant changes only the prompt
for this benchmark. It does not change the deployed app.

The CP4 run uses only the 15-case held-out set from issue #73; the proposed second set was
dropped from this run's scope. Do not tune the prompt on the held-out set. Run every variant
three times. None of the 15 cases has earlier thread messages, so the baseline and
message-only variants receive the same input and any difference between them is run-to-run
noise, not a context effect. Do not report a context comparison from this run. The command
reports the number of context-bearing cases (`contextCases`) in its plan.

From `Checkpoint 3/app`, first inspect the no-inference plan:

```sh
npm run benchmark -- --case H01 --runs 1
```

For a five-call live smoke run, put `GEMINI_API_KEY` in the local `app/.env` (never commit
it), then run:

```sh
npm run benchmark -- --case H01 --runs 1 --live --max-calls 5 --out '../../Checkpoint 4/docs/study_materials/results/benchmark/smoke.json'
```

For the full 15-case, three-repeat benchmark (225 calls), omit `--case`, set
`--max-calls 225`, and use a new output name:

```sh
npm run benchmark -- --live --max-calls 225 --out '../../Checkpoint 4/docs/study_materials/results/benchmark/set1-full-YYYY-MM-DD.json'
```

The runner can also take other labeled sets with repeated `--pair inbox.json expected.json`
arguments, but no other set was run for CP4. The default 20-second spacing follows the earlier live evaluation's rate-limit experience;
`--delay-ms` can be changed if the account's quota permits. The command is serial and
has no automatic model retry by default. An output file is never overwritten. A
`.partial` file preserves progress if the run stops; rerunning from the beginning
requires a fresh output name and should be described as an additional run.

Each result contains case IDs, status, model version, timing, token usage, compact task
predictions, provisional scores, and error categories. It contains no email bodies, prompt
text, full model responses, or API keys. Task matching uses title-word similarity and is **provisional**. Review
flagged and unmatched actions against the fictional answer key, record adjudications,
then compute final published accuracy. Deadline and owner accuracy are calculated only
for matched actions. The main F1 counts failed calls as missed actions; a separate
completed-only F1 helps distinguish extraction errors from API availability. Always
report the number of failed calls alongside either value. Failed calls with no reported usage have unknown cost; the chart
will display `n/a` rather than treating that usage as zero.

Cost estimates use the [Google Gemini Developer API standard paid-tier prices](https://ai.google.dev/gemini-api/docs/pricing/)
checked on December 3, 2026: $0.75 per million input tokens, $0.075 per million cached
input tokens, and $3.75 per million output tokens including thinking tokens for both
models. These estimates are not invoices. Recheck the prices if the model or run date
changes.

To generate charts after a live run, from the repository root:

```sh
node 'Checkpoint 4/docs/figures/scripts/benchmark-charts.mjs' --output-dir 'Checkpoint 4/docs/figures' --input 'Checkpoint 4/docs/study_materials/results/benchmark/RESULTS.json' --adjudication 'Checkpoint 4/docs/study_materials/results/benchmark/RESULTS-adjudication.json'
```

The generated SVGs are `ablation-f1.svg`, `ablation-latency.svg`, and
`ablation-cost.svg`. The script makes `ablation-context-f1.svg` only when some cases have
earlier thread messages, so the one-set CP4 run produces no context chart. Only publish aggregate and adjudicated findings in the final report.
