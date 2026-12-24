import assert from "node:assert/strict";
import { start, play, suggest, place, deal, empty } from "../games/prism-drop/free.mjs";
const initial = start();
assert.equal(play(initial, 0, 0, 4), undefined);
assert.equal(play(initial, 1, 6, 0), undefined);
const first = play(initial, 1, 2, 6);
assert.equal(first.result.removed.length, 8);
assert.equal(first.next.lines, 1);
assert.equal(first.next.board[56], 4);
assert.equal(first.next.rack[1], null);
assert.equal(play(first.next, 1, 3, 1), undefined);
const cross = empty();
for (let i = 0; i < 8; i++) if (i !== 4) cross[i + 32] = cross[4 + i * 8] = 1;
const both = place(cross, { id: 0, color: 2 }, 4, 4);
assert.equal(both.count, 2);
assert.equal(both.removed.length, 15);
assert.deepEqual(both.board, empty());

// Verify the ordered placements used to construct each random hand.
for (let i = 0; i < 1200; i++) {
  const fill = Math.random() * 0.98;
  const board = empty().map(() => (Math.random() < fill ? 1 : 0));
  for (let j = 0; j < 8; j++) board[j * 9] = 0;
  const game = { board, lines: i % 24, dry: i % 7 };
  const rack = deal(game);
  assert.equal(rack.length, 3);
  for (const p of rack) {
    const move = suggest({ ...game, rack: [p] });
    assert.ok(move);
    game.board = move.result.board;
  }
}
console.log("1,200 playable hands, row, crossing, occupancy, edges and slot reuse OK");
