# Figure: Ablation evaluation flow

```mermaid
flowchart LR
  SETS["Fictional held-out set<br/>15 cases from #73"]
  GOLD["Locked answer key<br/>tasks, owners, deadlines"]
  VARIANTS["Five named variants<br/>current, few-shot, message only,<br/>medium thinking, other model"]
  REPEATS["Three runs per variant<br/>same cases and settings"]
  VALIDATE["Production extraction pipeline<br/>schema, evidence and ownership checks"]
  SCORE["Provisional task matching<br/>precision, recall, F1; fields and errors"]
  REVIEW["Rule-based adjudication<br/>three decisions reviewed by a team member"]
  CHARTS["Reproducible charts<br/>accuracy, latency, token cost"]

  SETS --> VARIANTS --> REPEATS --> VALIDATE --> SCORE --> REVIEW --> CHARTS
  GOLD --> SCORE
```

Figure. The ablation changes one prompt, context, thinking or model setting at a time.
Each run uses the same 15 held-out cases. None of them has earlier thread messages, so the
message-only variant receives the same input as the current prompt and this run cannot
measure a context effect. The matching script creates provisional scores that require
review before they appear as final findings. The model never receives the answer key.
