# Questionnaire scoring

Score the anonymized, one-row-per-participant CSV export with Node (no added dependencies):

```sh
node study/score-questionnaire.mjs questionnaire-export.csv --out questionnaire-summary.json
```

Run the command from `Checkpoint 3/app`. The output path must not already exist, so raw exports are not overwritten accidentally. The JSON summary contains only coded participant IDs, calculated scores, counts, and distributions; unrecognized columns (including open-ended responses) are ignored. Keep raw exports and generated study data in the team's private shared folder, never in this public repository.

## Input columns

Required headers: `participant_id`, `umux_capabilities`, and `umux_easy`. Use coded IDs such as `P01`; do not include names, email addresses, or free-text responses. Unanswered ratings stay blank, never zero. Other columns are optional:

| Header | Valid scale |
| --- | ---: |
| `satisfaction_gmail`, `satisfaction_inboxtotask` | 1–5 |
| `organization_gmail`, `organization_inboxtotask` | 1–7 |
| `mental_effort_gmail`, `mental_effort_inboxtotask` | 1–7 |
| `umux_capabilities`, `umux_easy` | 1–7 |

Use these stable headers even if the survey platform's export has different column labels; map the responses into this schema in a private working copy first. Include all responses for a participant in one row. Extra export columns are not copied to the output.

## Scoring and output

- Per participant, UMUX-Lite is the arithmetic mean of the two items on the original 1–7 scale, as specified in the study protocol. If either response is missing, the score is null.
- The output also includes the common SUS-equivalent regression for UMUX-Lite, `0.65 × (((item1 + item2 - 2) × 100 / 12)) + 22.9`, for optional comparison with studies reporting a 0–100 score. This is a separate transformed score and should not replace the protocol's 1–7 score.
- `umux_lite.participants` is suitable for participant-level plotting; the same section includes group mean, median, and scored/missing counts.
- Each present numeric item in `likert_items` has its scale, valid/missing counts, mean, median, and a count for every response option.
- `paired_comparisons` reports InboxToTask minus Gmail per participant and the median paired difference. Incomplete pairs are omitted from the median and counted as missing. Organization and mental-effort items are study-specific exploratory measures, not a validated cognitive-load scale.

The UMUX-Lite transformation is commonly reported as a regression estimate; see [Lewis, Utesch & Maher (2013)](https://doi.org/10.1145/2470654.2481287). The study protocol's raw 1–7 mean remains the primary score for this study.
