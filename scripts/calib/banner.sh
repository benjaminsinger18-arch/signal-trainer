#!/bin/bash
# Turn the site's "Calibrating in progress" banner on or off: banner.sh on|off
# Flips public/status.json and pushes main (+ merges into redesign). Vercel deploys in ~1 min.
set -e
state=$1; [ "$state" = on ] && v=true || v=false
cd ~/signal-trainer
cur=$(git rev-parse --abbrev-ref HEAD)
git stash -q --include-untracked -- public/status.json 2>/dev/null || true
git checkout -q main
echo "{\"calibrating\":$v}" > public/status.json
git add public/status.json
git diff --cached --quiet && { git checkout -q "$cur"; echo "banner already $state"; exit 0; }
git commit -qm "Calibration banner $state

Claude-Session: https://claude.ai/code/session_01Vaa1EDqz2WUHYczGRNR3wG"
git push -q origin main
git checkout -q redesign && git merge -q --no-edit main && git push -q origin redesign
git checkout -q "$cur"
echo "banner $state (main $(git rev-parse --short main))"
