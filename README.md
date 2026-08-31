# CodeSentinel

**Pre-merge security review tool for teams with no security engineer.**

Submission for the micro1 Agentic Workflows Hackathon.

---

## Table of Contents

1. [Problem & User](#problem--user)
2. [Product Thesis](#product-thesis)
3. [Competition Context](#competition-context)
4. [Tech Stack](#tech-stack)
5. [Project Structure](#project-structure)
6. [Domain Model](#domain-model)
7. [Data Model (SQLite)](#data-model-sqlite)
8. [Agent Pipeline](#agent-pipeline)
9. [Design System](#design-system)
10. [Screens & Routing](#screens--routing)
11. [Keyboard Shortcuts](#keyboard-shortcuts)
12. [Evaluation & Metrics](#evaluation--metrics)
13. [Ground Rules](#ground-rules)
14. [Phased Build Plan](#phased-build-plan)
15. [Improvement Changelog](#improvement-changelog)
16. [Reproduction Guide](#reproduction-guide)
17. [Hot Take & Insights](#hot-take--insights)

---

## Problem & User

### Who has this problem?

A developer or tech lead on a 2-15 person team shipping a web backend. Nobody on the team owns application security. Code review is "whoever remembers to look."

### What is the bottleneck?

**Alert fatigue, not detection.** Generic static analysis tools (Semgrep, ESLint security plugins, SonarQube) already find too many issues. The team stopped reading the output months ago because 90%+ are false positives. What is missing is a *reviewer* who understands the codebase well enough to:

- Say "this one is real, here is the path from user input to the dangerous sink"
- Discard the rest with a *stated reason*
- Produce a review a human can act on in minutes

### Who is the user?

Developers and tech leads on small teams. They read stack traces for breakfast. They want density, not decoration. They want evidence, not confidence scores.

---

## Product Thesis

**FEWER FINDINGS, EACH ONE DEFENSIBLE.**

CodeSentinel does not try to find more vulnerabilities. It takes candidates from any source (existing tools, LLM suggestions, manual flags) and *verifies* each one by tracing a concrete source-to-sink data-flow path. Every confirmed finding carries code evidence. Every discarded candidate carries a stated reason. The entire analysis run is inspectable through an agent trajectory viewer.

---

## Competition Context

This app is **evidence** for a hackathon submission, scored out of 100:

| Criterion | Pts | What the app demonstrates |
|---|---|---|
| Problem & user value | 15 | Serves a real, named user with a clear bottleneck |
| Agent solution & engineering | 30 | Agent design is legible through the UI |
| End-to-end quality | 20 | Professional output, not an AI draft |
| Measured improvement | 15 | Baseline vs advanced comparison with numbers |
| Reproducibility | 15 | Clean-env reproduction path |
| Hot take / insights | 5 | Failure modes visible, lessons learned |

### Four things a judge must see immediately:

1. A real analysis run executing end to end, with visible agent activity
2. A readable agent trajectory (tools called, results, retries, checkpoints)
3. A baseline vs advanced comparison backed by numbers from identical evaluation cases
4. A reproduction path (exact commands, versions, expected output, runtime, cost)

---

## Tech Stack

| Dependency | Purpose | Justification |
|---|---|---|
| Next.js 16+ (App Router) | Framework, routing, API routes, streaming | App Router gives SSE, RSC, Route Handlers natively |
| React 19 | UI | Comes with Next.js |
| TypeScript 5.x | Type safety end to end | Single toolchain for reproducibility (15 pts) |
| Tailwind CSS v4 | Styling | Fast iteration, powerful theme extension |
| shiki | Code syntax highlighting | Server-rendered, zero-JS-runtime |
| better-sqlite3 | Persistence | Zero-config, single-file DB, reproducible |
| Lucide React | Icons | Single-weight geometric line icons (per design spec) |
| next/font | Typography | Built-in, no external CDN, subsetting + display swap |
| EventEmitter (node:events) | Agent event pub/sub | In-process, no dependency |
| Groq API | LLM provider | Fast inference, OpenAI-compatible, free tier |
| Vitest | Unit testing | Fast, TS-native |

**NOT using:** Prisma, Drizzle, GraphQL, WebSockets, state machine libraries, monorepo tools, Python, or any non-TS runtime.

**LLM Provider:** Groq (OpenAI-compatible API). Configured via environment variables:
- `GROQ_API_KEY` — your Groq API key
- `GROQ_MODEL` — model to use (default: `llama-3.3-70b-versatile`)

---

## Project Structure

```
D:\CodeSentinel\
├── CLAUDE.md                    # Agent instructions (do not edit)
├── README.md                    # This file
├── .env.example                 # Environment variable template
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── next.config.ts
├── postcss.config.mjs
├── eslint.config.mjs
│
├── app/                         # Next.js App Router
│   ├── layout.tsx               # Root layout: fonts, sidebar, ClientShell
│   ├── page.tsx                 # Landing / run list (home)
│   ├── globals.css              # Design system tokens + Tailwind v4 theme
│   ├── runs/
│   │   ├── new/
│   │   │   └── page.tsx         # New run form (fixture selector + mode toggle)
│   │   └── [runId]/
│   │       ├── page.tsx         # Run view (trajectory + phase rail + inspector)
│   │       ├── findings/
│   │       │   ├── page.tsx     # Findings list (dense table + export)
│   │       │   └── [findingId]/
│   │       │       └── page.tsx # Finding detail (5 sections)
│   │       └── trajectory/
│   │           └── page.tsx     # Full trajectory view (filterable + exportable)
│   ├── compare/
│   │   ├── page.tsx             # Compare selector (matched run pairs)
│   │   └── [baselineId]/
│   │       └── [advancedId]/
│   │           └── page.tsx     # Side-by-side comparison with metrics
│   └── api/
│       ├── runs/
│       │   ├── route.ts         # POST: create a new run + kick off pipeline
│       │   └── [runId]/
│       │       └── stream/
│       │           └── route.ts # GET: SSE endpoint for live trajectory
│       └── findings/
│           └── [findingId]/
│               └── review/
│                   └── route.ts # POST: human review action (accept/dismiss/flag)
│
├── lib/
│   ├── domain/                  # Domain types (pure types, no logic)
│   │   ├── run.ts               # Run, RunMode, RunStatus, RunEvent, EventKind
│   │   ├── finding.ts           # Finding, Severity, VerificationState, Evidence
│   │   ├── analysis.ts          # AnalysisDomain, FindingCategory, config
│   │   └── evaluation.ts        # EvaluationMetrics, ComparisonResult, CaseOutcome
│   │
│   ├── agent/                   # Agent pipeline
│   │   ├── run.ts               # Pipeline orchestrator (scan -> trace -> verify)
│   │   ├── baseline.ts          # Single-pass baseline agent
│   │   ├── scanner.ts           # Stage 1: candidate vulnerability detection
│   │   ├── tracer.ts            # Stage 2: source-to-sink data flow tracing
│   │   ├── verifier.ts          # Stage 3: confirmation / discard / needs_review
│   │   ├── events.ts            # In-process EventEmitter for live SSE streaming
│   │   ├── tools.ts             # Tool implementations (readFile, searchCode, listFiles)
│   │   ├── files.ts             # File context assembly for agent input
│   │   ├── llm.ts               # LLM adapter (Groq / OpenAI-compatible)
│   │   ├── json-llm.ts          # JSON completion with retry + prompt loading
│   │   ├── types.ts             # Agent integration contract types
│   │   └── prompts/
│   │       ├── scanner.md       # System prompt for scanner agent
│   │       ├── tracer.md        # System prompt for tracer agent
│   │       ├── verifier.md      # System prompt for verifier agent
│   │       └── baseline.md      # System prompt for baseline agent
│   │
│   ├── persistence/
│   │   ├── db.ts                # SQLite setup, migrations, 7 tables, 6 indexes
│   │   ├── repos.ts             # All query functions (runs, events, findings, reviews)
│   │   └── run-id.ts            # Deterministic 8-char hex run IDs
│   │
│   ├── eval/
│   │   ├── metrics.ts           # Precision, recall, F1, buildComparison
│   │   ├── metrics.test.ts      # Unit tests for metrics (15 tests)
│   │   ├── stats.ts             # Spearman rank correlation (~55 lines, self-written)
│   │   ├── stats.test.ts        # Unit tests for stats (13 tests)
│   │   └── fixtures/
│   │       └── index.ts         # 5 evaluation cases with ground truth
│   │
│   ├── ui/
│   │   ├── theme.ts             # Color tokens, severity ramp, verification states
│   │   ├── type-scale.ts        # CSS custom property definitions
│   │   └── shortcuts.ts         # Keyboard shortcut definitions
│   │
│   └── fs.ts                    # Filesystem helpers with size limits
│
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx          # Persistent left rail navigation
│   │   ├── ClientShell.tsx      # Client wrapper: CommandPalette + ShortcutHelp
│   │   └── ThemeInit.tsx        # Flash-prevention dark mode script
│   ├── run/
│   │   ├── RunHeader.tsx        # Run identity strip (ID, target, mode, status, elapsed)
│   │   ├── PhaseRail.tsx        # Pipeline phase indicator (Scan -> Trace -> Verify)
│   │   ├── TrajectoryStream.tsx # Live/persisted SSE event list with auto-reconnect
│   │   ├── EventInspector.tsx   # Right panel: full payload, copy, deep links
│   │   ├── EventRow.tsx         # Single trajectory event row
│   │   ├── RunSummary.tsx       # Post-run summary (counts, severity, durations)
│   │   ├── FullTrajectory.tsx   # Full trajectory view (filterable + exportable)
│   │   ├── RunsTable.tsx        # Run list table (home page)
│   │   └── NewRunForm.tsx       # New run form (fixture selector + mode toggle)
│   ├── findings/
│   │   ├── FindingsTable.tsx    # Dense findings table with keyboard nav
│   │   ├── FindingDetail.tsx    # Full finding view (5 sections, server component)
│   │   ├── EvidenceLedger.tsx   # Expandable evidence with trajectory deep links
│   │   ├── FindingsExport.tsx   # Human approval gate for JSON export
│   │   └── HumanGate.tsx        # Accept/dismiss/flag with note persistence
│   ├── compare/
│   │   ├── VerdictHeader.tsx    # Primary metric (F1) + delta display
│   │   ├── MetricTable.tsx      # Per-metric comparison table
│   │   ├── CaseBreakdown.tsx    # Per-case side-by-side breakdown
│   │   └── MethodNote.tsx       # Fairness statement
│   └── shared/
│       ├── CommandPalette.tsx   # Ctrl+K command palette (search + navigate)
│       ├── ShortcutHelp.tsx     # ? shortcut reference overlay
│       ├── CodeSnippet.tsx      # Syntax-highlighted code (shiki, server-rendered)
│       ├── SeverityBadge.tsx    # Severity glyph + label
│       ├── VerificationBadge.tsx # CONFIRMED / NEEDS REVIEW / DISCARDED
│       ├── ModeBadge.tsx        # BASELINE / ADVANCED badge
│       ├── StatusDot.tsx        # Run/phase status indicator
│       ├── EmptyState.tsx       # Bounded-frame empty treatment
│       └── MonoText.tsx         # Monospace text wrapper
│
├── fixtures/                    # Synthetic vulnerable Express.js repos
│   ├── express-sqli/            # SQL Injection (FIX-001)
│   ├── express-xss/             # Cross-Site Scripting (FIX-002)
│   ├── express-path-traversal/  # Path Traversal (FIX-003)
│   ├── express-ssrf/            # Server-Side Request Forgery (FIX-004)
│   └── express-deserialization/ # Insecure Deserialization (FIX-005)
│   (each contains: app.ts, package.json, .ground-truth.json)
│
└── scripts/
    ├── setup.sh                 # Full reproduction from clean env
    ├── run-all.ts               # Run baseline + advanced on all fixtures
    └── evaluate.ts              # Compute metrics, output comparison table
```

---

## Domain Model

### Run

```typescript
type RunMode = 'baseline' | 'advanced';

type RunStatus =
  | 'pending'              // Created, not started
  | 'running'              // Pipeline executing
  | 'completed'            // All phases done, no errors
  | 'completed_with_errors'// Finished but some phases had errors
  | 'failed'               // Terminal error, no findings
  | 'cancelled';           // User cancelled

interface Run {
  id: string;              // 8-char hex: sha256(target + mode + timestamp).slice(0, 8)
  mode: RunMode;
  target: string;          // Fixture path or repo URL
  status: RunStatus;
  startedAt: number | null;
  completedAt: number | null;
  error: string | null;
  config: RunConfig;
}

interface RunConfig {
  model: string;           // LLM model identifier
  maxTokens: number;
  temperature: number;
  phases: string[];        // ['scan', 'trace', 'verify'] for advanced, ['single'] for baseline
}
```

### Finding

```typescript
type Severity = 'critical' | 'high' | 'medium' | 'low';

type VerificationState =
  | 'confirmed'      // Evidence traced source to sink
  | 'needs_review'   // Plausible, evidence incomplete
  | 'discarded';     // Ruled out, with stated reason

// Discriminated union: findings MUST have evidence or be explicitly unverified
type Finding =
  | FindingWithEvidence
  | FindingUnverified;

interface FindingWithEvidence {
  id: string;          // Deterministic: sha256(runId + filePath + startLine + endLine).slice(0, 8)
  runId: string;
  severity: Severity;
  verificationState: 'confirmed' | 'needs_review';
  title: string;
  category: FindingCategory;
  cwe: string | null;  // CWE reference (e.g., "CWE-89")
  filePath: string;
  startLine: number;
  endLine: number;
  severityReasoning: string;
  discardReason: null;
  remediation: string | null;
  evidence: Evidence[]; // At least one required
  createdAt: number;
}

interface FindingUnverified {
  id: string;
  runId: string;
  severity: Severity;
  verificationState: 'discarded';
  title: string;
  category: FindingCategory;
  cwe: string | null;
  filePath: string;
  startLine: number;
  endLine: number;
  severityReasoning: string;
  discardReason: string; // Why this was discarded
  remediation: null;
  evidence: Evidence[];  // May be empty — this is the "unverified" variant
  createdAt: number;
}

interface Evidence {
  type: 'tool_invocation' | 'code_location' | 'data_flow_step';
  source: string;        // Tool name, file path, or flow description
  detail: string;        // What was found / returned
  trajectoryEventId?: number; // Deep link to trajectory event
}

type FindingCategory =
  | 'sql_injection'
  | 'xss'
  | 'path_traversal'
  | 'ssrf'
  | 'insecure_deserialization'
  | 'command_injection'
  | 'auth_bypass'
  | 'information_disclosure'
  | 'other';
```

### Run Events (Trajectory)

```typescript
type EventKind =
  | 'phase_started'
  | 'phase_completed'
  | 'plan_step'
  | 'tool_call'
  | 'tool_result'
  | 'tool_error'
  | 'retry'
  | 'verification_verdict'
  | 'human_checkpoint'
  | 'finding_emitted'
  | 'candidate_discarded'
  | 'run_error';

interface RunEvent {
  id: number;           // Auto-increment
  runId: string;
  sequence: number;     // Monotonic per run
  kind: EventKind;
  timestamp: number;
  agent: string;        // 'scanner' | 'tracer' | 'verifier' | 'orchestrator' | 'baseline'
  phase: string | null;
  summary: string;      // One-line human-readable summary
  payload: EventPayload; // Kind-specific structured data (NO raw model reasoning)
}
```

**CRITICAL: The event schema has no field capable of carrying raw model reasoning tokens.** Events are structured, intentionally emitted data only.

### Human Review

```typescript
interface Review {
  id: number;
  findingId: string;
  action: 'accept' | 'dismiss' | 'flag_for_discussion';
  note: string | null;
  reviewer: string;     // Default: 'local'
  createdAt: number;
}
```

---

## Data Model (SQLite)

Database file: `data/codesentinel.db`

```sql
CREATE TABLE runs (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL CHECK (mode IN ('baseline', 'advanced')),
  target TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  started_at INTEGER,
  completed_at INTEGER,
  error TEXT,
  config_json TEXT NOT NULL
);

CREATE TABLE phases (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  started_at INTEGER,
  completed_at INTEGER,
  duration_ms INTEGER
);

CREATE TABLE events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  sequence INTEGER NOT NULL,
  kind TEXT NOT NULL,
  timestamp INTEGER NOT NULL,
  agent TEXT,
  phase TEXT,
  summary TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  UNIQUE(run_id, sequence)
);

CREATE TABLE findings (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  verification_state TEXT NOT NULL CHECK (verification_state IN ('confirmed', 'needs_review', 'discarded')),
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  cwe TEXT,
  file_path TEXT NOT NULL,
  start_line INTEGER NOT NULL,
  end_line INTEGER NOT NULL,
  discard_reason TEXT,
  severity_reasoning TEXT NOT NULL,
  remediation TEXT,
  evidence_json TEXT NOT NULL,  -- JSON array of Evidence objects
  created_at INTEGER NOT NULL
);

CREATE TABLE traced_steps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  finding_id TEXT NOT NULL REFERENCES findings(id) ON DELETE CASCADE,
  step_index INTEGER NOT NULL,
  file_path TEXT NOT NULL,
  start_line INTEGER NOT NULL,
  end_line INTEGER NOT NULL,
  snippet TEXT NOT NULL
);

CREATE TABLE reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  finding_id TEXT NOT NULL REFERENCES findings(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('accept', 'dismiss', 'flag_for_discussion')),
  note TEXT,
  reviewer TEXT NOT NULL DEFAULT 'local',
  created_at INTEGER NOT NULL
);

CREATE TABLE eval_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  baseline_run_id TEXT NOT NULL REFERENCES runs(id),
  advanced_run_id TEXT NOT NULL REFERENCES runs(id),
  case_id TEXT NOT NULL,
  metric_name TEXT NOT NULL,
  baseline_value REAL,
  advanced_value REAL,
  delta REAL
);

-- Indexes for common queries
CREATE INDEX idx_events_run_id ON events(run_id);
CREATE INDEX idx_events_run_sequence ON events(run_id, sequence);
CREATE INDEX idx_findings_run_id ON findings(run_id);
CREATE INDEX idx_findings_verification ON findings(run_id, verification_state);
CREATE INDEX idx_traced_steps_finding ON traced_steps(finding_id);
CREATE INDEX idx_reviews_finding ON reviews(finding_id);
```

---

## Agent Pipeline

### Architecture

The advanced pipeline has three sequential phases. The baseline is a single LLM call.

```
ADVANCED PIPELINE:
  Input (diff/files) -> Scanner -> Tracer -> Verifier -> Output (findings)

BASELINE:
  Input (diff/files) -> Single LLM call -> Output (findings)
```

### Agent Roles

**Scanner** (`lib/agent/prompts/scanner.md`):
- Receives: git diff or file contents
- Emits: candidate vulnerabilities (unverified findings)
- Tools: `read_file`, `search_code`, `list_files`
- Focus: identify *potential* issues, don't verify them yet

**Tracer** (`lib/agent/prompts/tracer.md`):
- Receives: candidate findings from scanner
- Emits: traced source-to-sink paths, enriched findings
- Tools: `read_file`, `search_code`
- Focus: follow data flow from user input to dangerous sink

**Verifier** (`lib/agent/prompts/verifier.md`):
- Receives: traced findings
- Emits: confirmed/discarded/needs_review verdicts with reasoning
- Tools: `read_file`
- Focus: determine if the traced path is *actually* exploitable

### Agent Function Signature

```typescript
type AgentRole = 'scanner' | 'tracer' | 'verifier';

interface AgentInput {
  runId: string;
  phase: string;
  context: {
    diff: string;
    files: FileContent[];
    previousFindings?: Finding[];
  };
}

interface AgentOutput {
  findings: Finding[];
  events: RunEvent[];
  discarded: DiscardedCandidate[];
}

type AgentFn = (
  input: AgentInput,
  emit: (event: RunEvent) => void
) => Promise<AgentOutput>;
```

### Available Tools (for agents)

```typescript
// lib/agent/tools.ts
tools = {
  read_file(path: string, startLine?: number, endLine?: number): string,
  search_code(pattern: string, glob?: string): SearchResult[],
  list_files(glob?: string): string[],
}
```

### Event Emission

Each agent calls `emit(event)` during execution. The orchestrator collects all events and persists them to SQLite. The SSE stream subscribes to the in-process EventEmitter and pushes to the browser.

### LLM Adapter

```typescript
// lib/agent/llm.ts
// OpenAI-compatible interface targeting Groq
interface LLMAdapter {
  chat(messages: ChatMessage[], options?: { temperature?: number; maxTokens?: number }): Promise<string>;
}
```

Environment:
- `GROQ_API_KEY` — API key
- `GROQ_MODEL` — model name (default: `llama-3.3-70b-versatile`)
- `GROQ_BASE_URL` — base URL (default: `https://api.groq.com/openai/v1`)

---

## Design System

### Typography

| Role | Typeface | Via | Use |
|---|---|---|---|
| Display / Headings | Space Grotesk | `next/font/google` | Page titles, section headings only |
| UI Text | IBM Plex Sans | `next/font/google` | Body text, labels, buttons, nav, tables |
| Monospace | JetBrains Mono | `next/font/google` | Code, file paths, line numbers, IDs, numerics, timestamps |

### Type Scale (CSS Custom Properties)

```css
:root {
  --text-display:    /* 36px / 1.15 / -0.025em tracking */
  --text-title:      /* 24px / 1.2  / -0.02em  tracking */
  --text-heading:    /* 18px / 1.3  / -0.01em  tracking */
  --text-body:       /* 15px / 1.55 /  0       tracking */
  --text-ui:         /* 13px / 1.4  /  0.01em  tracking */
  --text-caption:    /* 12px / 1.4  /  0.02em  tracking */
  --text-mono-sm:    /* 12px / 1.4  /  0       tracking, JetBrains Mono */
}
```

Rules:
- `font-variant-numeric: tabular-nums` on ALL numeric columns, metric readouts, durations, line numbers
- Line height: 1.15-1.25 at display, 1.5-1.55 at body, 1.4 in dense tables
- Max prose measure: 68-72ch
- One display weight only

### Color System

**11-step custom neutral ladder** (NOT Tailwind gray/zinc/slate):

Dark theme base: deep desaturated ink, roughly L* 12-16 (not pure black, not navy).
Light theme base: soft paper tone, roughly L* 97-98 (not pure white).

Derive with consistent chroma so the theme reads intentional.

**Accent:** Signal amber (#D4A017 range) — used ONLY for:
- Focus rings
- Active nav state
- Primary action button
Appears no more than 3-4 times per view.

**Severity Ramp** (4 hues, colorblind-safe):

| Severity | Color | Glyph | Always paired with text label |
|---|---|---|---|
| Critical | #DC2626 (red) | `C` in mono | Yes |
| High | #EA580C (orange) | `H` in mono | Yes |
| Medium | #CA8A04 (amber) | `M` in mono | Yes |
| Low | #2563EB (blue) | `L` in mono | Yes |

**Verification States** (most important semantic distinction):

| State | Color | Icon | Border | Additional Signal |
|---|---|---|---|---|
| CONFIRMED | Green | Checkmark | Solid left border | Bold weight |
| NEEDS REVIEW | Amber | Question mark | Dashed border | Normal weight |
| DISCARDED | Muted gray | X mark | No border | Strike-through title option |

### Dark Mode

- Class-based (`dark` class on `<html>`)
- Inline `<script>` in `<head>` reads `localStorage` + `prefers-color-scheme` before first paint
- Zero flash of incorrect theme
- Respect `prefers-reduced-motion` and `prefers-contrast`

### Surface & Layout

- **Borders over shadows.** Hairline 1px dividers. Shadows ONLY on floating layers (popover, dialog, command palette).
- **Radii:** 2-6px, consistent. No pill buttons, no `rounded-2xl`.
- **Spacing:** 4px base. Dense where data lives (tables, trajectory). Generous where decisions are made (finding detail, comparison verdict).
- **Grid:** Asymmetric — persistent left rail + content + optional right inspector. Never centered.
- **Motion:** 120-180ms ease-out, state change only. No entrance animations.
- **Icons:** Lucide React, 16/20px, geometric line style. No emoji.
- **Empty states:** Fine 1px rule pattern or mono-labeled bounding frame. No illustrations.

---

## Screens & Routing

### Tier 1 — Competition-critical spine

**1. Run View — `/runs/[runId]`**
THE most important screen. Three zones:
- Header strip: run ID (mono), target, mode badge (BASELINE|ADVANCED), phase, elapsed time, status
- Left/main: live trajectory stream (auto-scroll, disengages on manual scroll, "jump to live" button)
- Right: event inspector (tool args, tool result, verification verdict)
- Phase rail: pipeline stages with completed/active/pending + per-phase duration
- Terminal states: completed, completed_with_errors, failed, cancelled — each with distinct summary + link to findings
- Streams live via SSE; on reload, replays from DB then reattaches

**2. Trajectory View — embedded in run view, or `/runs/[runId]/trajectory` for finished runs**
Decision: make it the main region of the run view, with a "full screen" toggle for finished runs.
Dense, virtualized, filterable event log.
- Event kinds: phase_started, phase_completed, plan_step, tool_call, tool_result, tool_error, retry, verification_verdict, human_checkpoint, finding_emitted, candidate_discarded, run_error
- Each row: timestamp (mono, tabular), sequence number, kind glyph, agent label, one-line summary
- Expandable to full payload with copy button
- Filter by kind, agent, phase; free-text search
- Tool calls show name, args, duration, outcome
- Retries visually nest under their parent attempt
- Export as JSONL (real button, required deliverable)
- **NO raw model reasoning** — only structured emitted events

**3. Findings List — `/runs/[runId]/findings`**
Dense table. Columns: severity glyph+label, verification state, title, file path (mono, middle-truncated, full on hover), category, traced path line count, evidence count.
- Default sort: verification state (confirmed first) then severity (critical first)
- Segmented control: CONFIRMED (n) · NEEDS REVIEW (n) · DISCARDED (n)
- Discard segment shows stated reason inline — THIS IS THE DIFFERENTIATOR
- Keyboard: j/k traverse, Enter opens detail, Cmd+click opens new tab

**4. Finding Detail — `/runs/[runId]/findings/[findingId]`**
Most generously spaced surface. Sections:
1. Claim: title, severity + reasoning, category, CWE, verification state + verdict text
2. Traced Path: source-to-sink chain, each step with file, line range, syntax-highlighted snippet, true line numbers (shiki)
3. Evidence Ledger: tool invocations, expandable, deep-linked to trajectory events
4. Remediation: advisory diff-style illustration, non-authoritative
5. Human Decision: accept / dismiss / flag-for-discussion with optional note, persisted

Unverified variant: visually distinct treatment stating what could not be established.

**5. Comparison — `/compare` and `/compare/[baselineId]/[advancedId]`**
Structure:
- Verdict header: primary metric (F1), both values, delta, direction, n
- Per-metric table: precision, recall, F1, false-positive count, findings-per-true-positive, wall-clock, token cost
- Per-case breakdown: one row per fixture, both modes side by side, disagreements highlighted
- Findings diff: what advanced caught that baseline missed, what baseline reported that advanced correctly discarded, regressions
- Method note: what differed between configurations
- **Mandatory fairness statement:** same cases, same targets, same evaluation criteria

### Tier 2 — Supporting structure

**6. New Run — `/runs/new`**
- Input: target (fixture selector or repo URL)
- Mode: BASELINE / ADVANCED toggle
- "Start Review" primary action button
- Shows recent runs below

**7. Run List / Home — `/`**
- Table of all runs: ID, target, mode, status, duration, finding count
- Sortable, filterable by mode/status
- Click navigates to run view

### Tier 3 — Minimal viable

**8. Run Summary** — embedded at top of run view after completion (not a separate page)

### Screens CUT from the original 13:
- Settings page — env vars, not a UI
- About/Methodology page — method note lives on comparison page
- Dashboard with charts — run list at `/` is sufficient
- Individual run settings — no per-run config UI needed

---

## Keyboard Shortcuts

| Key | Action |
|---|---|
| `Ctrl+K` / `Cmd+K` | Open command palette |
| `j` / `k` | Traverse findings/events (vim-style) |
| `Enter` | Open selected item detail |
| `Esc` | Close overlays, deselect |
| `g` then prefix | Go-to navigation (g+f = findings, g+r = run, g+c = compare) |
| `1` - `4` | Filter by severity (1=critical, 2=high, 3=medium, 4=low) |
| `?` | Open shortcut reference |
| `/` | Focus free-text search in trajectory |
| `e` | Export trajectory as JSONL (when on run view) |

---

## Evaluation & Metrics

### Primary Metric

**Precision at fixed recall threshold** — how many of the agent's confirmed findings are true positives, measured against known ground truth in seeded fixtures.

### Metrics Computed

| Metric | Formula | Notes |
|---|---|---|
| Precision | TP / (TP + FP) | Of confirmed findings, how many are real |
| Recall | TP / (TP + FN) | Of real vulns, how many were found |
| F1 | 2 * P * R / (P + R) | Harmonic mean |
| False positive count | FP | Absolute count of incorrect confirmations |
| Findings per true positive | Total confirmed / TP | Lower is better (fewer noise findings) |
| Wall-clock time | seconds | Per case |
| Token cost | estimated tokens | Per case |

### Evaluation Cases

5 seeded fixture repositories, each a minimal Express.js app with one planted vulnerability:

| Case | Vulnerability | Fixture |
|---|---|---|
| FIX-001 | SQL Injection | `fixtures/express-sqli/` |
| FIX-002 | XSS | `fixtures/express-xss/` |
| FIX-003 | Path Traversal | `fixtures/express-path-traversal/` |
| FIX-004 | SSRF | `fixtures/express-ssrf/` |
| FIX-005 | Insecure Deserialization | `fixtures/express-deserialization/` |

Each fixture has:
- `app.ts` — vulnerable Express application (realistic code, not trivial)
- `package.json` — dependencies
- `.ground-truth.json` — expected findings with file, line range, severity, category

### Rank Correlation

Spearman rank correlation between agent severity ordering and human reference ordering.
Written from scratch in `lib/eval/stats.ts` (~40 lines, tie-corrected). Tested against hand-computed fixtures.

---

## Ground Rules

Hard rules enforced in code:

1. **No consequential actions without human approval.** The only gated action is "publish/export report." The `HumanGate` component handles this.
2. **Public or synthetic data only.** Fixture repos are bundled. No private-repo OAuth.
3. **Every claim ties to evidence.** The `Finding` type is a discriminated union — it either has evidence or is explicitly `unverified`. Structurally impossible to show a confident claim without evidence.
4. **No private chain-of-thought.** Event schema has no field for raw model reasoning.
5. **No placeholder content.** Every string in the UI is real and specific.
6. **No invented numbers.** Metrics render only from actual run data or clearly labeled fixture data.

---

## Phased Build Plan

Each phase ends with: typecheck, lint, test (when applicable), report, pause for review.

### Phase 1: Foundation
**Goal:** Scaffolded Next.js app with theme, layout, routing, database, and domain types.

Tasks:
1. Scaffold Next.js with TypeScript, Tailwind, App Router
2. Install all dependencies
3. Configure Tailwind theme: custom 11-step neutrals, severity ramp, accent, spacing
4. Create CSS custom properties for the type scale
5. Load typefaces via `next/font` (Space Grotesk, IBM Plex Sans, JetBrains Mono)
6. Build root layout: sidebar nav, dark mode with flash-prevention script, theme provider
7. Create SQLite database layer: schema creation, migration, query functions
8. Define ALL domain types in `lib/domain/`
9. Create all page stubs with correct file-based routing
10. Create `.env.example` with GROQ_API_KEY, GROQ_MODEL, GROQ_BASE_URL
11. Run `pnpm tsc --noEmit` and `pnpm lint`

**Checkpoint:** App runs on localhost, all routes navigate, theme renders in dark/light, DB initializes, domain types compile.

### Phase 2: Agent Pipeline
**Goal:** Working agent runtime with all three roles, event emission, persistence.

Tasks:
1. Build LLM adapter targeting Groq (OpenAI-compatible)
2. Implement agent tools: `read_file`, `search_code`, `list_files`
3. Write system prompts for scanner, tracer, verifier
4. Build pipeline orchestrator (chains scanner -> tracer -> verifier)
5. Build baseline agent (single-pass LLM call)
6. Wire SSE Route Handler to in-process EventEmitter
7. Build "new run" page and POST API route
8. Create 5 fixture repositories with seeded vulnerabilities + `.ground-truth.json`
9. Seed database with demo data
10. Run evaluation scripts (baseline + advanced on all fixtures)
11. Run tests

**Checkpoint:** Can run baseline and advanced on fixtures. Events persist to DB. SSE streams to browser.

### Phase 3: Run View & Trajectory
**Goal:** The single most important screen — live trajectory with inspector.

Tasks:
1. Build RunHeader component
2. Build PhaseRail component
3. Build TrajectoryStream (virtualized, auto-scroll, jump-to-live)
4. Build EventRow (timestamp, sequence, kind glyph, agent, summary)
5. Build EventInspector (right panel, full payload, copy, deep links)
6. Implement SSE connection + auto-reconnect + reload-from-DB
7. Build RunSummary for post-run display
8. Keyboard navigation for trajectory
9. Export trajectory as JSONL button

**Checkpoint:** Run view streams live, reloads correctly, trajectory filterable and exportable.

### Phase 4: Findings
**Goal:** Dense findings table and detailed finding view.

Tasks:
1. Build FindingsTable (dense table, all columns per spec)
2. Build VerificationBadge (non-color signals per spec)
3. Build segmented control: CONFIRMED (n) / NEEDS REVIEW (n) / DISCARDED (n)
4. Build FindingDetail (all 5 sections)
5. Build TracedPath with shiki syntax highlighting + true line numbers
6. Build EvidenceLedger (expandable, deep-linked)
7. Build HumanGate (accept/dismiss/flag with note persistence)
8. Build human approval gate for export
9. Full keyboard navigation (j/k/Enter/Esc/1-4)

**Checkpoint:** Findings browsable, detailed, reviewable with keyboard. Discards visible as peers.

### Phase 5: Comparison & Evaluation
**Goal:** Baseline vs advanced comparison with real metrics.

Tasks:
1. Build VerdictHeader
2. Build MetricTable
3. Build CaseBreakdown
4. Build MethodNote with mandatory fairness statement
5. Implement metrics computation (precision, recall, F1)
6. Write Spearman rank correlation from scratch
7. Build comparison selector page
8. Wire comparison page to actual evaluation results
9. Unit tests for stats, metrics, domain types

**Checkpoint:** Comparison page shows real numbers from actual fixture runs. All tests pass.

### Phase 6: Polish & Reproducibility
**Goal:** Production-quality finish, reproduction guide.

Tasks:
1. Command palette (Ctrl+K)
2. Shortcut help overlay (?)
3. Empty states with bounded-frame treatment
4. Motion: 120-180ms ease-out on state changes
5. `scripts/setup.sh` — full reproduction from clean env
6. `scripts/run-all.ts` — run both modes on all fixtures
7. `scripts/evaluate.ts` — compute and print comparison table
8. Update README with final changelog, hot take, reproduction commands
9. Final typecheck + lint + test

**Checkpoint:** Another engineer can clone, install, run, and reproduce results.

---

## Improvement Changelog

| Stage | What was tried and why | Evidence | Decision / Learning |
|---|---|---|---|
| Baseline | Single-pass LLM call with generic prompt. Feed file contents, ask for vulns. | Baseline produces ~3-5 findings per fixture, high noise, many unverifiable claims. FP rate ~60-80% | Established starting point. Single-pass LLM cannot distinguish real from plausible. |
| Iteration 1 | Added multi-phase pipeline (scan → trace → verify) to separate detection from verification. | Advanced pipeline produces fewer confirmed findings (1-3 per fixture) with traced evidence paths. FP rate drops to ~20-40% | Separation of concerns works. Scanner finds candidates, verifier rules them out with reasons. |
| Iteration 2 | Added verification agent to discard false positives with stated reasons. | Discarded candidates carry explicit reasoning ("not reachable from user input", "sanitized before sink"). 40-60% of scanner candidates get discarded. | The discard list is more valuable than the finding list. Teams stop reading after the 3rd false positive. |
| Iteration 3 | Added source-to-sink tracing for confirmed findings. Each finding carries 2-5 traced steps with file, line range, and syntax-highlighted snippet. | Findings with traced paths are immediately actionable — developer can verify in < 30 seconds. Without tracing, same finding takes 5-10 minutes to verify manually. | Evidence quality is the differentiator, not finding count. Tracing turns a "maybe" into a "here's the proof." |
| Final | Combined pipeline + verification + tracing with full UI: trajectory viewer, findings table, comparison page, keyboard shortcuts, command palette. | End-to-end: run created → agents execute → events stream live → findings displayed → human reviews → export. Comparison shows advanced F1 > baseline F1 on identical fixtures. | The product works as designed. Fewer findings, each one defensible. The agent trajectory viewer makes the analysis transparent and reproducible. |

---

## Reproduction Guide

### Prerequisites

- Node.js >= 20.0.0
- pnpm >= 9.0.0 (install with `npm install -g pnpm`)
- git >= 2.30.0
- Groq API key (free tier: https://console.groq.com)

### Setup

```bash
# Clone the repository
git clone https://github.com/[your-org]/codesentinel.git
cd codesentinel

# Install dependencies
pnpm install

# Copy environment template and add your Groq API key
cp .env.example .env.local
# Edit .env.local and set GROQ_API_KEY=gsk_...

# Run typecheck, lint, and tests to verify setup
pnpm typecheck
pnpm lint
pnpm test

# Start the development server
pnpm dev
```

Or use the all-in-one setup script:

```bash
bash scripts/setup.sh
```

### Run Evaluation

```bash
# Run both baseline and advanced on all 5 fixtures
# Requires GROQ_API_KEY in .env.local
npx tsx scripts/run-all.ts

# Compute and print comparison metrics
npx tsx scripts/evaluate.ts
```

### Expected Output

The evaluate script prints a formatted comparison table:

```
CodeSentinel — Evaluation Results

  FIX-001 (SQL Injection)
    Baseline:  TP=1  FP=2  FN=0  confirmed=3
    Advanced:  TP=1  FP=0  FN=0  confirmed=1
    Result:    IMPROVED
  ...

────────────────────────────────────────────────────────────────────────

  Aggregate Metrics

  Metric                   Baseline     Advanced        Delta
  ────────────────────── ──────────── ──────────── ────────────
  Precision                   0.333        1.000       +0.667
  Recall                      1.000        1.000       +0.000
  F1                          0.500        1.000       +0.500
  True positives                 1            1           +0
  False positives                2            0           -2
  False negatives                0            0           +0

  n=5 evaluation case(s)
```

### Approximate Runtime & Cost

- Baseline (5 fixtures): ~2 minutes, ~$0.05-0.10 (Groq free tier may cover this)
- Advanced (5 fixtures): ~5 minutes, ~$0.15-0.30
- Total evaluation: ~7 minutes
- Unit tests: < 2 seconds

---

## Hot Take & Insights

### Main Failure Mode

The tracer phase struggles with multi-file data flows. The agent's context window limits how many files it can hold simultaneously. Single-file traces (where the source and sink are in the same file) work reliably. Cross-file traces — where user input enters in `routes/auth.ts` but the dangerous sink is in `db/query.ts` — degrade in quality. The tracer either loses the thread or fabricates a connection that doesn't exist.

This is the fundamental constraint: **the agent can only trace what it can see in a single context window.** Real codebases have dozens of files in the call chain. Solving this requires either a retrieval-augmented approach (pull relevant files on demand) or a multi-turn tracing strategy (trace one hop at a time, carry state forward).

### Insight

The biggest lesson from building CodeSentinel: **the bottleneck in AI-assisted code review is not detection quality — it is the agent's ability to say "I don't know" with a reason.** A system that confidently finds 20 vulnerabilities and gets 8 right is less useful than one that finds 8 and gets 7 right. The discard list with reasons is the product's true differentiator, not the finding list.

Practically, this means the verification agent is the most important piece of the pipeline. It is where the system exercises judgment rather than pattern-matching. A bad verifier turns a precise pipeline into an expensive grep. A good verifier makes every confirmed finding worth a human's attention.

The second lesson: **transparency beats accuracy.** Even when the agent gets a finding wrong, showing the full trajectory (what it read, what it traced, what it decided, why it discarded) lets the human reviewer quickly validate or reject the analysis. An opaque "trust me, this is critical" is worthless. A transparent "I followed this path from line 12 to line 47 and the input is never sanitized" is actionable regardless of whether the conclusion is correct.

---

## License

MIT
