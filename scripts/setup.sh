#!/usr/bin/env bash
# CodeSentinel — Reproduction Script
# Run from a clean clone to install, build, seed, and verify.
#
# Usage: bash scripts/setup.sh

set -euo pipefail

echo ""
echo "CodeSentinel — Setup & Reproduction"
echo "===================================="
echo ""

# 1. Check prerequisites
echo "[1/6] Checking prerequisites..."
if ! command -v node &>/dev/null; then
  echo "  ERROR: node is required. Install Node.js >= 18."
  exit 1
fi
if ! command -v pnpm &>/dev/null; then
  echo "  ERROR: pnpm is required. Install with: npm install -g pnpm"
  exit 1
fi
echo "  node $(node -v), pnpm $(pnpm -v)"

# 2. Install dependencies
echo ""
echo "[2/6] Installing dependencies..."
pnpm install

# 3. Environment
echo ""
echo "[3/6] Setting up environment..."
if [ ! -f .env.local ]; then
  if [ -f .env.example ]; then
    cp .env.example .env.local
    echo "  Copied .env.example to .env.local"
    echo "  IMPORTANT: Set GROQ_API_KEY in .env.local before running pipelines"
  fi
else
  echo "  .env.local already exists"
fi

# 4. Typecheck + lint + test
echo ""
echo "[4/6] Running typecheck, lint, and tests..."
pnpm typecheck
pnpm lint
pnpm test

# 5. Build
echo ""
echo "[5/6] Building..."
pnpm build

# 6. Done
echo ""
echo "[6/6] Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Set GROQ_API_KEY in .env.local"
echo "  2. Start dev server:   pnpm dev"
echo "  3. Run all fixtures:   npx tsx scripts/run-all.ts"
echo "  4. View results:       http://localhost:3000"
echo "  5. Evaluate:           npx tsx scripts/evaluate.ts"
echo ""
