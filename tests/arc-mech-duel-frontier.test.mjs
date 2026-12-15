import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from '../games/arc-mech-duel/engine.mjs';

function simulate(seed,observe=()=>{},arena='COURTYARD',weather='CLEAR'){
  const battle=setup(seed,arena,0,null,true,weather,false);
  const events=[];
  battle.start(0,0);
  for(let tick=0;tick<2800;tick++){
    battle.step(1/30,(kind,x,y,tx,ty,life,talent,value,side,art,radius,id)=>{
      events.push({tick,kind,talent,value,radius,id,side,art});
    });
    const state=battle.state();
    observe(state);
    if(state.phase!=='FIGHT') return {state,events};
  }
  assert.fail('battle did not settle');
}

test('three grenade shots then a complete recharge',()=>{
  const ammo=new Set();
  const {events}=simulate(5,s=>ammo.add(s.units.find(u=>u.identity==='GRENADIER').ammo));
  assert.deepEqual([...ammo].sort(),[0,1,2,3]);
  const grenades=events.filter(e=>e.talent==='GRENADIER');
  const [first,second]=grenades.filter(e=>e.kind==='CAST');
  const shots=grenades.filter(e=>e.kind==='MORTAR_SHELL'&&e.tick<second.tick);
  assert.equal(shots.length,3);
  assert.ok(first.tick<30 && second.tick-shots[2].tick>=137);
});

test('gyro retaliation, dropped nodes, links and capacitor discharge',()=>{
  let nodes=0;
  const {events}=simulate(20,s=>nodes=Math.max(nodes,s.nodes.length));
  assert.ok(nodes>0);
  assert.ok(events.some(e=>e.kind==='CURRENT'&&e.radius===22));
  assert.ok(events.some(e=>e.kind==='CURRENT'&&e.talent==='GYRO'&&!e.radius));
  const core=simulate(6).events;
  assert.ok(core.some(e=>e.kind==='CORE_DROP'));
  assert.ok(core.some(e=>e.kind==='CURRENT'&&e.value===1));
  assert.ok(core.some(e=>e.kind==='HEAL'&&e.talent==='CAPACITOR'));
});

test('minotaur launches before the cleave and centaur fires three lanes',()=>{
  let knock=false, sprint=false, lanes=false;
  const bull=simulate(57,s=>{knock ||= s.units.some(u=>u.knockedUp>0)});
  assert.ok(knock && bull.events.some(e=>e.kind==='AXE_FLASH'));
  const archer=simulate(32,s=>{
    sprint ||= s.units.some(u=>u.sprinting);
    const rays=s.warnings.filter(w=>w.talent==='CENTAUR');
    lanes ||= rays.filter(w=>w.actor===rays[0]?.actor).length===3;
  });
  const arrows=archer.events.filter(e=>e.kind==='FAN_ARROW');
  assert.ok(sprint&&lanes&&arrows.length>=3);
  assert.equal(arrows.filter(e=>e.id===arrows[0].id&&e.tick===arrows[0].tick).length,3);
});

test('one harmless slime family qualifies even if another attacks',()=>{
  const families=new Map();
  const split=simulate(15,s=>{
    for(const u of s.units) if(u.identity==='SLIME'&&u.summoned){
      if(!families.has(u.summonerId)) families.set(u.summonerId,new Set());
      families.get(u.summonerId).add(u.id);
    }
  });
  assert.ok(families.size>0);
  for(const children of families.values()) assert.equal(children.size,3);
  assert.equal(split.state.harmlessSlime,false);
  const mixed=simulate(48,undefined,'FOG','THUNDERSTORM');
  assert.ok(mixed.events.some(e=>e.kind==='SWING'&&e.side===1&&e.art===31));
  assert.equal(mixed.state.harmlessSlime,true);
});

test('fire and venom produce distinct timed effects',()=>{
  for(const [seed,key] of [[1,'poisoned'],[29,'burning']]){
    let seen=false;
    simulate(seed,s=>{seen ||= s.units.some(u=>u[key])});
    assert.ok(seen,key);
  }
});
