# Notes for Claude Code

**If NEXT.md exists, read it first: it is the to-do list to work on next.**

## Never credit Claude
Do not add "Co-Authored-By: Claude", "Generated with Claude Code", or any Claude author identity to commits, pull requests, issues, release notes or docs. Commits use the repo owner's own git identity. (Enforced in .claude/settings.json: "attribution": {"commit": "", "pr": ""}.)

## Minimal wording
Hard rule: no extra language in UI. Labels, verbs, numbers only. Delete helper or explanatory lines, do not shorten them. When a thing needs no change, show "✓ No changes needed", never "Keep".

## Never forget anything (hard rule)
Do every part of every request. Every named source counts ("X, or Y, or Z" means check all of them). Before starting, list each ask; before replying, re-read the messages and tick each item. While the `redesign` branch exists, every change pushed to `main` is also merged into `redesign` and pushed, in the same turn.

## Test end to end before shipping (hard rule)
Before pushing, run the real flow in the browser with the shipped code (e.g. generate the bookmarklet from lib/bookmarklet.ts and run that exact code on a LinkedIn profile, then confirm the profile lands here). Print code built as strings and check escapes and syntax. After pushing, confirm the Vercel deploy and the live site.

## Never touch the user's browser window (hard rule)
Never resize, minimize, maximize or move the window (no resize_window). Test mobile widths in a fixed-width iframe (e.g. 390px) inside your own tab. Work only in your own tab and close it after.
