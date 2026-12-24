import test from 'node:test';
import assert from 'node:assert/strict';
import {setup as createBattle} from '../games/arc-mech-duel/engine.mjs';
// These seeded fixtures depend on the 1.2.6 roster and its random draw order.
const setup=(seed,arena,seals,inventory,reserve,weather,events)=>
  createBattle(seed,arena,seals,inventory,reserve,weather,events,true,false);

function simulate(seed,observe=()=>{},arena='COURTYARD',weather='CLEAR'){
  const battle=setup(seed,arena,0,null,true,weather,false);
  const events=[];
  battle.start(0,0);
  for(let tick=0;tick<2800;tick++){
    battle.step(1/30,(kind,x,y,tx,ty,life,talent,value,side,art,radius,id)=>{
      events.push({tick,kind,talent,value,radius,id,side,art,x,y,tx,ty});
    });
    const state=battle.state();
    observe(state);
    if(state.phase!=='FIGHT') return {state,events};
  }
  assert.fail('battle did not settle');
}

test('three grenade shots then a complete recharge',()=>{
  const ammo=new Set();
  // Seed 61 keeps the grenadier alive through its second reload.
  const {events}=simulate(61,s=>ammo.add(s.units.find(u=>u.identity==='GRENADIER').ammo));
  assert.deepEqual([...ammo].sort(),[0,1,2,3]);
  const grenades=events.filter(e=>e.talent==='GRENADIER');
  const [first,second]=grenades.filter(e=>e.kind==='CAST');
  const shots=grenades.filter(e=>e.kind==='MORTAR_SHELL'&&e.tick<second.tick);
  assert.equal(shots.length,3);
  assert.ok(first.tick<30 && second.tick-shots[2].tick>=137);
});

test('gyro retaliation, dropped nodes, links and capacitor discharge',()=>{
  let nodes=0;
  const {events}=simulate(11,s=>nodes=Math.max(nodes,s.nodes.length));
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
  const archer=simulate(40,s=>{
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
  const mixed=simulate(2570,undefined,'FOG','THUNDERSTORM');
  assert.ok(mixed.events.some(e=>e.kind==='SWING'&&e.side===1&&e.art===31));
  assert.equal(mixed.state.harmlessSlime,true);
});

test('fire and venom produce distinct timed effects',()=>{
  for(const [seed,key] of [[1,'poisoned'],[4,'burning']]){
    let seen=false;
    simulate(seed,s=>{seen ||= s.units.some(u=>u[key])});
    assert.ok(seen,key);
  }
});

test('the two overdrive passives speed up attacks without berserk',()=>{
  for(const [seed,type] of [[4,'ASH_WHEEL'],[8,'SAWBLADE']]){
    let triggered=false;
    const base=setup(seed,'COURTYARD',0,null,true,'CLEAR',false).state().units.find(u=>u.identity===type).attackInterval;
    simulate(seed,s=>{
      for(const u of s.units.filter(u=>u.identity===type && u.hp>0 && u.overdrive)){
        triggered=true;
        assert.equal(u.enraged,false);
        assert.ok(Math.abs(u.attackInterval-base*.64*(u.slowed?1.2:1))<.001);
      }
    });
    assert.ok(triggered,type);
  }
});

test('a fuse blast ignites surviving enemies',()=>{
  let burning=false;
  const {events}=simulate(51,s=>{ burning ||= s.units.some(u=>u.side===1 && u.hp>0 && u.burning); });
  assert.ok(events.some(e=>e.kind==='BLAST' && e.talent==='FUSE'));
  assert.ok(burning);
});

test('swarm relief scales with the opposing bosses and excludes boss mirrors',()=>{
  let relief=false, small=false;
  for(let seed=1;seed<=12;seed++){
    const b=setup(seed);
    for(let i=0;i<10;i++){
      const {teams}=b.state();
      for(const [index,team] of teams.entries()){
        const bosses=teams[1-index].roster.filter(u=>u.tier===2);
        const eligible=bosses.length && !team.roster.some(u=>u.tier===2);
        assert.ok(team.swarmBonus>=0 && team.swarmBonus<=55);
        if(!eligible) assert.equal(team.swarmBonus,0);
        if(team.swarmBonus>0){
          assert.ok(team.roster.filter(u=>!u.tier).reduce((n,u)=>n+u.count,0)>4);
          assert.ok(team.reinforcementCost>0);
          relief=true;
        }else if(eligible) small=true;
      }
      if(relief&&small)return;
      b.start(0,0);
      for(let t=0;t<1800;t++){b.step(1/20,()=>{});if(t%60===0&&b.state().phase!=='FIGHT')break;}
      b.advance();
    }
  }
  assert.fail('expected both sizes of army');
});

test('blade resonance sends a wave beyond the primary target',()=>{
  const {events}=simulate(25);
  const wave=events.find(e=>e.kind==='BLADE_WAVE' && e.talent==='LASER_BLADE' && e.value>0);
  assert.ok(wave);
  assert.ok(Math.abs(Math.hypot(wave.tx-wave.x,wave.ty-wave.y)-48)<.001);
});

test('reinforced and splitting soldiers pay for their extra durability',()=>{
  const [tech,magic]=setup(1).catalog();
  const byName=new Map([...tech,...magic].map(u=>[u.name,u]));
  assert.equal(byName.get('史莱姆').cost,36);
  for(const [name,old] of Object.entries({投弹兵:31,电磁核心:41,电磁陀螺:24,半人马弓箭手:39,牛头人:40,史莱姆:25})){
    assert.ok(byName.get(name).cost>old,name);
  }
  for(const side of [tech,magic]){
    for(const u of side)assert.ok(u.cost>0&&u.maxHp>0&&u.attackInterval>0);
  }
});

test('centaur volley stacks six units of displacement per arrow before moving the victim',()=>{
  for(const [seed,hits] of [[28,1],[812,2],[1730,3]]){
    const {events}=simulate(seed);
    const pushes=events.filter(e=>e.kind==='KNOCKBACK'&&e.talent==='CENTAUR');
    assert.ok(pushes.some(p=>{
      const arrows=events.filter(e=>e.kind==='FAN_ARROW'&&e.value===hits&&e.tick===p.tick&&e.tx===p.x&&e.ty===p.y);
      return arrows.length===hits && Math.abs(Math.hypot(p.tx-p.x,p.ty-p.y)-6*hits)<.01;
    }),String(seed));
  }
});

test('a crowded rabbit pack closes its own files before overlapping the caster',()=>{
  const army=setup(47,'COURTYARD',0,null,true,'CLEAR',false).state().units.filter(u=>u.side===1);
  const rabbits=army.filter(u=>u.identity==='HORN_RABBIT');
  const caster=army.find(u=>u.identity!=='HORN_RABBIT');
  assert.equal(rabbits.length,16);
  const columns=[...new Set(rabbits.map(u=>u.x))].sort((a,b)=>a-b);
  assert.ok(columns.length>1);
  const gap=Math.min(...columns.map(x=>Math.abs(caster.x-x)));
  assert.ok(gap>=24 && columns.slice(1).every((x,i)=>x-columns[i]<gap));
});

test('grenadier repositions between volleys at the reduced speed',()=>{
  const battle=setup(5,'COURTYARD',0,null,true,'CLEAR',false);
  battle.start(0,0);
  let empty;
  for(let tick=0;tick<210;tick++){
    battle.step(1/30,()=>{});
    const unit=battle.state().units.find(u=>u.identity==='GRENADIER');
    if(!unit || unit.hp<=0) break;
    if(unit.ammo>0){empty=null;continue;}
    if(tick<10) continue;
    assert.ok(Math.abs(unit.moveSpeed-28*.82)<.01);
    empty??=unit;
    if(Math.hypot(unit.x-empty.x,unit.y-empty.y)>10) return;
  }
  assert.fail('expected evasive movement while reloading');
});
