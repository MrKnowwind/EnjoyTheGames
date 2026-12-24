import test from 'node:test';
import assert from 'node:assert/strict';
import {setup as createBattle} from '../games/arc-mech-duel/engine.mjs';
// These seeded fixtures depend on the 1.2.6 roster and its random draw order.
const setup=(seed,arena,seals,inventory,reserve,weather,events)=>
  createBattle(seed,arena,seals,inventory,reserve,weather,events,true,false);

test('magnetic pulses refresh without resetting cadence or slowing attack speed',()=>{
  const battle=setup(1187,'COURTYARD');
  battle.start(0,0);
  const victim=()=>battle.state().units.find(u=>u.id===2);
  const pulses=[];
  for(let frame=0;frame<540;frame++){
    const before={...victim()};
    battle.step(1/60,()=>{});
    const u=victim();
    if(u.magPulse>0 && !(before.magPulse>0)){
      assert.ok(Math.abs(u.moveSpeed/before.moveSpeed-.2)<.001);
      assert.equal(u.attackInterval,before.attackInterval);
      assert.equal(u.slowed,false);
      if(!before.shield)assert.equal(Math.round((before.hp-u.hp)*u.maxHp),1);
      pulses.push(frame);
    }
  }
  assert.ok(pulses.length>=3);
  for(let i=1;i<pulses.length;i++)assert.equal(pulses[i]-pulses[i-1],60);
});

test('frost shield applies the same cold as blizzard for 1.2 seconds',()=>{
  const battle=setup(9,'COURTYARD');
  battle.start(0,0);
  for(let frame=0;frame<120;frame++){
    const before=battle.state().units[0];
    battle.step(1/60,()=>{});
    const u=battle.state().units[0];
    if(u.chill>0){
      assert.ok(u.slowed);
      assert.equal(u.cold,u.chill);
      assert.ok(u.cold>1.17&&u.cold<=1.2);
      assert.ok(Math.abs(u.moveSpeed/before.moveSpeed-.65)<.001);
      assert.ok(Math.abs(before.attackInterval/u.attackInterval-.75)<.001);
      return;
    }
  }
  assert.fail('No shield chill');
});

test('Shadow King lunges at contact, including instant Shroud, then releases the pose',async t=>{
  const {batchPose}=await import('../games/arc-mech-duel/visuals.mjs');
  const old=globalThis.document;
  t.after(()=>{if(old===undefined) delete globalThis.document; else globalThis.document=old;});
  globalThis.document={createElement(){
    const layers=[];
    const ctx={drawImage(src){layers.push(src)},fillRect(){},translate(){},clearRect(){}};
    return {layers,getContext:()=>ctx};
  }};
  const pose={ready:{},impact:{}};
  const sample=(state,fx=[])=>batchPose({art:5,side:1,id:7,hp:1,...state},pose,pose.ready,fx,0,false,0,[]);
  const hits=(state,fx)=>sample(state,fx).layers.includes(pose.impact);
  assert.equal(hits({windup:.19}),false);
  assert.equal(hits({recover:.28}),true);
  assert.equal(hits({recover:.39,signature:true}),true);
  const shroud=age=>[{actorId:7,kind:'BOSS_SKILL',talent:'SHROUD',age,duration:.95}];
  assert.equal(hits({recover:.32},shroud(0)),true);
  assert.equal(hits({windup:.16},shroud(.68)),false);
  assert.equal(hits({recover:.28},shroud(.9)),true);
});
