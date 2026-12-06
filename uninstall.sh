#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
python3 -B -X utf8 scripts/patch.py uninstall "$@"
