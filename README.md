# Rubik's Cube Solver — make.fun bounty entry

[![make.fun · rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/cryptocollectorid/rubiks-cube-solver-01-run-20261129/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/cryptocollectorid/rubiks-cube-solver-01-run-20261129/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

Entry for the make.fun bounty **"Build the best Rubik's Cube solver, 29
November 2026"** (pot $175, 50 paid places). One program, `main.ts` (Node 22,
standard library only), answers all 10 instances of a set in a single run of
at most 60 seconds.

## How it works

The search is Herbert Kociemba's two-phase algorithm as the kit's baseline
engine implements it (`twophase.mjs`, derived from cubejs 1.3.2, MIT — see
`NOTICE`), but the house baseline stops at its **first** solution of at most
22 moves, while this solver keeps searching for shorter ones:

1. **Forward search**: solve the cube with a fixed budget of 7,500,000
   search nodes, keeping the shortest solution found (not the first).
2. **Inverse search**: solve the *inverse* cube with the same node budget
   and invert the resulting moves back. The inverse search visits phase-1
   sequences in a different order, so it finds different solutions — on the
   practice set it alone shortens 3 of 10 cubes (i003: 21 → 18, i009:
   22 → 21, i010: 21 → 20, forward vs inverse search).
3. **Best of both** wins. A solution of 14 moves or fewer already earns the
   full 1,000 points (par is never below 14), so when the forward search
   finds one the inverse search is skipped, saving wall budget for harder
   cubes.
4. **Safety net**: if both budgeted searches somehow found nothing, an
   unbounded first-solution search runs (God's number is 20 in the
   half-turn metric, below the 22-move cap), so every instance is always
   answered.

**Determinism**: budgets are counted in search nodes, never wall-clock
time; iteration orders are fixed and no clock, environment or randomness is
read — two runs on the practice set write byte-identical outputs.

## Local results

Scored with the kit's own scorer (`program/scorer/score.ts`) on the kit's
practice set:

| Solver | Score (of 1,000,000) | Solved | Move counts |
| --- | --- | --- | --- |
| This solver | **666,633** | 10/10 | 16, 20, 18, 21, 19, 20, 20, 19, 21, 20 (avg 19.4) |
| House baseline (two-phase 1.0.0) | 564,967 | 10/10 | 21, 22, 22, 22, 22, 22, 22, 22, 22, 22 (avg 21.9) |

Whole-set runtime is ~12 s locally (limit: 60 s). Outputs verified
byte-identical across repeated runs.

## Run it

```sh
MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Reads `/input/<id>/cube.txt` (54-letter facelet string, Kociemba order) for
`i001`–`i010` and writes `/output/<id>/solution.txt` (moves separated by
white space, e.g. `U R2 F'`) for each.
