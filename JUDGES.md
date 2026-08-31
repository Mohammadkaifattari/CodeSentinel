# CodeSentinel — Judge Quick Start

**5-minute path to verify this submission.** Everything below uses real runs against bundled fixtures — no fake metrics.

---

## What you're evaluating

| Hackathon criterion | Where to see it |
|---|---|
| Problem & user value | [README.md](./README.md) § Problem & User |
| Agent solution | Run view → live trajectory (`/runs/[id]`) |
| Baseline vs advanced | `/compare` with F1, precision, recall |
| Improvement changelog | [README.md](./README.md) § Improvement Changelog |
| Reproducibility | This file + `scripts/run-hackathon-eval.ts` |
| Agent trajectories | `data/trajectories/*.jsonl` (after eval script) |

---

## Prerequisites

- Node.js ≥ 20
- `GROQ_API_KEY` in `.env` (optional: `GROQ_API_KEY_2` … `_5` for rate-limit rotation)

---

## Step 1 — Install & verify (2 min)

```bash
npm install
npm run typecheck
npm test
npm run build
```

Expected: all pass (37+ unit tests).

---

## Step 2 — Run full evaluation (≈20–35 min with API keys)

Uses model `qwen/qwen3.8-27b` (tested on Groq free tier). Five API keys recommended.

```bash
npm run eval:hackathon
```

This script:
1. Runs **baseline** then **advanced** on all 5 fixtures (FIX-001 … FIX-005)
2. Waits 45s between runs to respect Groq rate limits
3. Rotates across up to 5 API keys on 429 errors
4. Prints comparison metrics
5. Exports trajectories to `data/trajectories/`

---

## Step 3 — View in the UI

```bash
npm run dev
```

Open http://localhost:3000 and verify:

1. **Runs** (`/`) — list of completed baseline + advanced runs
2. **Click any run** — agent trajectory stream, phase rail, export JSONL
3. **Findings** — confirmed / needs review / discarded with reasons
4. **Compare** (`/compare`) — pick a fixture pair → F1 delta, per-case breakdown

---

## Step 4 — Verify numbers match CLI

```bash
node --env-file=.env ./node_modules/tsx/dist/cli.mjs scripts/evaluate.ts
```

The aggregate F1 / precision / recall table should match the Compare page.

---

## What “good” looks like

- Advanced **precision ≥ baseline** on most fixtures (fewer false positives)
- Advanced findings carry **traced source-to-sink steps**
- Discarded candidates show **stated reasons** (the product differentiator)
- Every confirmed finding links to **trajectory evidence**

---

## Troubleshooting

| Issue | Fix |
|---|---|
| All runs `failed` with 429 | Add more keys (`GROQ_API_KEY_2` … `_5`) or wait 2 min and re-run |
| Compare page empty | Run `scripts/run-hackathon-eval.ts` — need both modes completed per fixture |
| 0 findings on baseline | Ensure latest code (baseline JSON array parser fix) and re-run |

---

## Key files for trajectory review

| Agent | Prompt | Output |
|---|---|---|
| Scanner | `lib/agent/prompts/scanner.md` | Candidate vulnerabilities |
| Tracer | `lib/agent/prompts/tracer.md` | Source-to-sink paths |
| Verifier | `lib/agent/prompts/verifier.md` | Confirmed / discarded verdicts |
| Baseline | `lib/agent/prompts/baseline.md` | Single-pass comparison |

Exported trajectories: `data/trajectories/FIX-00N-{mode}-{runId}.jsonl`
