import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { loopRegion } from "../games/regis/sound.js";

test("WebKit priming is removed without shortening gapless decodes", () => {
  for (const [name, decoded, seconds, delay] of [
    ["music", 50.04, 50, 0.018],
    ["train", 6.888, 6.82, 0.024],
    ["motor", 4.656, 4.6, 0.024],
    ["deep", 5.808, 5.75, 0.024],
    ["palms", 5.808, 5.75, 0.024],
    ["surf", 7.344, 7.29, 0.024],
    ["fountain", 4.104, 4.05, 0.024],
  ]) {
    assert.deepEqual(loopRegion(name, decoded), [delay, delay + seconds]);
    assert.deepEqual(loopRegion(name, seconds), [0, seconds]);
  }
});

test("resort audio is present and matches the offline manifest", () => {
  const root = new URL("../", import.meta.url);
  const source = readFileSync(new URL("precache.js", root), "utf8");
  const { hashes } = JSON.parse(source.slice(source.indexOf("{"), source.lastIndexOf("}") + 1));
  const folder = "games/regis/audio/";
  const files = readdirSync(new URL(folder, root)).filter(name => name.endsWith(".mp3"));
  for (const cue of ["music", "motor", "train", "oar", "bubble", "slide", "splash"])
    assert.ok(files.includes(cue + ".mp3"), cue);
  for (const file of files) {
    const path = folder + file;
    const bytes = readFileSync(new URL(path, root));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), hashes[path], file);
  }
});
