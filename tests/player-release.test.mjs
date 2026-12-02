import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const script = readFileSync(new URL("../player.js", import.meta.url), "utf8");

function frameSource(game, revisions) {
  const frame = { addEventListener() {} };
  const stage = { dataset: {}, append() {} };
  const nodes = { "[data-stage]": stage, "[data-game-title]": {}, "[data-player-message]": {} };
  runInNewContext(script, {
    games: [{ id: game, title: "Game", orientation: "landscape" }],
    recentGameReleases: revisions,
    location: { search: `?game=${game}` },
    URLSearchParams,
    document: { querySelector: selector => nodes[selector], createElement: () => frame },
  });
  return frame.src;
}

test("the player navigates to a fresh iframe URL when the selected game is released", () => {
  assert.equal(frameSource("wawawa", { wawawa: 100, other: 200 }), "./games/wawawa/index.html?v=100");
  assert.equal(frameSource("wawawa", { wawawa: 101, other: 200 }), "./games/wawawa/index.html?v=101");
  assert.equal(frameSource("wawawa", { wawawa: 101, other: 201 }), "./games/wawawa/index.html?v=101");
  assert.equal(frameSource("new-game", {}), "./games/new-game/index.html");
});
