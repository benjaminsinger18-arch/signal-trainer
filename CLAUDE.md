# Notes for Claude Code

## Never credit Claude
Do not add "Co-Authored-By: Claude", "Generated with Claude Code", or any Claude author identity to commits, pull requests, issues, release notes or docs. Commits use the repo owner's own git identity. (Enforced in .claude/settings.json: "attribution": {"commit": "", "pr": ""}.)

## Minimal wording
Hard rule: no extra language in UI. Labels, verbs, numbers only. Delete helper or explanatory lines, do not shorten them. When a thing needs no change, show "✓ No changes needed", never "Keep".
