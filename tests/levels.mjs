import assert from "node:assert/strict";
import { empty, generate, place } from "../games/prism-drop/engine.mjs";
for (let level = 1; level <= 7; level++) {
  for (let i = 0; i < 1000; i++) {
    const { plan, goal } = generate(level, (i % 3) - 1);
    let board = empty(),
      lines = 0;
    for (const p of plan) {
      assert.ok(level >= 3 || p.r === p.start);
      const result = place(p.board || board, p);
      assert.ok(result);
      lines += result.full.length;
      board = result.board;
    }
    assert.equal(lines, goal);
  }
}
console.log("7000 levels solved");
