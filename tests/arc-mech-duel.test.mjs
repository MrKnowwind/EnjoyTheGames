import assert from "node:assert/strict";
import test from "node:test";
import { setup } from "../games/arc-mech-duel/engine.mjs";

function positions(state) {
  return state.units.map(({ name, side, x, y, facing }) => ({ name, side, x, y, facing }));
}

test("the lineup previews the exact fighters and placements that enter combat", () => {
  const duel = setup(42);
  for (let round = 1; round <= 10; round++) {
    const preview = duel.state();
    const headcount = preview.teams.reduce((total, team) =>
      total + team.roster.reduce((count, unit) => count + unit.count, 0), 0);
    assert.equal(preview.phase, "SCOUT");
    assert.equal(preview.units.length, headcount);
    duel.step(1, () => assert.fail("The preview must stay idle"));
    assert.deepEqual(positions(duel.state()), positions(preview));

    assert.equal(duel.start(0, 0), true);
    const opening = duel.state();
    assert.equal(opening.phase, "FIGHT");
    assert.equal(opening.time, 0);
    assert.deepEqual(positions(opening), positions(preview));

    for (let tick = 0; tick < 750; tick++) duel.step(1 / 30, () => {});
    assert.equal(duel.state().phase, "SETTLED");
    duel.advance();
  }
  assert.equal(duel.state().phase, "FINAL");
});

test("the Flower Cleric can cast a protective ward before allies take damage", () => {
  const duel = setup(2);
  assert.ok(duel.state().teams[1].roster.some(unit => unit.talent === "ROSE_GUARD"));
  assert.equal(duel.start(0, 0), true);
  let ward = false;
  for (let frame = 0; frame < 60; frame++) {
    duel.step(1 / 60, (cue, x, y, targetX, targetY, duration, talent) => {
      if (cue === "SIGNATURE" && talent === "ROSE_GUARD") ward = true;
    });
  }
  assert.ok(ward);
  const magic = duel.state().units.filter(unit => unit.side === 1);
  assert.ok(magic.every(unit => unit.hp === 1));
  assert.ok(magic.some(unit => unit.shield));
});
