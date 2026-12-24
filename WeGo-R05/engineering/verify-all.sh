#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export WEGO_PYTHON="${WEGO_PYTHON:-$PWD/.venv/bin/python}"
export PROMPTFOO_DISABLE_TELEMETRY=1 OPENSPEC_TELEMETRY=0
(cd ..; node regression.cjs; node booking-regression.cjs)
node_modules/.bin/openspec validate --specs --strict
node verify.mjs
"$WEGO_PYTHON" solver.py
node payment-test.mjs
node carry-test.mjs
node api-test.mjs
node commons-test.mjs
node mcp-test.mjs
TEST_HOME="$(mktemp -d)"
mkdir -p "$TEST_HOME/.promptfoo"
HOME="$TEST_HOME" node_modules/.bin/promptfoo eval -c promptfooconfig.yaml --no-cache
node e2e.mjs
node mcp-loop-test.mjs

node agent-policy-test.mjs
node primary-privacy-test.cjs
node deepseek-adapter-test.mjs
