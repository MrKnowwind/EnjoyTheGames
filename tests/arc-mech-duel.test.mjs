import assert from "node:assert/strict";
import test from "node:test";
import { setup } from "../games/arc-mech-duel/engine.mjs";

function positions(state) {
  return state.units.map(({ name, side, x, y, facing }) => ({ name, side, x, y, facing }));
}

function settle(duel, observe = () => {}) {
  for (let tick = 0; tick < 2800; tick++) {
    if (tick % 30 === 0 && duel.state().phase !== "FIGHT") break;
    duel.step(1 / 30, observe);
  }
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

test("each faction can draft four new specialist designs", () => {
  const drafted = [new Set(), new Set()];
  for (let seed = 1; seed <= 96; seed++) {
    for (const [side, team] of setup(seed).state().teams.entries()) {
      for (const unit of team.roster) drafted[side].add(unit.talent);
    }
  }
  for (const [side,talents] of [[0,["FUSE","SAWBLADE","CLOAK","DRONE"]],[1,["BIND","CHAIN","METEOR","PRAYER"]]]) {
    for (const talent of talents) assert.ok(drafted[side].has(talent),talent);
  }
});

test("the sniper can fire while cloaked, takes splash damage and reveals on its timer", () => {
  let firedWhileHidden = false;
  let hurtWhileHidden = false;
  let revealedOnTimer = false;
  for (let seed = 1; seed <= 96 && !(firedWhileHidden && hurtWhileHidden && revealedOnTimer); seed++) {
    const duel = setup(seed);
    const sniperIds = duel.state().units.filter(unit => unit.talent === "CLOAK").map(unit => unit.id);
    if (!sniperIds.length) continue;
    duel.start(0, 0);
    for (let tick = 0; tick < 153 && duel.state().phase === "FIGHT"; tick++) {
      const before = duel.state();
      duel.step(1/30, (cue, x, y, toX, toY, life, talent, value, side, actor) => {
        if (cue === "ARROW" && side === 0 && actor === 16 && before.time < 4.7) {
          assert.ok(duel.state().units.some(unit => sniperIds.includes(unit.id) && unit.x === x && unit.y === y && unit.hidden));
          firedWhileHidden = true;
        }
        if (cue === "REVEAL" && talent === "CLOAK") {
          assert.ok(Math.abs(duel.state().time - 4.8) <= 1/30);
          revealedOnTimer = true;
        }
      });
      const after = duel.state();
      for (const unit of after.units.filter(unit => sniperIds.includes(unit.id))) {
        if (unit.hidden && unit.hp < before.units.find(old => old.id === unit.id).hp) hurtWhileHidden = true;
      }
    }
  }
  assert.ok(firedWhileHidden && hurtWhileHidden && revealedOnTimer);
});

test("an opening guard shield absorbs damage in points and survives a small hit", () => {
  const duel = setup(3);
  const guards = duel.state().units.filter(unit => unit.role === 0);
  assert.ok(guards.length);
  for (const guard of guards) {
    assert.ok(guard.barrier > 0 && guard.barrier < guard.maxHp);
    assert.equal(guard.blockCharges, 0);
  }
  duel.start(0, 0);
  let observed = false;
  for (let tick = 0; tick < 420 && !observed; tick++) {
    const before = duel.state();
    duel.step(1/60, () => {});
    const after = duel.state();
    observed = after.units.some(unit => {
      const previous = before.units.find(old => old.id === unit.id);
      return unit.role === 0 && unit.barrier > 0 && unit.barrier < previous.barrier && unit.hp === previous.hp;
    });
  }
  assert.ok(observed);
});

test("Orbital Command holds position, absorbs individual hits and launches a nine-missile salvo on its own cooldown", () => {
  let blocked = false;
  let volleys = 0;
  let repeats = false;
  for (let seed = 1; seed <= 24 && !(blocked && volleys && repeats); seed++) {
    const duel = setup(seed);
    for (let round = 0; round < 10; round++) {
      duel.start(0, 0);
      const boss = state => state.units.find(unit => unit.side === 0 && unit.talent === "VOLLEY");
      if (!boss(duel.state())) {
        settle(duel);
        duel.advance();
        continue;
      }
      let started = -Infinity;
      let missiles = 0;
      for (let tick = 0; tick < 3160 && duel.state().phase === "FIGHT"; tick++) {
        const before = duel.state();
        const prior = boss(before);
        duel.step(1/40, (cue, x, y, toX, toY, duration, talent, value) => {
          if (talent !== "MISSILE_SALVO") return;
          if (cue === "BOSS_SKILL") {
            const time = duel.state().time;
            assert.ok(time >= 8.5 - 1e-7 && time - started >= 13 - 1e-7);
            repeats ||= Number.isFinite(started);
            assert.equal(boss(duel.state()).blockCharges, 3);
            started = time;
            missiles = 0;
          }
          if (cue === "MISSILE") {
            assert.ok(duel.state().time - started >= 1.23);
            if (++missiles === 9) volleys++;
          }
          if (cue === "BLOCK") {
            const now = boss(duel.state());
            assert.ok(value > 0 && now.blockCharges < prior.blockCharges && now.hp === prior.hp);
            assert.equal(now.barrier, prior.barrier);
            blocked = true;
          }
        });
        const now = boss(duel.state());
        if (prior.salvoing && now.salvoing && now.hp > 0) assert.deepEqual([now.x,now.y],[prior.x,prior.y]);
      }
      duel.advance();
    }
  }
  assert.ok(blocked && volleys && repeats);
});

test("specialists obey countdowns, targeting, summons and channel limits in combat", () => {
  const observed = new Set();
  for (const seed of [1, 2, 6]) {
    const duel = setup(seed);
    for (let round = 1; round <= 10; round++) {
      const opening = duel.state();
      const startingStats = new Map(opening.units.map(unit => [unit.id,unit]));
      for (const sniper of opening.units.filter(unit => unit.talent === "CLOAK")) assert.ok(sniper.hidden);
      assert.ok(opening.units.every(unit => !unit.summoned));
      duel.start(0, 0);
      const fuses = new Map();
      const locked = new Map();
      let lastSummon = -Infinity;
      for (let tick = 0; tick < 3280; tick++) {
        const state = duel.state();
        if (state.phase !== "FIGHT") break;
        for (const unit of state.units) {
          const frozen = unit.rooted || unit.praying;
          const previous = locked.get(unit.id);
          if (previous && frozen && unit.hp > 0) assert.deepEqual([unit.x,unit.y],previous);
          if (frozen && unit.hp > 0) locked.set(unit.id,[unit.x,unit.y]);
          else locked.delete(unit.id);
          if (unit.praying && unit.hp > 0) {
            assert.ok(unit.windup<=0);
            assert.equal(unit.moving,false);
          }
          if (unit.overdrive && unit.hp > 0) {
            assert.ok(unit.attackInterval < startingStats.get(unit.id).attackInterval);
            observed.add("overdrive");
          }
          if (unit.fuse>0 && unit.hp>0) assert.ok(unit.moveSpeed > startingStats.get(unit.id).moveSpeed);
        }
        const drones = state.units.filter(unit => unit.summoned && unit.hp > 0);
        assert.ok(drones.length <= 4);
        if (drones.length) {
          assert.ok(drones.every(unit => unit.name === "巡猎小械" && unit.charge === "NONE" && unit.side === 0));
          assert.ok(state.time-lastSummon < 8.65);
          observed.add("drone");
        }
        duel.step(1/40, (cue,x,y,toX,toY,duration,talent,value,side,actor,radius) => {
          if (cue === "ARM") {
            assert.equal(duration,2.3);
            fuses.set(side,state.time);
            observed.add("fuse");
          }
          if (cue === "BLAST" && fuses.has(side)) {
            assert.ok(state.time-fuses.get(side) >= 2.2 || state.units.filter(unit => unit.talent === "FUSE").length > 1);
            assert.equal(radius,47);
            observed.add("blast");
          }
          if (cue === "SUMMON") lastSummon=state.time;
          if (cue === "ROOT") observed.add("root");
          if (cue === "REVEAL") observed.add("reveal");
          if (cue === "BARRIER" && Math.hypot(toX-x,toY-y)>0.01) {
            assert.ok(Math.hypot(toX-x,toY-y)<58);
            observed.add("ally barrier");
          }
          if (cue === "SIGNATURE" && talent === "CHAIN") {
            assert.ok(value>=0 && value<=2);
            if (value>0) observed.add("magic chain");
          }
          if (cue === "SIGNATURE" && talent === "METEOR") {
            assert.equal(radius,34);
            observed.add("meteor");
          }
        });
      }
      assert.equal(duel.state().phase,"SETTLED");
      duel.advance();
    }
  }
  for (const cue of ["overdrive","drone","fuse","blast","root","reveal","ally barrier","magic chain","meteor"]) {
    assert.ok(observed.has(cue),cue);
  }
});

test("winning doubles the stake, losing forfeits it and a draw returns it", () => {
  const outcomes = new Set();
  for (let seed = 1; seed <= 20 && outcomes.size < 2; seed++) {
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
  assert.ok(outcomes.has("win") && outcomes.has("loss"));
});

test("all-in locks every chip, returns zero on a loss, and ends just that challenge", () => {
  const seed = 1;
  const probe = setup(seed);
  const winners = Array.from({ length: 4 }, () => {
    assert.ok(probe.start(0, 0));
    const { winner } = settle(probe);
    probe.advance();
    return winner;
  });
  const duel = setup(seed);
  for (const winner of winners.slice(0, 3)) {
    assert.ok(winner >= 0);
    assert.equal(duel.start(winner, 0), true);
    assert.equal(settle(duel).winner, winner);
    duel.advance();
  }
  const stake = duel.state().chips;
  assert.equal(duel.state().allIn, true);
  assert.ok(winners[3] >= 0);
  assert.equal(duel.start(1 - winners[3], 3), true);
  const locked = duel.state();
  assert.equal(locked.stake, stake);
  assert.equal(locked.stakeAll, true);
  assert.equal(locked.chips, 0);
  const result = settle(duel);
  assert.equal(result.winner, winners[3]);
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

test("the Flower Cleric charges its ward while waiting for a target", () => {
  const duel = setup(12);
  const initial = duel.state().units.find(unit => unit.talent === "ROSE_GUARD");
  assert.equal(initial.charge, "FLOW");
  assert.equal(duel.start(0, 0), true);
  for (let frame = 0; frame < 30; frame++) duel.step(1 / 60, () => {});
  assert.ok(duel.state().units.find(unit => unit.talent === "ROSE_GUARD").energy > initial.energy);
  let ward = false;
  for (let frame = 0; frame < 300 && !ward; frame++) {
    duel.step(1 / 60, (cue, x, y, targetX, targetY, duration, talent) => {
      ward ||= cue === "SIGNATURE" && talent === "ROSE_GUARD";
    });
  }
  assert.ok(ward);
  const magic = duel.state().units.filter(unit => unit.side === 1);
  assert.ok(magic.some(unit => unit.shield));
});

test("boss cooldown casts wait for their opener and do not spend the small skill's energy", () => {
  const duel = setup(2);
  let verified = false;
  for (let round = 1; round <= 5 && !verified; round++) {
    const { teams } = duel.state();
    duel.start(0, 0);
    if (!teams.some(team => team.roster.some(unit => unit.extra))) {
      settle(duel);
      duel.advance();
      continue;
    }
    for (let tick = 0; tick < 2600 && !verified; tick++) {
      const before = duel.state();
      if (before.phase !== "FIGHT") break;
      let cast;
      duel.step(1 / 30, (cue, x, y, targetX, targetY, duration, talent, value, side, art) => {
        if (cue === "BOSS_SKILL") cast = { talent, side, art };
      });
      if (!cast) continue;
      const match = unit => unit.side === cast.side && unit.art === cast.art;
      const units = before.units.filter(match);
      if (units.length !== 1) continue;
      const [unit] = units;
      const opener = cast.talent===unit.salvo?.talent?unit.salvo.initial:unit.initial;
      assert.ok(cast.talent===unit.extra || cast.talent===unit.salvo?.talent);
      assert.ok(duel.state().time >= opener);
      assert.ok(duel.state().units.find(match).energy >= unit.energy);
      verified = true;
    }
    if (!verified) duel.advance();
  }
  assert.ok(verified);
});

test("both rosters mix active and basic soldiers with distinct combat tempos", () => {
  const regulars = [new Map(), new Map()];
  for (let seed = 1; seed <= 24; seed++) {
    const duel = setup(seed);
    for (let round = 0; round < 10; round++) {
      const basic = [new Set(), new Set()];
      for (const unit of duel.state().units.filter(unit => unit.tier === 0)) {
        regulars[unit.side].set(unit.name, unit);
        assert.ok(unit.moveSpeed > 0 && unit.attackInterval > 0);
        if (unit.charge === "NONE") basic[unit.side].add(unit.art);
      }
      duel.start(0, 0);
      const result = settle(duel, (cue, x, y, toX, toY, duration, talent, amount, side, actor) => {
        if (cue === "WINDUP" || cue === "CAST") assert.ok(!basic[side].has(actor));
      });
      for (const unit of result.units.filter(unit => basic[unit.side].has(unit.art))) {
        assert.equal(unit.energy, 0);
      }
      duel.advance();
    }
  }
  for (const roster of regulars) {
    const units = [...roster.values()];
    const basic = units.filter(unit => unit.charge === "NONE");
    assert.equal(units.length, 8);
    assert.equal(basic.length, 4);
    assert.ok(basic.some(unit => unit.passive) && basic.some(unit => !unit.passive));
    const duelists = units.filter(unit => unit.role === 0 || unit.role === 5);
    const scout = duelists.find(unit => unit.role === 5);
    for (const guard of duelists.filter(unit => unit.role === 0)) {
      assert.ok(scout.moveSpeed > guard.moveSpeed);
      assert.ok(scout.attackInterval < guard.attackInterval);
    }
  }
});

test("both expanded rosters can be drafted and cast their signature skills", () => {
  const units = [new Set(), new Set()];
  const skills = new Set();
  const secondary = new Set();
  const events = new Set();
  let shrinking = false;
  let swarmMatch = false;
  let chainJump = false;
  let bulkheadBlock = false;
  let bulkheadRecipients = false;
  const areaSizes = new Map();
  const healingEffects = new Set();
  let poisonField = false;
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
      let shieldCastTime = -1;
      const alreadyDeployed = new Set();
      const result = settle(duel, (cue, x, y, targetX, targetY, duration, talent, value, side, actor, radius) => {
        if (radius > 0) areaSizes.set(talent, Math.max(areaSizes.get(talent) ?? 0, radius));
        if (cue === "HEAL") {
          assert.ok(value > 0 && side >= 0 && actor >= 0);
          healingEffects.add(talent);
        }
        if (cue === "DEATHRATTLE" && talent === "VENOM") {
          const poison = duel.state().hazards.find(zone => zone.talent === talent && zone.x === x && zone.y === y);
          assert.ok(poison && poison.radius >= 38 && poison.life >= 6);
          assert.equal(radius, poison.radius);
          assert.equal(poison.duration, poison.life);
          poisonField = true;
        }
        if (cue === "SIGNATURE") {
          skills.add(talent);
          if (talent === "RAGE" && value > 0) {
            assert.ok(value <= 3 && Math.hypot(x - targetX, y - targetY) <= 56.001);
            chainJump = true;
          }
        }
        if (cue === "BLOCK" && talent === "BULKHEAD") {
          assert.ok(value > 0 && side === 0);
          bulkheadBlock = true;
        }
        if (cue === "BOSS_SKILL") {
          assert.ok(side >= 0 && actor >= 0);
          secondary.add(talent);
          if (talent === "BULKHEAD") {
            const { time, units } = duel.state();
            if (time !== shieldCastTime) {
              shieldCastTime = time;
              alreadyDeployed.clear();
            }
            const deployed = [];
            units.forEach((unit, index) => {
              if (unit.side !== side || unit.shieldArt !== "BULKHEAD" || unit.shieldDeploy !== 1 || alreadyDeployed.has(index)) return;
              alreadyDeployed.add(index);
              deployed.push(unit);
            });
            assert.ok(deployed.length >= 1 && deployed.length <= 3);
            assert.ok(deployed.every(unit => unit.shield));
            bulkheadRecipients ||= deployed.length > 1;
          }
        }
        events.add(cue);
      });
      assert.equal(result.phase, "SETTLED");
      if (result.ring > 0) {
        assert.ok(result.time >= 45);
        assert.ok(result.attackBoost > 1);
        shrinking = true;
      }
      duel.advance();
    }
  }
  assert.deepEqual(units.map(side => side.size), [18, 18]);
  assert.equal(new Set([...units[0], ...units[1]]).size, 35);
  assert.ok(swarmMatch);
  assert.ok(skills.has("NIGHTFALL"), "Shadow Walk must trigger a hit effect after its dash");
  assert.ok(skills.has("BLOODAXE"), "Blood Charge must trigger a cleave effect after its dash");
  assert.equal(skills.size, 23);
  assert.equal(secondary.size, 9);
  assert.ok(secondary.has("MISSILE_SALVO"));
  assert.ok(chainJump && bulkheadBlock && bulkheadRecipients);
  assert.ok(poisonField);
  for (const talent of ["MENDER", "ROSE_GUARD", "AID", "DAWN", "BLOODAXE"]) assert.ok(healingEffects.has(talent));
  for (const [talent, radius] of [["ANCHOR", 58], ["BLOOD_MOON", 67], ["QUAKE", 54], ["PYRE", 44]]) {
    assert.equal(areaSizes.get(talent), radius);
  }
  assert.ok(shrinking);
  for (const cue of ["SILENCE", "KNOCKBACK", "DEATHRATTLE", "REBIRTH", "RAGE", "FRENZY", "RING"]) {
    assert.ok(events.has(cue), cue);
  }
});
