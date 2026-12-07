# How to work on Atoll Garden

Yaish owns this game and approves all art. Nothing is finished until he says so. Do not publish, deploy or push unless he asks.

## Before you change anything

Work on a new git branch called `pass/<short-name>`. Do not make copy folders like `lacquer-*-proof`; use git branches (or a git worktree, when a brief says so). Commit when you start and when you stop.

`main` holds the last approved state and is tagged. Never commit to `main` or move a tag. Yaish merges.

Read the brief you were given (usually a file in `briefs/`). Change only what it names. If you think something else needs fixing, write it in your report instead of doing it.

## Art rules

- Plants follow `STYLE.md` (approved Dec 7, 2026): flat cartoon shapes with an ink outline, part-based motion, and a shape that shows the plant's job. `src/rigs/ruh.js` is the reference.
- If `art/targets/` has an image for the thing you are working on, match that image. Do not match your own idea of the style.
- When asked to adjust art (size, lean, colour, position), edit the existing art. Make new art only when the brief says "new art".
- Judge art on the board in a phone landscape screenshot (844x390), not on a close-up sheet. A beautiful sprite that looks pasted onto the yard has failed.
- The world comes before the characters. Do not make plants more detailed than the yard around them.

## Checks

Run `node opus-test/check.mjs` and `node opus-test/check-roster.mjs`. Both must pass. Passing tests only means the game still works; it does not mean the art is right.

## Report

Give Yaish: one 844x390 screenshot of your result next to the same shot of the current tag on `main` (same planted cells, same background); the list of files you changed; and anything you are unsure about. Do not call it finished.

## Who does what

- Claude (Yaish's chat): orchestrator and art director. Writes the briefs, keeps `STYLE.md`, and checks results against it.
- Gemini in Antigravity: draws plant rigs and builds art passes.
- Codex: builds systems and tests, and reviews work it did not build. It points out problems; it does not fix them in the same pass.
- Image generation: only for quick concept sketches when a brief asks; never as in-game plant art.
