# CodeSentinel — Complete Application Reference

> Version 0.1. Pre-merge security review tool for teams with no security engineer.

---

## Table of Contents

1. [Application Overview](#1-application-overview)
2. [Layout & Chrome](#2-layout--chrome)
3. [Route: `/` — Run List (Home)](#3-route----run-list-home)
4. [Route: `/runs/new` — New Run](#4-route-runsnew--new-run)
5. [Route: `/runs/[runId]` — Run Detail](#5-route-runsrunid--run-detail)
6. [Route: `/runs/[runId]/findings` — Findings List](#6-route-runsrunidfindings--findings-list)
7. [Route: `/runs/[runId]/findings/[findingId]` — Finding Detail](#7-route-runsrunidfindingsfindingid--finding-detail)
8. [Route: `/runs/[runId]/trajectory` — Full Trajectory](#8-route-runsrunidtrajectory--full-trajectory)
9. [Route: `/compare` — Compare Selector](#9-route-compare--compare-selector)
10. [Route: `/compare/[baselineId]/[advancedId]` — Comparison Detail](#10-route-comparebaselineidadvancedid--comparison-detail)
11. [Global Keyboard Shortcuts](#11-global-keyboard-shortcuts)
12. [Command Palette (Ctrl+K)](#12-command-palette-ctrlk)
13. [API Routes](#13-api-routes)
14. [Run Lifecycle & Statuses](#14-run-lifecycle--statuses)
15. [Human Review Flow](#15-human-review-flow)
16. [Export Flows](#16-export-flows)
17. [Dark / Light Mode](#17-dark--light-mode)

---

## 1. Application Overview

CodeSentinel is a web-based security analysis tool. It takes a code fixture (a synthetic vulnerable Express.js app), runs LLM-powered agents against it, and surfaces security findings. There are two modes:

- **Baseline**: a single-pass LLM review (mirrors asking a general-purpose LLM to review a PR).
- **Advanced**: a 3-phase pipeline (Scan → Trace → Verify) where each stage is a separate agent with specialized prompts and filesystem tools.

Both modes produce findings with severity ratings, evidence, and verification states. Findings can be reviewed by a human (accept/dismiss/flag). A built-in comparison view shows how the advanced pipeline improves over baseline using precision, recall, and F1 metrics.

**Tech stack**: Next.js 16 (Turbopack), React 19, Tailwind CSS v4, better-sqlite3, Shiki (syntax highlighting), Groq API (LLM backend).

**Data storage**: SQLite at `data/codesentinel.db` (WAL mode, 7 tables).

---

## 2. Layout & Chrome

**File**: `app/layout.tsx`

### Structure

```
<html class="h-full">
  <body class="min-h-full">
    <div class="flex h-screen overflow-hidden">        ← fixed viewport container
      <Sidebar />                                       ← left column, 224px wide
      <main class="flex-1 min-w-0 overflow-auto">      ← right column, scrolls
        {children}
      </main>
    </div>
    <ClientShell runs={runs} />                         ← overlays (command palette, shortcut help)
  </body>
</html>
```

### Sidebar (`components/layout/Sidebar.tsx`)

A `"use client"` component. Fixed width `w-56` (224px), `shrink-0`, full viewport height.

**Sections top-to-bottom:**

1. **Brand header** — "CodeSentinel v0.1" title, "Pre-merge security review" subtitle. Links to `/`.
2. **Navigation** (`<nav>`) — three items:
   | Label | Icon | Route | Active when |
   |-------|------|-------|-------------|
   | Runs | `LayoutGrid` | `/` | pathname is `/` or starts with `/runs` but not `/runs/new` |
   | New run | `Plus` | `/runs/new` | pathname starts with `/runs/new` |
   | Compare | `GitCompareArrows` | `/compare` | pathname starts with `/compare` |

   Active item: `bg-accent/10 text-foreground`. Inactive: `text-foreground-muted` with hover effect.
3. **Footer** — `Ctrl+K to command` hint with `Command` icon.

### ClientShell (`components/layout/ClientShell.tsx`)

A `"use client"` wrapper rendering two overlays (not part of the flex layout):
- `<CommandPalette runs={runs} />` — receives the full runs list from the server layout.
- `<ShortcutHelp />` — no props.

### ThemeInit (`components/layout/ThemeInit.tsx`)

A server-rendered `<script>` in `<head>` that runs before React hydration. Reads `localStorage.theme` or `prefers-color-scheme` to set `class="dark"` on `<html>`. Prevents flash of wrong theme.

---

## 3. Route: `/` — Run List (Home)

**File**: `app/page.tsx` (server component)

### What loads

1. Calls `listRuns()` from `lib/persistence/repos` — returns all runs from SQLite ordered by `created_at DESC`.
2. Renders a header bar with:
   - Title: "Runs"
   - `<Link href="/runs/new">` button labeled **"Start a new review"** — navigates to the new-run page.
3. If runs exist: renders `<RunsTable runs={runs} />`.
4. If no runs: renders an inline `<EmptyRuns>` component with the message "No runs yet" and a link to `/runs/new`.

### RunsTable (`components/run/RunsTable.tsx`, client component)

Renders a `<table>` with columns:
- **Status** — `<StatusDot status={run.status} />` (colored dot)
- **Mode** — `<ModeBadge mode={run.mode} />` (baseline/advanced badge)
- **Target** — `run.target` (fixture path, monospace)
- **Started** — formatted timestamp or "—" if null
- **Duration** — computed from `startedAt`/`completedAt` or "—" if not started

**Interactive**: Clicking any `<tr>` row calls `router.push(/runs/${run.id})` to navigate to the run detail page.

---

## 4. Route: `/runs/new` — New Run

**File**: `app/runs/new/page.tsx` (server component)

Renders `<NewRunForm />`.

### NewRunForm (`components/run/NewRunForm.tsx`, client component)

**State**:
- `caseId: string` — initialized to the first evaluation case ID (`"FIX-001"`)
- `mode: RunMode` — initialized to `"advanced"`
- `submitting: boolean`
- `error: string | null`

**On load**: Calls `listEvaluationCases()` at module scope (imported from `lib/eval/fixtures/index.ts`) to get the 5 fixture options.

**Sections rendered:**

1. **Title**: "New review"
2. **Select codebase** — radio group of 5 evaluation cases:

   | ID | Name | Fixture | Vulnerability | Severity |
   |----|------|---------|---------------|----------|
   | FIX-001 | SQL Injection | express-sqli | CWE-89 | critical |
   | FIX-002 | Cross-Site Scripting | express-xss | CWE-79 | high |
   | FIX-003 | Path Traversal | express-path-traversal | CWE-22 | high |
   | FIX-004 | Server-Side Request Forgery | express-ssrf | CWE-918 | high |
   | FIX-005 | Insecure Deserialization | express-deserialization | CWE-502 | critical |

   Each radio input sets `caseId` on change. Selected card gets accent border and background.

3. **Select review mode** — radio group of two options:

   | Value | Label | Description |
   |-------|-------|-------------|
   | `advanced` | Advanced (scan → trace → verify) | 3-phase pipeline with specialized agents |
   | `baseline` | Baseline (single-pass review) | Single LLM call, no tools |

   Selected card gets accent border and background.

4. **Submit button** — labeled "Start review" (or "Starting..." when `submitting` is true). Disabled during submission.

**On submit** (`handleSubmit`):
1. `POST /api/runs` with body `{ caseId, mode }`.
2. On success: navigates to `/runs/${data.runId}`.
3. On error: sets `error` state, displayed in a red alert box.

---

## 5. Route: `/runs/[runId]` — Run Detail

**File**: `app/runs/[runId]/page.tsx` (server component, `async`)

### Data fetched

- `getRun(runId)` — single run record (404s via `notFound()` if missing)
- `listEvents(runId)` — all trajectory events
- `listPhases(runId)` — all phase records
- `listFindings(runId)` — all findings

All from `lib/persistence/repos`.

### What loads (top to bottom)

1. **RunHeader** (`components/run/RunHeader.tsx`, server component):
   - Displays: `RUN {run.id}`, target path, mode badge, status dot, elapsed time or duration, finding count.
   - When `run.status` is `"running"` or `"pending"`: shows live elapsed time (`elapsed(run.startedAt)` computed client-side as `(Date.now() - startedAt) / 1000`).
   - When finished: shows total duration.
   - If `run.error` is truthy: shows error message in red below the header.

2. **PhaseRail** (`components/run/PhaseRail.tsx`, server component):
   - For advanced mode: shows "Scan → Trace → Verify"
   - For baseline mode: shows "Review"
   - Each phase dot: green (completed), amber+pulse (active), red (failed), faint (pending).
   - Phase status is derived from `phaseStatus()` function based on `phase.status`, `run.status`, and which phase is active.

3. **RunSummary** (`components/run/RunSummary.tsx`, client component) — **only when run is finished** (status is `completed`, `completed_with_errors`, `failed`, or `cancelled`):
   - Shows: total findings, confirmed count, needs review count, discarded count.
   - Shows severity breakdown (critical/high/medium/low counts with colored badges).
   - Shows phase durations (each phase's `durationMs` formatted as seconds, "…" if running, "—" if not started).
   - Shows total duration if both `startedAt` and `completedAt` exist.

4. **Trajectory section**:
   - Header bar with:
     - "Agent trajectory" title
     - `<Link href="/runs/${runId}/findings">Findings ({findings.length})</Link>`
     - `<Link href="/runs/${runId}/trajectory">Full log</Link>`
   - `<TrajectoryStream>` component (see below).

### TrajectoryStream (`components/run/TrajectoryStream.tsx`, client component)

**Props**: `runId`, `initialEvents` (pre-loaded events), `live: boolean` (true when run is not finished).

**State**:
- `events: RunEvent[]` — initialized from `initialEvents`, grows via SSE
- `follow: boolean` — auto-scroll toggle, default `true`
- `selectedIndex: number` — keyboard-navigated selection, default `-1`

**On mount** (useEffect):
- Resolves `selectedIndex` from URL hash (`#event-{id}`) if present.
- If `live` is true: opens `EventSource` to `/api/runs/${runId}/stream`.
  - Deduplicates events via a `Set<number>` of known IDs.
  - Auto-reconnects with exponential backoff (1s → 2s → 4s → ... → 30s max).
  - Appends new events to state.

**Rendered layout**:
- **Toolbar** at top:
  - "Export" button (calls `exportJsonl()`)
  - "Jump to live" button (only when `!follow && live` — clicking sets `follow=true` and scrolls to bottom)
- **Event list** — scrollable `div` with `flex-1 overflow-y-auto`:
  - Each event rendered as a row via `<EventRow>` (server component):
    - Colored glyph by event kind (phase_started=green, tool_call=blue, finding_emitted=accent, etc.)
    - Summary text, agent name, timestamp
  - Selected row gets accent left border and background.
- **EventInspector** panel (only when `selectedIndex >= 0`):
  - `w-96` right panel with event details (kind, agent, phase, timestamp, payload JSON).
  - "Copy" button — copies payload JSON to clipboard, shows "Copied" for 2s.
  - Close button — sets `selectedIndex = -1`.
  - Deep link anchor for the selected event.

**Click handlers**:
- Clicking an event row sets `selectedIndex` to that row's index.
- "Export" button calls `exportJsonl()`.

---

## 6. Route: `/runs/[runId]/findings` — Findings List

**File**: `app/runs/[runId]/findings/page.tsx` (server component, `async`)

### Data fetched

- `getRun(runId)` — existence check (404s if missing)
- `listFindings(runId)` — all findings
- For each finding: `listTracedSteps(f.id)` — count of traced steps

### What loads

1. **Back link** — `<Link href="/runs/${runId}">` with arrow icon.
2. **Header** — "Findings" title, count of each verification state:
   - `<Segment>` component showing confirmed/needs_review/discarded counts with colored dots.
3. **FindingsExport** button (top right).
4. **FindingsTable** component.

### FindingsTable (`components/findings/FindingsTable.tsx`, client component)

**Props**: `runId`, `findings`, `tracedStepCounts`.

**State**:
- `filter: Filter` — one of `"all"`, `"confirmed"`, `"needs_review"`, `"discarded"`
- `severityFilter: Severity | null`
- `selectedIndex: number`

**On load**: Sorts findings by verification state (confirmed first, then needs_review, then discarded), then by severity rank within each group.

**Rendered layout**:

1. **Filter bar**:
   - Verification state filter buttons: "All", "Confirmed", "Needs review", "Discarded"
   - Severity filter pills: Critical, High, Medium, Low (toggles)
   - Clear severity button (×, only when `severityFilter` is non-null)

2. **Table columns**:
   - **Severity** — `<SeverityBadge>` (colored badge with glyph C/H/M/L)
   - **Title** — finding title text
   - **Category** — finding category (e.g., `sql_injection`)
   - **State** — `<VerificationBadge>` (confirmed/needs_review/discarded)
   - **Traced steps** — count from `tracedStepCounts[finding.id]`
   - **File** — `finding.filePath` and line range

3. **Row click** — navigates to `/runs/${runId}/findings/${finding.id}`.

### FindingsExport (`components/findings/FindingsExport.tsx`, client component)

**Two-step confirmation flow**:
1. First click: "Export" button → sets `confirmed = true`.
2. Second click: "Confirm export" button → calls `exportFindings()`.

`exportFindings()`:
1. Serializes `findings` to JSON via `JSON.stringify(findings, null, 2)`.
2. Creates a `Blob` with `application/json` type.
3. Creates a temporary `<a>` element with `URL.createObjectURL(blob)`.
4. Sets `download` attribute to `run-findings-${runId}.json`.
5. Clicks it programmatically, then revokes the URL.

After export: shows "Exported" text.

---

## 7. Route: `/runs/[runId]/findings/[findingId]` — Finding Detail

**File**: `app/runs/[runId]/findings/[findingId]/page.tsx` (server component, `async`)

### Data fetched

- `getRun(runId)` — existence check
- `getFinding(findingId)` — single finding (404s if missing)
- `listTracedSteps(finding.id)` — ordered traced steps
- `listReviews(finding.id)` — prior human reviews

### What loads

1. **Back link** — `<Link href="/runs/${runId}/findings">` with arrow icon, label "Findings".
2. **FindingDetail** (`components/findings/FindingDetail.tsx`, server component, async):

**Renders:**

- **Header section**:
  - `<SeverityBadge severity={finding.severity} />`
  - `<VerificationBadge state={finding.verificationState} />`
  - Finding title
  - Category and CWE (e.g., "sql_injection · CWE-89")
  - File path and line range (e.g., `app.ts:9-11`)

- **If `verificationState === "discarded"`**:
  - Shows "Not a confirmed finding" banner with `finding.discardReason`.
  - Hides the verification description section.
  - Hides the traced path section entirely.

- **Verification description** (when not discarded):
  - Shows `finding.severityReasoning` if present.

- **Evidence** (`<EvidenceLedger>`, client component):
  - If `finding.evidence` is empty: not rendered.
  - Each evidence item is expandable (click to toggle):
    - Collapsed: summary text truncated
    - Expanded: full detail text, optional link to trajectory event
  - "Expand all" / "Collapse all" buttons.

- **Remediation** (only if `finding.remediation` is truthy):
  - Shows remediation text.

- **Traced path** (only when `!isDiscarded && tracedSteps.length > 0`):
  - Ordered list of traced steps, each showing:
    - Step index, file path, line range
    - Code snippet (syntax highlighted via `<CodeSnippet>` using Shiki)

- **Code snippet** (`components/shared/CodeSnippet.tsx`, server component, async):
  - Syntax highlights code using Shiki with a `startLine` offset.
  - Renders both dark and light theme versions; CSS toggles visibility based on `.dark` class on `<html>`.

- **Prior reviews** (only when `reviews.length > 0`):
  - Each review shows: action (accept/dismiss/flag_for_discussion with underscores replaced by spaces), optional note, timestamp.

---

## 8. Route: `/runs/[runId]/trajectory` — Full Trajectory

**File**: `app/runs/[runId]/trajectory/page.tsx` (server component, `async`)

### Data fetched

- `getRun(runId)` — existence check
- `listEvents(runId)` — all events

### What loads

1. **Back link** — `<Link href="/runs/${runId}">` with arrow icon, label "Run {runId}".
2. **FullTrajectory** (`components/run/FullTrajectory.tsx`, client component):

**State**:
- `kindFilter: EventKind | "all"` — event kind filter
- `search: string` — text search
- `expanded: Set<number>` — expanded event IDs

**Renders:**

- **Toolbar**:
  - Filter chips for each event kind: All, phase_started, plan_step, tool_call, tool_result, tool_error, retry, verification_verdict, human_checkpoint, finding_emitted, candidate_discarded, run_error
  - Search input — text filter on event summary
  - "Export JSONL" button

- **Event list** — filtered by kind and search text:
  - Each row is expandable (click to toggle):
    - Collapsed: glyph, summary, agent, phase, timestamp
    - Expanded: full payload JSON (formatted)
  - "No events match" when filtered list is empty.

**Export** (`exportJsonl()`):
1. Serializes events as JSONL (one JSON object per line).
2. Creates a `Blob` with `application/jsonl` type.
3. Downloads as `run-${runId}-trajectory.jsonl`.

---

## 9. Route: `/compare` — Compare Selector

**File**: `app/compare/page.tsx` (server component)

### Data fetched

- `listRuns()` — all runs
- `listLatestComparablePairs(runs)` — derives pairs where both a baseline and advanced run exist for the same target, picking the most recent completed run per mode.

### What loads

1. **Title**: "Compare runs"
2. **Subtitle**: "Select a pair of baseline and advanced runs to compare."
3. For each comparable pair:
   - Target name
   - `<ModeBadge mode="baseline" />` with run ID and status
   - `<ModeBadge mode="advanced" />` with run ID and status
   - `<Link href="/compare/${pair.baseline.id}/${pair.advanced.id}">` labeled "Compare this pair"
4. If no comparable pairs: shows empty state with "No comparable runs yet. Run both baseline and advanced on the same codebase to see a comparison."

---

## 10. Route: `/compare/[baselineId]/[advancedId]` — Comparison Detail

**File**: `app/compare/[baselineId]/[advancedId]/page.tsx` (server component, `async`)

### Data fetched

- `getRun(baselineId)` and `getRun(advancedRun)` — both runs
- `listFindings(baselineRun.id)` and `listFindings(advancedRun.id)` — findings for each
- `listEvaluationCases()` and `getEvaluationCase(caseOf)` — evaluation fixtures
- `computeCaseOutcome(...)` and `buildComparison(...)` — metric computations from `lib/eval/metrics.ts`

### What loads

1. **Back link** — `<Link href="/compare">` with arrow icon, label "Back to compare".
2. **VerdictHeader** (`components/compare/VerdictHeader.tsx`):
   - Shows overall direction: "improved" (green), "regressed" (red), "unchanged" (muted), or "no data" (muted).
   - Displays F1 scores for baseline and advanced.
3. **MetricTable** (`components/compare/MetricTable.tsx`):
   - 8 metric rows:

     | Metric | Baseline | Advanced | Delta | Direction |
     |--------|----------|----------|-------|-----------|
     | Precision | value | value | +/- | higher=better |
     | Recall | value | value | +/- | higher=better |
     | F1 | value | value | +/- | higher=better |
     | False Positives | value | value | +/- | lower=better |
     | False Negatives | value | value | +/- | lower=better |
     | Findings per True Positive | value | value | +/- | lower=better |
     | Avg Wall-Clock | value | value | +/- | lower=better |
     | Total Tokens | value | value | +/- | lower=better |

   - Delta cells are color-coded: green for improved, red for regressed, neutral for zero, faint for null.

4. **CaseBreakdown** (`components/compare/CaseBreakdown.tsx`):
   - Per-case table showing baseline vs advanced results.
   - Shows disagreement badge: "improved" (green), "regressed" (red), or "tie" (muted).

5. **MethodNote** (`components/compare/MethodNote.tsx`):
   - Shows the model, max tokens, temperature, and phase configuration for both baseline and advanced runs.

---

## 11. Global Keyboard Shortcuts

Defined in `lib/ui/shortcuts.ts`. Displayed in the ShortcutHelp modal.

### Shortcut Definitions

| Keys | Label | Scopes |
|------|-------|--------|
| `Ctrl+K` | Command palette | global |
| `?` | Shortcut reference | global |
| `j` | Next item | run, findings |
| `k` | Previous item | run, findings |
| `Enter` | Open / scroll to | run, findings |
| `Esc` | Close / deselect | global |
| `g f` | Go to findings | run |
| `g r` | Go to run | run |
| `g c` | Go to compare | run |
| `1` | Toggle critical | findings |
| `2` | Toggle high | findings |
| `3` | Toggle medium | findings |
| `4` | Toggle low | findings |
| `/` | Jump to top | run |
| `e` | Export | run |

### Shortcut Implementation by Component

**CommandPalette** (`components/shared/CommandPalette.tsx`):
- `Cmd/Ctrl+K` — toggles open/closed, resets query and selection index.

**ShortcutHelp** (`components/shared/ShortcutHelp.tsx`):
- `?` (when not in an input element) — toggles the shortcut reference modal.
- `Escape` (when modal is open) — closes modal.
- Backdrop click — closes modal.

**TrajectoryStream** (`components/run/TrajectoryStream.tsx`):
- `g` then `f` (within 1s) — navigates to `/runs/${runId}/findings`.
- `g` then `r` (within 1s) — navigates to `/runs/${runId}`.
- `g` then `c` (within 1s) — navigates to `/compare`.
- `j` — increments `selectedIndex` (clamped to list length).
- `k` — decrements `selectedIndex` (clamped to 0).
- `Enter` — scrolls the selected event row into view.
- `Escape` — sets `selectedIndex = -1`.
- `/` — scrolls the event list container to the top.
- `e` (without Ctrl/Meta held) — calls `exportJsonl()`.

**FindingsTable** (`components/findings/FindingsTable.tsx`):
- `j` — increments `selectedIndex`.
- `k` — decrements `selectedIndex`.
- `Enter` — navigates to `/runs/${runId}/findings/${filtered[selectedIndex].id}`.
- `Escape` — sets `selectedIndex = -1`.
- `1` — toggles severity filter to/from `"critical"`.
- `2` — toggles severity filter to/from `"high"`.
- `3` — toggles severity filter to/from `"medium"`.
- `4` — toggles severity filter to/from `"low"`.

All keyboard handlers check `e.target instanceof HTMLElement && e.target.closest("input, textarea, select")` to avoid firing when the user is typing in a form field. The `?` shortcut additionally checks `e.key !== "/"` to avoid conflicts.

---

## 12. Command Palette (Ctrl+K)

**File**: `components/shared/CommandPalette.tsx`

### How it opens

Global `Cmd/Ctrl+K` listener in `handleKeyDown`. Resets `query` to `""` and `selectedIndex` to `0`.

### What it shows

- Search input (auto-focused)
- Filtered list of actions (max 10 displayed)

### Available Actions

The palette builds a static list from the runs prop plus fixed navigation actions:

| Label | Action | Destination |
|-------|--------|-------------|
| "Go to Runs" | `router.push("/")` | Home page |
| "New run" | `router.push("/runs/new")` | New run page |
| "Compare" | `router.push("/compare")` | Compare page |
| For each run: "Run {run.id}" | `router.push("/runs/${run.id}")` | Run detail page |

### Keyboard inside palette

- `ArrowDown` — moves selection down
- `ArrowUp` — moves selection up
- `Enter` — selects highlighted item, navigates, closes palette
- `Escape` — closes palette
- Typing in the input — filters the list, resets selection to 0

### Click behavior

- Clicking a result item — navigates to its `href` and closes palette.
- Clicking the backdrop — closes palette.
- Clicking the palette content — `stopPropagation()` (prevents backdrop close).

---

## 13. API Routes

### POST `/api/runs` — Create and Start a Run

**File**: `app/api/runs/route.ts`

**Request body** (JSON):
```json
{ "caseId": "FIX-001", "mode": "advanced" }
```

**Validation**:
- `mode` must be `"baseline"` or `"advanced"` → 400 if not
- `caseId` is required → 400 if missing
- `caseId` must match a known evaluation case → 400 if unknown
- At least one Groq API key must be configured → 500 if none

**Server-side behavior**:
1. Looks up the evaluation case via `getEvaluationCase(caseId)`.
2. Builds a `RunConfig` with model (`GROQ_MODEL` env or `"qwen/qwen3.8-27b"`), maxTokens (8192), temperature (0.1), and phases (`["scan","trace","verify"]` for advanced, `["single"]` for baseline).
3. Generates a deterministic run ID via `generateRunId(mode, caseId)` (8-char hex SHA-256 of `mode|caseId|timestamp`).
4. Persists the run via `createRun(run)` (status: `"pending"`).
5. Fires off `runPipeline(run)` as a background task (`void`).
6. Returns `{ runId, status: "pending" }` with status 201.

**Error responses**:
- 400: `{ error: "Invalid JSON body" }`
- 400: `{ error: "mode must be 'baseline' or 'advanced'" }`
- 400: `{ error: "caseId is required in request body" }`
- 400: `{ error: "Unknown evaluation case: ..." }`
- 500: `{ error: "No Groq API keys configured. ..." }`

---

### GET `/api/runs/[runId]/stream` — SSE Live Trajectory

**File**: `app/api/runs/[runId]/stream/route.ts`

**URL parameter**: `runId`

**Response**: Server-Sent Events stream (`text/event-stream`).

**Behavior**:
1. Looks up the run via `getRun(runId)`. Returns 404 plain text `"Not found"` if missing.
2. Replays all persisted events from `listEvents(runId)` as SSE `data:` messages.
3. Sends `: connected\n\n` SSE comment.
4. If the run is in a terminal state (`completed`, `completed_with_errors`, `failed`, `cancelled`): closes the stream immediately after replay.
5. Otherwise: subscribes to the live in-process event publisher via `subscribeToRun(runId, callback)`. New events are forwarded as they arrive.
6. Starts a 15-second heartbeat interval sending `: keepalive\n\n` comments.
7. Handles client abort via `req.signal.addEventListener("abort", ...)` to clean up.

**Headers**:
- `Content-Type: text/event-stream`
- `Cache-Control: no-cache, no-transform`
- `Connection: keep-alive`
- `X-Accel-Buffering: no`

---

### POST `/api/findings/[findingId]/review` — Human Review

**File**: `app/api/findings/[findingId]/review/route.ts`

**URL parameter**: `findingId`

**Request body** (JSON):
```json
{ "action": "accept", "note": "optional comment" }
```

**Validation**:
- `action` must be one of: `"accept"`, `"dismiss"`, `"flag_for_discussion"` → 400 if not
- Finding must exist → 404 if not found

**Server-side behavior**:
1. Looks up finding via `getFinding(findingId)`.
2. Constructs a `Review` object:
   - `id: 0` (placeholder, auto-incremented by SQLite)
   - `findingId` from URL
   - `action` from body
   - `note` from body (or `null` if not provided)
   - `reviewer: "local"` (hardcoded)
   - `createdAt: Date.now()`
3. Inserts via `insertReview(review)`.
4. Returns `{ ok: true }` with status 201.

**Error responses**:
- 404: `{ error: "Finding not found" }`
- 400: `{ error: "Invalid JSON body" }`
- 400: `{ error: "action must be one of: accept, dismiss, flag_for_discussion" }`
- 500: `{ error: "Failed to save review: ..." }`

---

## 14. Run Lifecycle & Statuses

### Status Type

Defined in `lib/domain/run.ts`:
```typescript
type RunStatus = "pending" | "running" | "completed" | "completed_with_errors" | "failed" | "cancelled";
```

### Status Transitions

| From | To | Trigger | Where |
|------|----|---------|-------|
| (new) | `pending` | `createRun()` called by POST `/api/runs` | `lib/persistence/repos.ts` `createRun` |
| `pending` | `running` | `setRunStarted(runId, Date.now())` called at start of `runPipeline` | `lib/agent/run.ts:34` |
| `running` | `completed` | Pipeline finishes with 0 errors | `lib/agent/run.ts:83` via `updateRunStatus` |
| `running` | `completed_with_errors` | Pipeline finishes with >0 errors | `lib/agent/run.ts:81` via `updateRunStatus` |
| `running` | `failed` | Unhandled exception in pipeline | `lib/agent/run.ts:86` via `updateRunStatus` |
| `running` | `cancelled` | Not triggered by any current code path | N/A |

### What the User Sees at Each Stage

| Status | StatusDot color | PhaseRail dots | Header behavior | Summary shown? |
|--------|----------------|----------------|-----------------|----------------|
| `pending` | gray | all pending | Shows "pending" + elapsed time | No |
| `running` | amber | active phase pulses, completed green | Shows "running" + live elapsed | No |
| `completed` | green | all completed (green) | Shows duration | Yes |
| `completed_with_errors` | amber | mixed (green + some failed) | Shows duration + error message | Yes |
| `failed` | red | varies | Shows error message | Yes |
| `cancelled` | gray | varies | Shows cancellation | Yes |

### Pipeline Flow

**Advanced mode** (`runAdvanced` in `lib/agent/run.ts`):
1. `framePhase("scan")` → creates scanner agent, runs `scanAgent({ context, files })`, persists findings.
2. `framePhase("trace")` → creates tracer agent, runs `traceAgent({ context, candidates })` with scan output.
3. `framePhase("verify")` → creates verifier agent, runs `verifyAgent({ context, findings })` with traced output.
4. Persists outcomes (confirmed/needs_review/discarded findings + traced steps).
5. Returns error count.

**Baseline mode** (`runBaseline` in `lib/agent/run.ts`):
1. `framePhase("scan")` → creates baseline agent, runs `baselineAgent({ context, files })`.
2. Persists candidates as `needs_review` findings.
3. No tracing or verification phase.

Each phase is wrapped in `framePhase` which:
- Creates a phase record via `createPhase()`
- Emits `phase_started` event
- Runs the function
- Updates phase with duration via `updatePhase()`
- Emits `phase_completed` event
- On error: emits `run_error`, updates run status to `"failed"`, rethrows

### Run ID Generation

`generateRunId(mode, target)` in `lib/persistence/run-id.ts`:
- Computes `SHA-256("${mode}|${target}|${Date.now()}")`
- Returns first 8 hex characters
- Example: `a3f2b1c0`

---

## 15. Human Review Flow

### Overview

Human review allows a user to accept, dismiss, or flag a finding for discussion. Reviews are persisted in the `reviews` table and displayed on the finding detail page.

### Step-by-Step Flow

1. **Navigate to a finding**: From the findings list (`/runs/[runId]/findings`), click any row → navigates to `/runs/[runId]/findings/[findingId]`.

2. **View the finding detail**: The `FindingDetail` component renders severity, verification state, evidence, traced path, and remediation.

3. **Open the HumanGate form**: The `<HumanGate findingId={finding.id} />` component renders a review form at the bottom of the finding detail page.

4. **Select an action**: Three radio buttons:
   | Value | Label | Meaning |
   |-------|-------|---------|
   | `accept` | Accept | The finding is valid and should be kept |
   | `dismiss` | Dismiss | The finding is a false positive |
   | `flag` | Flag for discussion | Needs team discussion before deciding |

5. **Optional note**: A `<textarea>` for adding a comment (required field label says "Add a note...").

6. **Submit**: Click "Record decision" button (or "Saving..." while in flight).
   - Calls `POST /api/findings/${findingId}/review` with `{ action, note }`.
   - On success: shows "Decision recorded" confirmation, calls `router.refresh()` to reload the page data.
   - On error: shows error alert.

7. **What gets persisted** (via `insertReview` in `lib/persistence/repos.ts`):
   - A row in the `reviews` table with: `findingId`, `action`, `note`, `reviewer: "local"`, `createdAt`.

8. **What changes on screen after submission**:
   - The page reloads via `router.refresh()`.
   - The "Prior reviews" section in `FindingDetail` now shows the new review with its action and note.
   - The finding's verification state does NOT change (reviews are informational, not state-changing).

### Prior Reviews Display

In `FindingDetail`, if `reviews.length > 0`:
- A "Prior reviews" section shows each review:
  - Action label (with underscores replaced by spaces: "flag_for_discussion" → "flag for discussion")
  - Note text (if present)
  - Timestamp

---

## 16. Export Flows

### Findings JSON Export

**Trigger**: "Export" button on the findings list page (`/runs/[runId]/findings`).

**Component**: `FindingsExport` (`components/findings/FindingsExport.tsx`).

**Flow**:
1. Click "Export" → shows confirmation state with "Confirm export" button.
2. Click "Confirm export" → calls `exportFindings()`.
3. `exportFindings()`:
   - `JSON.stringify(findings, null, 2)` — pretty-printed JSON array of all findings.
   - Creates `Blob` with type `application/json`.
   - Creates temporary `<a>` element, sets `href` to `URL.createObjectURL(blob)`.
   - Sets `download` attribute to `run-findings-${runId}.json`.
   - Clicks programmatically, revokes URL.
4. Shows "Exported" text.

**File produced**: `run-findings-{runId}.json`

**Contents**: JSON array where each element is a `Finding` object with fields: `id`, `runId`, `severity`, `title`, `category`, `cwe`, `filePath`, `startLine`, `endLine`, `severityReasoning`, `verificationState`, `discardReason`, `remediation`, `evidence`, `createdAt`.

---

### Trajectory JSONL Export (Run Detail Page)

**Trigger**: "Export" button on the run detail page (`/runs/[runId]`), or pressing `e` key.

**Component**: `TrajectoryStream` (`components/run/TrajectoryStream.tsx`).

**Flow**:
1. Click "Export" (or press `e`) → calls `exportJsonl()`.
2. `exportJsonl()`:
   - Maps each event to `JSON.stringify(event)` and joins with `\n`.
   - Creates `Blob` with type `application/jsonl`.
   - Creates temporary `<a>` element, sets `href` to `URL.createObjectURL(blob)`.
   - Sets `download` attribute to `run-${runId}-trajectory.jsonl`.
   - Clicks programmatically, revokes URL.

**File produced**: `run-{runId}-trajectory.jsonl`

**Contents**: One JSON object per line, each being a `RunEvent` with fields: `id`, `runId`, `sequence`, `kind`, `timestamp`, `agent`, `phase`, `summary`, `payload`.

---

### Trajectory JSONL Export (Full Trajectory Page)

**Trigger**: "Export JSONL" button on the full trajectory page (`/runs/[runId]/trajectory`).

**Component**: `FullTrajectory` (`components/run/FullTrajectory.tsx`).

**Flow**: Identical to the run detail export — serializes filtered events as JSONL and downloads.

**File produced**: `run-${runId}-trajectory.jsonl`

---

## 17. Dark / Light Mode

### Where it lives

- **Toggle**: No visible toggle button in the UI. Theme is auto-detected.
- **Persistence**: `localStorage.theme` (values: `"dark"` or `"light"`).
- **Initialization**: `ThemeInit` component (`components/layout/ThemeInit.tsx`) injects an inline `<script>` into `<head>` that runs before React hydration.

### How it works

1. On first load, the inline script:
   - Checks `localStorage.theme`.
   - If not set, checks `window.matchMedia("(prefers-color-scheme: dark)")`.
   - Sets `document.documentElement.classList.toggle("dark", ...)` accordingly.

2. CSS (`app/globals.css`) uses `@media (prefers-color-scheme: dark)` and `.dark` class selectors to define two complete color palettes:
   - **Light theme**: `--base-0` through `--base-10` mapped to foreground/surface/border roles.
   - **Dark theme**: inverted mapping with `--dark-*` variants.

3. The `.dark` class on `<html>` activates dark theme CSS rules.

4. `CodeSyntax` components (`CodeSnippet.tsx`) render both dark and light syntax-highlighted versions. CSS rules toggle visibility based on `.dark` class.

### How to switch

There is no manual toggle button. The theme follows the OS preference or whatever was last stored in `localStorage.theme`. Users can change it via:
- Browser dev tools: `document.documentElement.classList.toggle("dark")`
- OS-level dark mode setting
- Manually: `localStorage.setItem("theme", "dark")` or `"light"`, then reload

> **Note**: There is no UI toggle button for theme switching. This is a deliberate design choice — the theme follows the system preference by default.

---

## Appendix: Database Schema

**File**: `lib/persistence/db.ts` (migrations)

### Tables

| Table | Purpose |
|-------|---------|
| `runs` | Run records (id, mode, target, status, config JSON, timestamps, error) |
| `phases` | Phase records per run (name, status, duration) |
| `events` | Trajectory events per run (sequence, kind, agent, phase, summary, payload JSON) |
| `findings` | Security findings per run (severity, title, category, verification state, evidence JSON) |
| `traced_steps` | Traced data-flow steps per finding (step index, file, lines, snippet) |
| `reviews` | Human reviews per finding (action, note, reviewer, timestamp) |
| `eval_results` | Evaluation metrics per comparison (case, metric, baseline/advanced values, delta) |

### Indexes

- `idx_runs_status` on `runs(status)`
- `idx_events_run` on `events(run_id)`
- `idx_findings_run` on `findings(run_id)`
- `idx_traced_steps_finding` on `traced_steps(finding_id)`
- `idx_reviews_finding` on `reviews(finding_id)`
- `idx_eval_results_baseline` on `eval_results(baseline_run_id)`
- `idx_eval_results_advanced` on `eval_results(advanced_run_id)`

---

## Appendix: Evaluation Cases

**File**: `lib/eval/fixtures/index.ts`

| Case ID | Name | Fixture Path | Vulnerability | CWE | Severity | Lines |
|---------|------|-------------|---------------|-----|----------|-------|
| FIX-001 | SQL Injection | fixtures/express-sqli | User input concatenated into SQL query | CWE-89 | critical | app.ts:9-11 |
| FIX-002 | Cross-Site Scripting | fixtures/express-xss | User input interpolated into HTML | CWE-79 | high | app.ts:14-16 |
| FIX-003 | Path Traversal | fixtures/express-path-traversal | User filename joined without normalization | CWE-22 | high | app.ts:18-20 |
| FIX-004 | SSRF | fixtures/express-ssrf | User URL fetched without allowlist | CWE-918 | high | app.ts:22-24 |
| FIX-005 | Insecure Deserialization | fixtures/express-deserialization | Attacker-controlled cookie deserialized | CWE-502 | critical | app.ts:26-28 |

---

## Appendix: Component Inventory

| Component | File | Client? | Purpose |
|-----------|------|---------|---------|
| `Sidebar` | `components/layout/Sidebar.tsx` | Yes | Left navigation |
| `ClientShell` | `components/layout/ClientShell.tsx` | Yes | Overlay host (palette, shortcut help) |
| `ThemeInit` | `components/layout/ThemeInit.tsx` | No | Dark mode bootstrap script |
| `CommandPalette` | `components/shared/CommandPalette.tsx` | Yes | Ctrl+K command palette |
| `ShortcutHelp` | `components/shared/ShortcutHelp.tsx` | Yes | Shortcut reference modal |
| `EmptyState` | `components/shared/EmptyState.tsx` | Yes | Empty state placeholder |
| `CodeSnippet` | `components/shared/CodeSnippet.tsx` | No | Syntax-highlighted code block |
| `SeverityBadge` | `components/shared/SeverityBadge.tsx` | No | Severity indicator (C/H/M/L) |
| `VerificationBadge` | `components/shared/VerificationBadge.tsx` | No | Verification state indicator |
| `ModeBadge` | `components/shared/ModeBadge.tsx` | No | Mode indicator (baseline/advanced) |
| `StatusDot` | `components/shared/StatusDot.tsx` | No | Run status dot |
| `MonoText` | `components/shared/MonoText.tsx` | No | Monospace text wrapper |
| `RunHeader` | `components/run/RunHeader.tsx` | No | Run detail header bar |
| `PhaseRail` | `components/run/PhaseRail.tsx` | No | Phase progress indicator |
| `RunSummary` | `components/run/RunSummary.tsx` | Yes | Post-run summary stats |
| `TrajectoryStream` | `components/run/TrajectoryStream.tsx` | Yes | Live event stream with SSE |
| `EventRow` | `components/run/EventRow.tsx` | No | Single event row |
| `EventInspector` | `components/run/EventInspector.tsx` | Yes | Event detail panel |
| `RunsTable` | `components/run/RunsTable.tsx` | Yes | Home page runs table |
| `NewRunForm` | `components/run/NewRunForm.tsx` | Yes | New run creation form |
| `FullTrajectory` | `components/run/FullTrajectory.tsx` | Yes | Full trajectory viewer |
| `FindingsTable` | `components/findings/FindingsTable.tsx` | Yes | Findings list with filters |
| `FindingDetail` | `components/findings/FindingDetail.tsx` | No | Single finding detail view |
| `EvidenceLedger` | `components/findings/EvidenceLedger.tsx` | Yes | Expandable evidence list |
| `FindingsExport` | `components/findings/FindingsExport.tsx` | Yes | Findings JSON export |
| `HumanGate` | `components/findings/HumanGate.tsx` | Yes | Human review form |
| `VerdictHeader` | `components/compare/VerdictHeader.tsx` | No | Comparison verdict banner |
| `MetricTable` | `components/compare/MetricTable.tsx` | No | Metric comparison table |
| `CaseBreakdown` | `components/compare/CaseBreakdown.tsx` | No | Per-case comparison rows |
| `MethodNote` | `components/compare/MethodNote.tsx` | No | Method configuration display |
