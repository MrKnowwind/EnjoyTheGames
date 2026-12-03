import assert from "node:assert/strict";
import test from "node:test";
import { setup } from "../games/arc-mech-duel/engine.mjs";

function positions(state) {
  return state.units.map(({ name, side, x, y, facing }) => ({ name, side, x, y, facing }));
}

function settle(duel, observe = () => {}) {
  for (let tick = 0; tick < 750; tick++) duel.step(1 / 30, observe);
  return duel.state();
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

    assert.equal(settle(duel).phase, "SETTLED");
    duel.advance();
  }
  assert.equal(duel.state().phase, "FINAL");
});

test("opening matches vary in troop counts and tiers beyond simply swapping sides", () => {
  const matchups = new Set();
  for (let seed = 1; seed <= 32; seed++) {
    const shapes = setup(seed).state().teams.map(({ roster }) => {
      assert.ok(roster.length <= 3);
      const counts = [0, 0, 0];
      for (const unit of roster) counts[unit.tier] += unit.count;
      assert.ok(counts.reduce((sum, count) => sum + count, 0) <= 15);
      return counts.join(",");
    });
    matchups.add(shapes.sort().join(" / "));
  }
  assert.ok(matchups.size >= 6, `only ${matchups.size} opening matchup patterns`);
});

test("winning doubles the stake, losing forfeits it and a draw returns it", () => {
  const outcomes = new Set();
  for (let seed = 1; seed <= 100 && outcomes.size < 3; seed++) {
    const duel = setup(seed);
    for (let round = 0; round < 5; round++) {
      const before = duel.state().chips;
      const stake = Math.max(1, Math.floor(before / 4));
      const picked = (seed + round) % 2;
      assert.equal(duel.start(picked, 1), true);
      assert.equal(duel.state().chips, before - stake);
      const after = settle(duel);
      const outcome = after.winner === -1 ? "draw" : after.winner === picked ? "win" : "loss";
      outcomes.add(outcome);
      const net = outcome === "draw" ? 0 : outcome === "win" ? stake : -stake;
      assert.equal(after.net, net);
      assert.equal(after.chips, before + net);
      duel.advance();
    }
  }
  assert.deepEqual(outcomes, new Set(["win", "loss", "draw"]));
});

test("all-in locks every chip, returns zero on a loss, and ends just that challenge", () => {
  const duel = setup(1);
  for (let round = 1; round <= 3; round++) {
    assert.equal(duel.start(1, 0), true);
    assert.equal(settle(duel).winner, 1);
    duel.advance();
  }
  const stake = duel.state().chips;
  assert.equal(duel.state().allIn, true);
  assert.equal(duel.start(0, 3), true);
  const locked = duel.state();
  assert.equal(locked.stake, stake);
  assert.equal(locked.stakeAll, true);
  assert.equal(locked.chips, 0);
  const result = settle(duel);
  assert.equal(result.winner, 1);
  assert.equal(result.phase, "FINAL");
  assert.equal(result.busted, true);
  assert.equal(result.chips, 0);
  assert.equal(result.returned, 0);
  assert.equal(result.net, -stake);
  assert.equal(result.results.at(-1)[3], -stake);
  duel.advance();
  assert.equal(duel.state().chips, 0);
  duel.reset();
  assert.equal(duel.state().chips, 500);
});

test("the Flower Cleric can cast a protective ward before allies take damage", () => {
  const duel = setup(4);
  assert.ok(duel.state().teams[1].roster.some(unit => unit.talent === "ROSE_GUARD"));
  assert.equal(duel.start(0, 0), true);
  let ward = false;
  for (let frame = 0; frame < 66; frame++) {
    duel.step(1 / 60, (cue, x, y, targetX, targetY, duration, talent) => {
      if (cue === "SIGNATURE" && talent === "ROSE_GUARD") ward = true;
    });
  }
  assert.ok(ward);
  const magic = duel.state().units.filter(unit => unit.side === 1);
  assert.ok(magic.every(unit => unit.hp === 1));
  assert.ok(magic.some(unit => unit.shield));
});

test("both expanded rosters can be drafted and cast their signature skills", () => {
  const units = [new Set(), new Set()];
  const skills = new Set();
  let swarmMatch = false;
  for (let seed = 1; seed <= 24; seed++) {
    const duel = setup(seed);
    for (let round = 0; round < 10; round++) {
      const sizes = duel.state().teams.map(({ roster }, side) => {
        assert.ok(roster.length <= 3);
        for (const unit of roster) units[side].add(unit.name);
        return roster.reduce((sum, unit) => sum + unit.count, 0);
      });
      assert.ok(sizes.every(size => size <= 15));
      swarmMatch ||= Math.min(...sizes) === 4 && Math.max(...sizes) === 15;
      assert.equal(duel.start(0, 0), true);
      settle(duel, (cue, x, y, targetX, targetY, duration, talent) => {
        if (cue === "SIGNATURE") skills.add(talent);
      });
      duel.advance();
    }
  }
  assert.deepEqual(units.map(side => side.size), [14, 14]);
  assert.equal(new Set([...units[0], ...units[1]]).size, 27);
  assert.ok(swarmMatch);
  assert.equal(skills.size, 16);
});
