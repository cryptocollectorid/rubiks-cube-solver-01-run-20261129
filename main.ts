// Rubik's Cube solver — make.fun bounty entry rubiks-cube-solver-01-run-20261129.
//
// Strategy: Herbert Kociemba's two-phase algorithm (the kit's baseline engine,
// twophase.mjs, derived from cubejs 1.3.2, MIT — see NOTICE), but instead of
// stopping at the first solution of at most 22 moves like the house baseline
// does, each cube is searched in BOTH directions — the cube itself and its
// inverse — with a fixed node budget per direction, keeping the shortest
// solution found. The inverse cube's search visits phase-1 sequences in a
// different order, so the two searches find different solutions and the
// shorter of the two wins (on the practice set the inverse direction alone
// shortens 3 of 10 cubes). A solution of the inverse cube is inverted back
// move by move, which solves the original cube. When the forward search
// already finds a solution of 14 moves or fewer it earns the full 1,000
// points (par is never below 14), so the inverse search is skipped.
//
// Determinism: every budget is counted in search nodes, never wall-clock
// time; iteration orders are fixed and no clock, environment or randomness
// is read, so two runs on one set write byte-identical outputs.
//
// Local run on the practice set:
//   MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

// Search nodes spent per cube per direction. 7.5M nodes is about 1.0-2.2 s
// per direction on one CPU; 10 cubes x 2 directions fits in ~17 s locally
// against the 60 s wall for the whole set.
const NODES_PER_DIRECTION = 7500000;
const MAX_LENGTH = 22;

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The cube inverse to `cube`: inverting every cubie's permutation and orientation. */
function invertCube(cube) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    inv.cp[cube.cp[i]] = i;
    inv.co[cube.cp[i]] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inv.ep[cube.ep[i]] = i;
    inv.eo[cube.ep[i]] = cube.eo[i];
  }
  return inv;
}

/** The inverse of a move sequence, as move numbers: reverse order, each move inverted. */
function invertMoves(moves) {
  const out = new Array(moves.length);
  for (let i = 0; i < moves.length; i++) {
    const m = moves[moves.length - 1 - i];
    const face = (m / 3) | 0;
    const power = m % 3;
    out[i] = face * 3 + (power === 0 ? 2 : power === 1 ? 1 : 0);
  }
  return out;
}

/** Shortest solution found for `cube` within the node budgets, or null. */
function solveCube(cube) {
  const fwd = solve(cube, { maxLength: MAX_LENGTH, nodes: NODES_PER_DIRECTION });
  let best = fwd.moves;
  // A solution of 14 moves or fewer already earns the full 1,000 points
  // (par is never below 14: the scramble is 16-18 moves, par is its length
  // less two), so the inverse search cannot improve it — skip it and save
  // the wall budget for the harder cubes.
  if (best !== null && best.length <= 14) return best;
  const inv = solve(invertCube(cube), { maxLength: MAX_LENGTH, nodes: NODES_PER_DIRECTION });
  if (inv.moves !== null) {
    const back = invertMoves(inv.moves);
    if (best === null || back.length < best.length) best = back;
  }
  if (best === null) {
    // Safety net: an unbounded first-solution search always finds one
    // (God's number is 20 in the half-turn metric, below MAX_LENGTH).
    // Only reachable if both budgeted searches somehow found nothing.
    const first = solve(cube, { maxLength: MAX_LENGTH, first: true });
    best = first.moves;
  }
  return best ?? [];
}

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const moves = solveCube(cube);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
