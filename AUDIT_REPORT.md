# CodeSentinel — Full Audit Report

**Date:** 2026-08-31  
**Spec source:** `micro1 - First Hackathon97ce7c5.pdf` (user-provided) + `README.md` / `CLAUDE.md`  
**Validation:** `tsc --noEmit` ✓ · `vitest run` 31/31 ✓ · `eslint` ✓ · `next build` ✓

---

## Phase 2 — Requirements Checklist (from official PDF)

| Requirement | Status | Evidence |
|---|---|---|
| Define who has the problem & bottleneck | **Already implemented** | `README.md` § Problem & User |
| Agent solves problem with purposeful design | **Already implemented** | Multi-phase pipeline (`lib/agent/run.ts`), baseline vs advanced |
| Baseline solution (simple approach) | **Already implemented** | `lib/agent/baseline.ts` — single LLM pass |
| Advanced agent solution | **Already implemented** | Scanner → Tracer → Verifier (`lib/agent/scanner.ts`, `tracer.ts`, `verifier.ts`) |
| Fair baseline vs advanced comparison on same cases | **Partially implemented → fixed** | Compare page + `scripts/evaluate.ts`; pairing now uses latest completed runs (`lib/eval/run-pairs.ts`) |
| Improvement changelog | **Already implemented** | `README.md` § Improvement Changelog |
| Primary metric + evaluation cases | **Already implemented** | F1/precision/recall in `lib/eval/metrics.ts`; 5 fixtures with ground truth |
| 10+ evaluation cases (when task allows) | **Implemented but doesn't satisfy** | Only 5 fixtures — reasonable for security review scope; documented in README |
| Reproduction guide (clean env, commands, versions) | **Already implemented** | `README.md` § Reproduction Guide, `scripts/setup.sh`, `scripts/run-all.ts`, `scripts/evaluate.ts` |
| Human approval before consequential actions | **Already implemented** | `FindingsExport` + `HumanGate` (`components/findings/`) |
| Synthetic/public data only | **Already implemented** | `fixtures/` with `.ground-truth.json` |
| No credentials in submission | **Already implemented** | `.env.example`, `.gitignore` for `.env` and `data/` |
| Agent trajectories visible | **Already implemented** | Run view SSE + `/runs/[runId]/trajectory`, JSONL export |
| Retries/checkpoints in trajectories | **Already implemented** | `retry` events from `lib/agent/json-llm.ts` |
| Connect claims to evidence | **Already implemented** | Finding discriminated union, traced steps, evidence ledger |
| Solution video (≤5 min) | **Cannot verify** | Not in repo — user must record separately |
| Representative agent trajectories (deliverable) | **Partially implemented** | Live in DB/UI; no exported trajectory bundle for judges |
| `eval_results` table persistence | **Missing** | Schema exists (`lib/persistence/db.ts`) but never written |
| Token cost in comparison metrics | **Partially implemented → fixed** | Tokens now accumulated in `RunConfig` during pipeline |
| Deliverable: complete code | **Already implemented** | Full Next.js app |
| Measured improvement with numbers | **Partially implemented** | Works when both modes complete successfully; local DB has mostly failed advanced runs |

---

## A. Bugs Found

| # | Severity | Description | Location |
|---|---|---|---|
| 1 | High | Run table rows looked clickable but only the ID link navigated | `components/run/RunsTable.tsx` |
| 2 | High | Findings table rows only navigated via title link, not full row | `components/findings/FindingsTable.tsx` |
| 3 | Medium | Compare/evaluate paired first baseline+advanced per target, not latest | `app/compare/page.tsx`, `scripts/evaluate.ts` |
| 4 | Medium | Verifier matched LLM replies by array index, not finding ID | `lib/agent/verifier.ts` |
| 5 | Medium | Phase rail marked all phases "active" while run was running | `components/run/PhaseRail.tsx` |
| 6 | Medium | Evidence trajectory deep links never populated (`trajectoryEventId`) | `lib/agent/verifier.ts` |
| 7 | Medium | Hash anchors (`#event-N`) did not scroll/select on run page load | `components/run/TrajectoryStream.tsx` |
| 8 | Low | Compare detail page had no back navigation | `app/compare/[baselineId]/[advancedId]/page.tsx` |
| 9 | Low | Prior human reviews stored but never displayed | `HumanGate` / `listReviews()` unused in UI |
| 10 | Low | Token usage hardcoded to 0 in comparison page | `app/compare/.../page.tsx` |
| 11 | Low | `completed_with_errors` status never assigned | `lib/agent/run.ts` |
| 12 | Env | Most local runs failed (3/4 failed); completed baseline has 0 findings | `data/codesentinel.db` |
| 13 | Low | Hydration warning possible on locale-formatted dates | `RunsTable` date column |

---

## B. Bugs Fixed (this pass)

| Bug | Fix |
|---|---|
| Non-clickable run rows | `RunsTable` is now a client component; entire `<tr>` navigates via `router.push` |
| Non-clickable finding rows | Full `<tr>` click navigates to finding detail |
| Stale compare pairing | Added `lib/eval/run-pairs.ts`; compare page + `evaluate.ts` use latest completed pair per target |
| Verifier index mismatch | Verifier prompt requires `id`; code matches replies by `id` map |
| Phase rail false-active | Only running phase (or first pending while run active) shows active |
| Missing trajectory links | Verifier sets `evidence[0].trajectoryEventId` from emit sequence |
| Hash anchor navigation | Initial `selectedIndex` resolved from `#event-N` hash on load |
| Compare back link | Added `← All comparisons` link |
| Hidden prior reviews | Finding detail shows review history above `HumanGate` |
| Token metrics = 0 | Pipeline records `promptTokens`/`completionTokens` in `RunConfig`; comparison reads them |
| `completed_with_errors` unused | Set when finding persistence partially fails |
| Date hydration risk | `suppressHydrationWarning` on formatted date cell |

---

## C. Missing Requirements (from PDF)

1. **Solution video** — required deliverable, not in repository.
2. **Exported agent trajectory bundle** — PDF asks for representative trajectories as a submission artifact; app stores them in SQLite but does not export a judge-ready package.
3. **`eval_results` persistence** — table defined but no write path.
4. **10+ evaluation cases** — PDF suggests 10 when possible; project has 5 (acceptable with justification, but technically below guideline).
5. **Live agent tool calls** — README describes `tool_call` events; agents pre-load files into prompts instead of emitting live tool events during execution.

---

## D. Features Added

- `lib/eval/run-pairs.ts` — latest-run pairing helper for fair comparison
- `lib/eval/run-pairs.test.ts` — 3 unit tests for pairing logic
- `RunConfig.promptTokens` / `completionTokens` — persisted token totals per run
- `updateRunConfig()` repository function
- Prior reviews section on finding detail page

---

## E. UI/UX Improvements

- Full-row click targets on runs and findings tables (matches user expectation from hover styling)
- Compare detail back-navigation
- Phase rail accurately reflects pipeline progress
- Prior human decisions visible on finding detail (audit trail)
- Date column hydration guard

---

## F. SQLite / Database Issues

| Issue | Status |
|---|---|
| Schema complete (7 tables, indexes) | OK |
| Run/event/finding/review CRUD | OK |
| `eval_results` never used | **Remaining** — dead table |
| Completed baseline `7137a890` has 0 findings despite `completed` status | **Data issue** — likely LLM returned empty/unparseable JSON during that run; not a schema bug |
| 3/4 local runs `failed` | **Env/runtime** — requires valid `GROQ_API_KEY` and model availability |
| WAL mode + foreign keys enabled | OK |
| Token totals now written to `config_json` on run completion | Fixed |

---

## G. Tests Performed

| Command | Result |
|---|---|
| `npm run typecheck` | **PASS** (exit 0) |
| `npm test` | **PASS** — 31 tests (15 metrics + 13 stats + 3 run-pairs) |
| `npm run lint` | **PASS** (exit 0) |
| `npm run build` | **PASS** — all routes built; 1 Turbopack warning on dynamic `path.join` in `lib/fs.ts` |
| Manual: `http://localhost:3000/` | **PASS** — runs table renders 4 persisted runs |
| Manual: `http://localhost:3000/runs/7137a890` | **PASS** — run detail loads with summary + trajectory |
| Manual: `http://localhost:3000/compare` | **PASS** — correctly shows empty state (no completed advanced run for sqli fixture) |
| Manual: row click navigation | **Not fully verified in browser automation** — direct URL navigation confirmed; row click uses client handler |
| End-to-end new run with LLM | **Not run** — would consume Groq API quota; existing DB shows frequent failures |

---

## H. Remaining Issues

1. **No completed advanced run in local DB** — comparison UI empty until a successful advanced run completes.
2. **Completed baseline with zero findings** — run `7137a890` marked completed but produced no findings (LLM/parsing issue during that execution).
3. **`eval_results` table unused** — either implement persistence in `scripts/evaluate.ts` or remove table.
4. **Agent tool_call events not emitted** — tools used only for file pre-loading, not live trajectory tool steps.
5. **Fire-and-forget pipeline** — server restart leaves runs stuck in `running`.
6. **Solution video** — not created.
7. **Trajectory export for judges** — JSONL export exists per-run in UI but no bundled submission artifact.
8. **Turbopack build warning** — dynamic filesystem path in `lib/fs.ts`.
9. **Hydration warning in dev** — may still appear from other client components (observed in dev overlay on home page).

---

## I. PDF Requirements Not Implemented or Verified

| Requirement | Why |
|---|---|
| Solution video | Out of scope for code audit; user must record |
| 10+ evaluation cases | Only 5 security fixtures built; expanding requires new ground-truth repos |
| Agent trajectories as submission files | Stored in DB, exportable per-run, but no automated bundle |
| End-to-end measured improvement with live numbers | Blocked locally by failed advanced runs; scripts exist but need successful `run-all.ts` execution |
| Private chain-of-thought exclusion | Verified by schema design; not independently audited against live LLM output |

---

## J. Recommended Pre-Submission Checklist

- [ ] Set valid `GROQ_API_KEY` in `.env.local`
- [ ] Run `npx tsx scripts/run-all.ts` and confirm all 5 fixtures × 2 modes complete
- [ ] Run `npx tsx scripts/evaluate.ts` and capture output for submission evidence
- [ ] Verify compare page shows all 5 fixture pairs with real F1 deltas
- [ ] Click-test: home run rows → run detail → findings → finding detail → evidence trajectory link
- [ ] Export one trajectory JSONL and one findings JSON from UI
- [ ] Record 5-minute solution video (problem → baseline run → advanced run → comparison → changelog)
- [ ] Export 2–3 representative agent trajectories from completed runs for deliverable #4
- [ ] Confirm `.env` is not committed; `data/codesentinel.db` is gitignored
- [ ] Run `npm run typecheck && npm test && npm run build` on clean machine per reproduction guide
- [ ] Optional: implement `eval_results` writes or remove dead table
- [ ] Optional: add 5 more fixtures if pursuing PDF's "10+ cases" guidance

---

## Architecture Summary

```
POST /api/runs → runPipeline (background)
  baseline: single LLM → findings (needs_review)
  advanced: scanner → tracer → verifier → findings + traced_steps + events
GET /api/runs/[id]/stream → SSE replay + live events
SQLite: runs, phases, events, findings, traced_steps, reviews
Compare: latest baseline+advanced per target → metrics vs ground truth
```

**Primary contribution:** Verification agent with explicit discards and traced evidence paths, demonstrated through a transparent trajectory UI and measurable baseline comparison.
