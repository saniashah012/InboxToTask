# Ablation outputs

Live, fictional-case benchmark results for issue #75. The
[benchmark runbook](../../benchmark/README.md) documents the command, variants, scoring limits
and chart generation; the report describes the run in §4.8 and the results in §5.4.

| File | Contents |
| --- | --- |
| [set1-2026-12-04.json](set1-2026-12-04.json) | The full December 4 run: 15 cases × 5 variants × 3 runs. Its `execution` field records how it ran: the first three variants serially, and the last two as six parallel batches after a network interruption, with 13 interrupted calls discarded. |
| [split/](split/) | The six parallel batch files merged into the full run, kept for traceability. |
| [set1-2026-12-04-adjudication.json](set1-2026-12-04-adjudication.json) | The decision for each flagged row, the rules applied, which decisions a team member approved, and the adjudicated metrics. Claude Opus 5.5 decided the 21 flagged rows under the written rules and Claude Fable 5.2 re-checked them; a team member reviewed three decisions. |
| [smoke-2026-12-04-H01.json](smoke-2026-12-04-H01.json) | The five-call smoke test on case H01 before the full run. It is not an accuracy result. |

Commit only the sanitized result JSON: case IDs, compact task predictions,
status, metrics, timing, token usage and error categories. Do not add API keys, prompts, email bodies, raw
provider errors or participant records. Keep the `.partial` file private during
an interrupted run and explain any restart in the final report.
