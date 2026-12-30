import test from 'node:test';
import assert from 'node:assert/strict';
import {setup as liveSetup} from '../games/arc-mech-duel/engine.mjs';

// Preserve the scripted combat fixtures independently of changes to formation sampling.
const setup=(seed,map,seals,items,reserve,weather,events)=>liveSetup(seed,map,seals,items,reserve,weather,events,true,true,false);

test('rolling and walking follow distance, and a stationary ball keeps its last orientation',async()=>{
  const {frameIndex}=await import('../games/arc-mech-duel/six.mjs');
  const ball={identity:'AQUA'},sword={identity:'BAMBOO'};
  const sample=(u,x)=>frameIndex(u,0,true,x);
  assert.equal(sample(ball,17),frameIndex(ball,2,false,17));
  assert.equal(sample(ball,0),sample(ball,19*Math.PI));
  assert.ok(new Set(Array.from({length:60},(_,i)=>sample(ball,i))).size>=32);
  assert.ok(new Set(Array.from({length:22},(_,i)=>sample(sword,i))).size>=18);
  assert.equal(sample(sword,0),sample(sword,22));
});

test('windups, hits, recoveries and reduced motion select stable atlas frames',async()=>{
  const {frameIndex}=await import('../games/arc-mech-duel/six.mjs');
  for(const [identity,mode,combo,timer] of [['YETI','THROW',1,.4],['YETI','FIST',2,.32],['LANCE','LUNGE',0,.17],['BAMBOO','DRAW',1,.14]]){
    const before=frameIndex({identity,mode,timer,combo:0});
    const held=frameIndex({identity,mode,timer:0,combo:0});
    const hit=frameIndex({identity,combo,recover:.4});
    assert.ok(before<held && held+1===hit);
    assert.ok(frameIndex({identity,combo,recover:.1})>hit);
    assert.equal(frameIndex({identity,mode,timer},0,false,0,true),frameIndex({identity,mode,timer},2,false,0,true));
  }
});

test('both armies recruit one new unit per tier without reusing art IDs',()=>{
  setup(1).catalog().forEach((army,side)=>{
    const additions=army.filter(u=>u.art>=32);
    assert.deepEqual(additions.map(u=>u.name),side?['皇家骑士','大雪怪','竹林客']:['水球','焚鹰','毁灭者']);
    assert.deepEqual(additions.map(u=>u.tier),[0,1,2]);
  });
});

function fight(seed){
  const battle=setup(seed,'COURTYARD',0,null,true,'CLEAR',false);
  battle.start(0,0);
  return battle;
}

test('snow and napalm land behind fighters at the simulated radius even after the attacker leaves',async()=>{
  const {effect,handlesCue}=await import('../games/arc-mech-duel/six.mjs');
  assert.equal(handlesCue('GROUND_IMPACT','MATRIX_WAVE'),false);
  for(const [seed,talent,radius] of [[3,'YETI',10],[200,'HAWK',18]]){
    const b=fight(seed);
    let impact;
    for(let i=0;i<400&&!impact;i++)b.step(1/60,(kind,x,y,tx,ty,duration,t,v,s,a,r)=>{
      if(kind==='GROUND_IMPACT'&&t===talent)impact={kind,x,y,talent,duration,radius:r,age:.2,seed:1};
    });
    assert.ok(impact && handlesCue(impact.kind,talent));
    const rings=[];
    const g={save(){},restore(){},beginPath(){},fill(){},stroke(){},ellipse(x,y,r){rings.push([x,y,r])}};
    effect(g,impact,true,[],true);
    assert.deepEqual(rings[0],[impact.x,impact.y,radius]);
  }
});
test('mounted charge shows a magic lane before moving and removes it on launch',()=>{
  const b=fight(4);
  const rider=()=>b.state().units.find(u=>u.identity==='LANCE');
  const lane=()=>b.state().warnings.find(w=>w.actor===rider().id&&w.talent==='LANCE');
  simulate(b,1);
  const first=lane();
  assert.ok(first&&first.shape==='LINE'&&first.side===1&&first.radius===19);
  assert.ok(first.toX<35&&Math.abs(first.toY-first.y)<.01);
  simulate(b,10);
  assert.ok(lane().progress>first.progress&&rider().x===first.x);
  simulate(b,15);
  assert.ok(rider().x<first.x&&!lane());
});

test('mounted opening crosses the field and hits each victim at most once per rider',()=>{
  const b=fight(4), rider=b.state().units.find(u=>u.identity==='LANCE');
  const hits=[];
  for(let i=0;i<130;i++) b.step(1/60,(kind,x,y,tx,ty,d,t,id,s,a,r,owner)=>{
    if(kind==='TRAMPLE'&&owner===rider.id) hits.push(id);
  });
  assert.ok(b.state().units.find(u=>u.id===rider.id).x<35);
  assert.ok(hits.length && new Set(hits).size===hits.length);
});

test('the short charge follows its locked diagonal warning to the endpoint',()=>{
  const b=fight(89);
  simulate(b,460);
  const lane=b.state().warnings.find(w=>w.talent==='LANCE');
  assert.ok(lane&&lane.side===1&&Math.abs(lane.toY-lane.y)>10);
  assert.ok(Math.abs(Math.hypot(lane.toX-lane.x,lane.toY-lane.y)-135*.47)<.01);
  const rider=()=>b.state().units.find(u=>u.id===lane.actor);
  for(let i=0;i<60&&['BRACE','RUN'].includes(rider().mode);i++)simulate(b,1);
  assert.ok(Math.hypot(rider().x-lane.toX,rider().y-lane.toY)<1);
});

function simulate(b,frames) {
  const events=[];
  for(let i=0;i<frames;i++) b.step(1/60,(kind,x,y,tx,ty,d,t,target,s,a,r,owner)=>{
    if(a>=32)events.push({kind,i,target,owner,x,y,tx,ty,d});
  });
  return kind=>events.filter(e=>e.kind===kind);
}

test('water jets keep their target and close for at least two seconds before retargeting',()=>{
  const jets=simulate(fight(8),500)('JET');
  const change=jets.findIndex(e=>e.target!==jets[0].target);
  assert.ok(change>2);
  assert.ok(jets[change].i-jets[change-1].i>=120);
  for(let i=1;i<change;i++)assert.equal(jets[i].i-jets[i-1].i,12);
});

test('grenadier keeps moving during reload even outside emergency dodge range',()=>{
  const b=fight(34);
  const grenadier=()=>b.state().units.find(u=>u.id===3);
  let start;
  for(let i=0;i<300;i++){
    b.step(1/30,()=>{});
    const u=grenadier();
    assert.equal(u.identity,'GRENADIER');
    if(!u.hp||u.ammo||u.recover>0||u.stunned||u.rooted||u.knockedUp>0){start=null;continue}
    const gap=Math.min(...b.state().units.filter(v=>v.side===1&&v.hp>0).map(v=>Math.hypot(v.x-u.x,v.y-u.y)));
    if(gap<=30){start=null;continue}
    start??={i,u};
    if(i-start.i===30){
      // A strafe may reverse within the sample, so measure travel, not net displacement.
      assert.ok(u.distanceWalked-start.u.distanceWalked>10,'stationary for a second during reload');
      return;
    }
  }
  assert.fail('missing uninterrupted reload');
});

test('the carnivorous plant can strike a low hawk with its vine',()=>{
  const b=fight(66);
  simulate(b,421);
  const hawk=()=>b.state().units.find(u=>u.id===0);
  const before=hawk();
  assert.equal(before.identity,'HAWK');
  let struck=false;
  b.step(1/60,(kind,x,y,tx,ty,d,t,v,s,a,r)=>{
    if(kind==='REINFORCEMENT'&&t==='VINE'&&v===1)
      struck=Math.hypot(hawk().x-tx,hawk().y-ty)<=r;
  });
  assert.ok(struck&&hawk().hp<before.hp);
});

test('both low drones are ground targets and never arm a mine',()=>{
  const seen=new Set();
  for(const [seed,tick,art] of [[60,103,33],[71,241,1]]){
    const b=setup(seed,'MINES',0,null,true,'CLEAR',false);
    b.start(0,0);
    const drones=b.state().units.filter(u=>u.side===0&&[1,33].includes(u.art));
    for(const u of drones){
      seen.add(u.art);
      assert.ok(u.lowHover&&!u.hovering&&!u.airborne);
    }
    for(let i=0;i<=tick;i++)b.step(1/60,(kind,x,y,tx,ty,d,t,v,s,a,r,id)=>{
      if(kind==='MINE_ARM')assert.ok(!drones.some(u=>u.id===id));
    });
    const {units,mines}=b.state();
    assert.ok(units.some(u=>u.lowHover&&u.art===art&&mines.some(m=>
      m.progress<0&&Math.hypot(u.x-m.x,u.y-m.y)<=9)));
  }
  assert.equal(seen.size,2);
});

test('both low drones take damage from a mine triggered by another unit',()=>{
  for(const [seed,id,tick,art] of [[41,1,114,1],[319,0,373,33]]){
    const b=setup(seed,'MINES',0,null,true,'CLEAR',false);
    b.start(0,0);
    simulate(b,tick);
    const drone=()=>b.state().units.find(u=>u.id===id);
    const before=drone();
    assert.ok(before.lowHover&&before.art===art);
    let blast=false;
    b.step(1/60,(kind,x,y,tx,ty,d,t,v,s,a,r)=>{
      if(kind==='MINE_BLAST'&&Math.hypot(before.x-x,before.y-y)<=r)blast=true;
    });
    assert.ok(blast&&drone().hp<before.hp);
  }
});

test('hawk holds its heading and strafes vertically during a flame burst',()=>{
  const b=fight(200), pulses=[];
  for(let i=0;i<180;i++)b.step(1/60,(kind,x,y,tx,ty)=>{
    if(kind==='FLAME')pulses.push({x,y,tx,ty});
  });
  assert.equal(pulses.length,6);
  for(const p of pulses){
    assert.equal(p.ty,p.y);
    assert.ok(p.tx>p.x);
  }
  assert.ok(pulses[0].x-pulses.at(-1).x>10,'back away from the approaching enemy');
  assert.ok(Math.abs(pulses[0].y-pulses.at(-1).y)>5);
});

test('a pressured hawk leaves the wall without rotating its live nozzle',()=>{
  const b=fight(200);
  let corner;
  for(let i=0;i<500;i++){
    b.step(1/60,()=>{});
    const h=b.state().units.find(u=>u.identity==='HAWK');
    if(h.x<39&&h.hp>0)corner??=h;
    if(corner&&h.hp>0&&Math.hypot(h.x-corner.x,h.y-corner.y)>27)return;
  }
  assert.fail('hawk remained pinned');
});

test('hawk extinguishes the nozzle before turning and firing the other way',()=>{
  const b=fight(140);
  let heading,last,turned=false;
  for(let i=0;i<700;i++){
    b.step(1/60,()=>{});
    const u=b.state().units.find(v=>v.id===2);
    assert.equal(u.identity,'HAWK');
    if(u.mode!=='FIRE')continue;
    assert.equal(u.facing,Math.sign(Math.cos(u.angle)));
    if(heading && u.facing!==heading){
      assert.ok(i-last>=10);
      turned=true;
      break;
    }
    heading=u.facing;
    last=i;
  }
  assert.ok(turned);
});

test('one hawk volley lands in three separate burning zones after flight',()=>{
  const b=fight(200),shots=simulate(b,310)('NAPALM');
  assert.equal(shots.length,3);
  assert.equal(new Set(shots.map(e=>e.tx+','+e.ty)).size,3);
  const fields=()=>b.state().hazards.filter(h=>h.talent==='HAWK');
  assert.equal(fields().length,0);
  simulate(b,shots[0].i+40-310);
  assert.equal(fields().length,0);
  simulate(b,2);
  assert.equal(fields().length,3);
  assert.ok(fields().every(h=>h.duration===5));
  assert.ok(b.state().units.some(u=>u.burning));
});

test('yeti advances through the throw and its cooldown before switching to melee',()=>{
  const b=fight(3),yeti=()=>b.state().units.find(u=>u.identity==='YETI');
  let start,release,after,smash=false;
  for(let i=0;i<1500&&b.state().phase==='FIGHT';i++){
    b.step(1/60,kind=>{
      if(kind==='SNOWBALL'&&release==null)release=i;
      if(kind==='SMASH')smash=true;
    });
    const u=yeti();
    if(u.mode==='THROW'&&!start)start=u;
    if(i===release)after=u;
    if(i===release+24)assert.ok(u.distanceWalked>after.distanceWalked+2);
  }
  assert.ok(after.distanceWalked>start.distanceWalked+2);
  assert.ok(smash);
});

test('snowballs precede a four-second blizzard with ten pulses and both slow effects',()=>{
  const b=fight(3),base=b.state().units.find(u=>u.identity==='ENGINEER');
  const log=simulate(b,341);
  assert.ok(log('SNOWBALL')[0].i<log('BLIZZARD')[0].i);
  const frozen=b.state().units.find(u=>u.id===base.id);
  assert.ok(frozen.cold>0);
  assert.equal(frozen.chill,frozen.cold);
  assert.ok(frozen.slowed);
  assert.ok(Math.abs(frozen.moveSpeed/base.moveSpeed-.65)<.001);
  assert.ok(Math.abs(base.attackInterval/frozen.attackInterval-.75)<.001);
  assert.equal(log('BLIZZARD').length+simulate(b,190)('BLIZZARD').length,10);
});

function laterRound(seed,n) {
  const b=fight(seed);
  for(let round=1;round<n;round++){
    for(let i=0;i<75&&b.state().phase==='FIGHT';i++)simulate(b,60);
    assert.equal(b.state().phase,'SETTLED');
    b.advance();
    b.start(0,0);
  }
  return b;
}

test('rime shield cannot stack with or shorten the remaining blizzard cold',()=>{
  const b=laterRound(170,4);
  simulate(b,380);
  const victim=()=>b.state().units.find(u=>u.id===6);
  const before=victim();
  assert.ok(before.cold>1.2);
  let reflected=false;
  b.step(1/60,(kind,x,y)=>{
    if(kind==='FROST'&&Math.hypot(before.x-x,before.y-y)<2)reflected=true;
  });
  assert.ok(reflected);
  const after=victim();
  assert.ok(Math.abs(after.cold-before.cold+1/60)<.001);
  assert.equal(after.attackInterval,before.attackInterval);
  assert.equal(after.moveSpeed,before.moveSpeed);
});

test('a tech fan precedes the first destroyer sweep',()=>{
  const b=laterRound(49,5);
  let warning,hit;
  for(let i=0;i<480&&hit==null;i++){
    b.step(1/60,kind=>{if(kind==='RAY')hit=i});
    const w=b.state().warnings.find(w=>w.talent==='WORM');
    if(w&&!warning)warning={...w,i};
  }
  assert.ok(warning&&warning.side===0&&warning.shape==='FAN'&&warning.halfAngle===.84);
  assert.ok(hit-warning.i>=20);
});

test('eight independent links deploy along the head path and cannot outlive it',()=>{
  const b=laterRound(8,4);
  const links=()=>b.state().units.filter(u=>u.identity==='LINK');
  const head=()=>b.state().units.find(u=>u.identity==='WORM');
  assert.equal(head().tailX,undefined);
  assert.equal(head().x,5);
  assert.equal(links().length,8);
  assert.ok(links().every(u=>u.phaseOut));
  const entry=laterRound(8,4);
  assert.ok(links().every(u=>u.x < -16));
  let last=links()[0].x,partial=false;
  for(let frame=0;frame<90;frame++){
    entry.step(1/60,()=>{});
    const link=entry.state().units.find(u=>u.identity==="LINK"&&u.segment===1);
    assert.ok(Math.abs(link.x-last)<2);
    if(link.phaseOut&&link.x>-10&&link.x<0)partial=true;
    last=link.x;
  }
  assert.ok(partial);
  const deployed=entry.state().units.filter(u=>u.identity==="LINK"&&!u.phaseOut);
  assert.ok(deployed.length>=2);
  assert.ok(Math.abs(Math.hypot(deployed[0].x-deployed[1].x,deployed[0].y-deployed[1].y)-34)<.1);
  const first=simulate(b,480);
  assert.ok(first('LINK_BREAK').length>0);
  assert.ok(new Set(first('PULSE_SHOT').map(e=>e.owner)).size>1);
  assert.ok(first('RAY').length>0);
  assert.equal(first('OVERLOAD_RUN').length,1);
  assert.ok(new Set(links().map(u=>u.x)).size>4);
  assert.ok(new Set(links().map(u=>u.hp)).size>1);
  const end=links().find(u=>u.segment===8);
  const tailDistance=Math.hypot(head().tailX-end.x,head().tailY-end.y);
  assert.ok(tailDistance>0&&tailDistance<=34.01);
  assert.equal(b.state().units.filter(u=>u.parentId===head().id).length,8);
  for(let i=0;i<900&&links().some(u=>u.hp>0);i++)simulate(b,1);
  assert.ok(links().every(u=>u.hp===0));
  assert.ok(head().hp>0 && head().lastSegment==null);
  assert.ok(Math.hypot(head().x-head().tailX,head().y-head().tailY)<=34.01);
  assert.equal(b.state().units.filter(u=>u.parentId===head().id).length,8);
  const fallen=laterRound(20,9);
  simulate(fallen,1100);
  const dead=fallen.state().units.find(u=>u.identity==='WORM');
  assert.equal(dead.hp,0);
  assert.equal(dead.tailX,undefined);
  assert.ok(fallen.state().units.filter(u=>u.parentId===dead.id).every(u=>!u.hp));
});

test('swordsman returns to the echo, cuts six times before sheathing, drinks once',()=>{
  const b=laterRound(4,6), events=simulate(b,1800);
  const [out,back]=events('LEAF_STEP');
  assert.ok(Math.abs(back.i-out.i-150)<=1);
  const start=events('GROVE')[0],finish=events('SHEATHE_END')[0];
  const cuts=events('GROVE_CUT').filter(e=>e.i>start.i&&e.i<finish.i);
  assert.equal(cuts.length,6);
  assert.ok(cuts[0].i-start.i>=42);
  assert.equal(events('DRINK').length,1);
  assert.equal(events('DRINK')[0].d,3);
  assert.ok(b.state().units.find(u=>u.identity==='BAMBOO').drunk);
});

test('sword passes never turn the swordsman into a hidden worm segment',()=>{
  const b=laterRound(4,6);
  let passes=0;
  for(let i=0;i<1800;i++){
    b.step(1/60,kind=>{if(kind==='GROVE_CUT')passes++});
    if(!passes)continue;
    const sword=b.state().units.find(u=>u.identity==='BAMBOO');
    assert.equal(sword.segment,undefined);
    if(passes===6 && !sword.phaseOut)return;
  }
  assert.fail('missing sheathe pose');
});
test('mounted charge launches and brakes independently of stride, grove holds until the first pass',async()=>{
  const {frameIndex}=await import('../games/arc-mech-duel/six.mjs');
  const run={identity:'LANCE',mode:'RUN',timer:.25,x:150,facing:1};
  assert.equal(new Set([frameIndex({...run,launchAge:.04}),frameIndex(run),frameIndex({...run,timer:.05})]).size,3);
  const grove={identity:'BAMBOO',mode:'GROVE'};
  assert.equal(frameIndex({...grove,timer:.41}),frameIndex({...grove,timer:1.55}));
  assert.notEqual(frameIndex({...grove,timer:.41}),frameIndex({...grove,timer:.1}));
});
test('completed snowball throws keep their last aim when the target disappears',()=>{
  for(const [seed,map,start,id] of [[395,'RUINS',256,6],[254,'FOG',510,10]]){
    const b=setup(seed,map,0,null,true,'CLEAR',false);
    b.start(0,0);
    simulate(b,start+1);
    const yeti=()=>b.state().units.find(u=>u.id===id);
    assert.equal(yeti().mode,'THROW');
    const shots=[],landings=[];
    for(let i=0;i<62;i++)b.step(1/60,(kind,x,y,tx,ty,d,t,v,s,a,r,owner)=>{
      if(owner!==id)return;
      if(kind==='SNOWBALL')shots.push({tx,ty,i,d});
      if(kind==='GROUND_IMPACT')landings.push({x,y,i});
    });
    assert.equal(shots.length,1);
    assert.equal(landings.length,1);
    const shot=shots[0],hit=landings[0];
    assert.equal(hit.x,shot.tx);
    assert.equal(hit.y,shot.ty);
    assert.ok(Math.abs(hit.i-shot.i-shot.d*60)<=1.01);
  }
});

test('knockback cancels a snowball without replaying the previous release',()=>{
  const b=fight(1024);
  simulate(b,641);
  const yeti=()=>b.state().units.find(u=>u.id===7);
  assert.equal(yeti().mode,'THROW');
  assert.equal(simulate(b,3)('SNOWBALL').length,0);
  assert.equal(yeti().mode,'');
  assert.equal(yeti().recover,0);
});
test('blood sword challenges only its chosen enemy and stays visible through the retreat and guard',()=>{
  const b=setup(22,'FOG',0,null,true,'CLEAR',false);
  b.start(0,0);
  let frames=0,guard=false,cut=false;
  for(let i=0;i<390;i++){
    b.step(1/60,(kind,x,y,tx,ty,d,t,v,s,a,r,id)=>{if(id===10&&kind==='BLOOD_CUT')cut=true});
    const us=b.state().units,blade=us.find(u=>u.id===10);
    const victims=us.filter(u=>u.tauntedBy===10);
    if(cut){assert.equal(victims.length,0);break}
    if(!victims.length)continue;
    assert.equal(victims.length,1);
    assert.equal(victims[0].focusId,10);
    assert.ok(blade.fogRevealedTo.includes(victims[0].id));
    if(blade.recruitPose==='SHEATHE')guard=true;
    frames++;
  }
  assert.ok(frames>5&&guard&&cut);
});

test('overload connects surviving turrets and omits destroyed segments',async()=>{
  const {spinePath}=await import('../games/arc-mech-duel/six.mjs');
  const b=laterRound(49,5);
  for(let i=0;i<900;i++){
    const frame=b.state().units;
    if(frame.some(u=>u.identity==='WORM'&&u.boost)&&frame.some(u=>u.segment===1&&!u.hp))break;
    simulate(b,1);
  }
  const units=b.state().units;
  const head=units.find(u=>u.identity==='WORM');
  assert.ok(head.boost);
  const path=spinePath(head,units);
  assert.deepEqual(path.map(u=>u.segment),[2,3,4,5,6,7,8]);
  assert.ok(path[0].hp>0);
  assert.ok(path[1].hp>0);
  assert.equal(spinePath(head,units.map(u=>u.segment===2?{...u,hp:0}:u)).length,6);
  assert.ok(path[2].hp>0);
  const broken=units.map(u=>u.segment>=7?{...u,hp:0}:u);
  assert.equal(spinePath(head,broken).at(-1).segment,6);
  assert.equal(spinePath(head,broken.map(u=>({...u,hp:0}))).length,0);
});

test('six recruits use the tuned draft prices and opening stats after faction scaling',()=>{
  const recruits=setup(1).catalog().flat().filter(u=>u.art>=32&&u.art<=34);
  assert.deepEqual(Object.fromEntries(recruits.map(u=>[u.identity,[u.cost,u.maxHp,Number(u.attack.toFixed(3))]])),{
    AQUA:[33,76,9.7],HAWK:[152,201,21.34],WORM:[350,658,24.735],
    LANCE:[43,114,12.36],YETI:[160,375,38.11],BAMBOO:[370,437,21.887],
  });
});

test('a lethal hit creates two vulnerable swordsmen who attack without replacing their owner',()=>{
  const b=laterRound(101,6);
  let triggers=0,injured=false,attacked=false,persisted=false;
  const ids=new Set();
  for(let i=0;i<1700;i++){
    b.step(1/60,(kind,x,y,X,Y,life,t,v,s,a,r,id)=>{
      if(kind==='SUBSTITUTE'&&life>.5)triggers++;
      if(kind==='SWORD_ARC'&&ids.has(id))attacked=true;
    });
    const us=b.state().units;
    for(const u of us.filter(u=>u.shadow)){
      ids.add(u.id);
      const source=us.find(owner=>owner.id===u.summonerId);
      assert.ok(Math.abs(u.maxHp/source.maxHp-.14)<.003);
      if(u.hp>0&&u.hp<1)injured=true;
      if(u.hp)assert.ok(us.some(owner=>owner.id===u.summonerId&&owner.hp&&!owner.shadow));
      if(i>=1400&&u.hp>0)persisted=true;
    }
  }
  assert.equal(triggers,1);
  assert.equal(ids.size,2);
  assert.ok(injured&&attacked&&persisted);
});

test('the destroyer locks after the sweep, then fires and marks for three seconds',()=>{
  const b=laterRound(49,5);
  const head=()=>b.state().units.find(u=>u.identity==='WORM');
  const events=simulate(b,228);
  let prior;
  for(let i=0;i<14;i++){
    b.step(1/60,()=>{});
    const h=head(),theta=h.mode==='RAY'?h.angle+.84*(1-h.timer/.28):h.angle;
    if(prior!=null)assert.ok(Math.abs(Math.atan2(Math.sin(theta-prior),Math.cos(theta-prior)))<.15);
    prior=theta;
  }
  assert.ok(events('RAY').length);
  assert.equal(head().mode,'LOCK');
  const shots=simulate(b,25)('PIERCE');
  assert.equal(shots.length,1);
  assert.ok(head().markedId!=null);
  simulate(b,182);
  assert.equal(head().markedId,undefined);
});

test('a close flame pulse pushes the hawk back without reversing its nozzle',()=>{
  const b=fight(123);
  simulate(b,188);
  const hawk=()=>b.state().units.find(u=>u.id===2);
  const h=hawk();
  assert.equal(h.mode,'FIRE');
  assert.equal(simulate(b,1)('RECOIL').length,1);
  assert.equal(hawk().facing,h.facing);
  assert.ok((hawk().x-h.x)*h.facing<-8);
  assert.ok(simulate(b,235)('RECOIL').every(e=>e.owner!==h.id));
});

test('destroyer carries fractional feedback across small hits on its armor links',()=>{
  const b=laterRound(8,4);
  const loss=u=>Math.round((1-u.hp)*u.maxHp);
  const hp=()=>b.state().units.find(u=>u.identity==='WORM');
  const links=()=>b.state().units.filter(u=>u.identity==='LINK');
  simulate(b,203);
  assert.equal(links()[0].maxHp,168);
  const before=loss(hp());
  assert.equal(links().reduce((n,u)=>n+loss(u),0),4);
  simulate(b,12);
  assert.equal(links().reduce((n,u)=>n+loss(u),0),41);
  assert.equal(loss(hp())-before,Math.floor(41*.24)-Math.floor(4*.24));
});

test('wine heals six times unless an incoming strike triggers an immediate counter',()=>{
  const full=simulate(laterRound(50,8),1150);
  const start=full('DRINK')[0];
  assert.deepEqual(full('HEAL').filter(e=>e.i>start.i).map(e=>e.i-start.i),[30,60,90,120,150,180]);
  const interrupted=simulate(laterRound(4,6),720);
  const drink=interrupted('DRINK')[0],blink=interrupted('LEAF_STEP').find(e=>e.i===drink.i);
  assert.ok(Math.hypot(blink.x-drink.x,blink.y-drink.y)>10);
  assert.equal(interrupted('WINE_COUNTER').length,1);
  const counter=interrupted('WINE_COUNTER')[0];
  assert.ok(Math.hypot(counter.x-counter.tx,counter.y-counter.ty)<=14);
  assert.ok(interrupted('LEAF_STEP').some(e=>e.i===counter.i&&e.tx===counter.x&&e.ty===counter.y));
  assert.ok(Math.abs(counter.d-.35)<.001&&counter.i<drink.i+180);
  assert.equal(interrupted('HEAL').filter(e=>e.i>drink.i).length,2);
});

test('live draft varies deployment, stays within budget and preserves paired packs',()=>{
  const layouts=[new Set(),new Set()];
  for(let seed=1;seed<=80;seed++){
    const {teams,units}=liveSetup(seed).state();
    for(const [side,t] of teams.entries()){
      layouts[side].add(t.formation);
      assert.ok(t.cost<=t.budget && t.budget-t.cost<=24);
      assert.ok(t.roster.length<=3);
      for(const group of t.roster)if(group.identity==='HORN_RABBIT')assert.equal(group.count%2,0);
    }
    for(const u of units.filter(u=>!u.phaseOut))assert.ok(u.y>=20&&u.y<=143);
  }
  for(const set of layouts)assert.deepEqual([...set].sort(),['ECHELON','LINE','SPLIT','WEDGE']);
});

test('ten-round drafts rotate tactics, reinforce against bamboo and allow mixed boss escorts',()=>{
  // Replay winning picks so loss assistance never changes these baseline drafts.
  const picks={13:[1,0,1,1,0,0,1,1,0],36:[1,0,0,0,0,0,0,1,1]};
  for(const seed of [13,36]){
    const b=liveSetup(seed,'COURTYARD',0,null,true,'CLEAR',false);
    let previous;
    for(let round=1;round<=10;round++){
      const teams=b.state().teams;
      for(const [side,team] of teams.entries()){
        if(previous)assert.notEqual(team.formation,previous[side].formation);
        assert.ok(team.roster.length<=3);
        assert.ok(team.cost<=team.budget && team.budget-team.cost<=24);
        for(const group of team.roster)if(group.identity==='HORN_RABBIT')assert.equal(group.count%2,0);
      }
      if(seed===13&&round===6){
        assert.ok(teams[1].roster.some(x=>x.identity==='BAMBOO'));
        assert.ok(teams[0].reinforcementCost>=65);
      }
      if(seed===36&&round===10){
        assert.ok(teams.every(t=>t.roster.some(x=>x.tier===2)));
        const escorts=teams.map(t=>t.roster.filter(x=>x.tier!==2).map(x=>x.name));
        assert.ok(escorts[0].includes('界隙佣兵')&&escorts[0].length===2);
        assert.ok(!escorts[1].includes('界隙佣兵'));
      }
      if(round===10)break;
      previous=teams;
      b.start(picks[seed][round-1],0);
      for(let i=0;i<90&&b.state().phase==='FIGHT';i++)simulate(b,60);
      assert.equal(b.state().phase,'SETTLED');
      assert.equal(b.state().lossStreak,0);
      b.advance();
    }
  }
});

test('only a single victim receives one delayed grove echo after sheathing',async()=>{
  const {handlesCue}=await import('../games/arc-mech-duel/six.mjs');
  assert.ok(handlesCue('GROVE_ECHO','BAMBOO'));
  const events=simulate(laterRound(70,10),1600);
  const ends=events('SHEATHE_END'),echoes=events('GROVE_ECHO');
  assert.equal(ends.length,2);
  assert.equal(echoes.length,1);
  assert.equal(echoes[0].owner,ends[1].owner);
  assert.ok([9,10].includes(echoes[0].i-ends[1].i));
  assert.equal(events('GROVE_CUT').length,12);
});

test('overload uses the charged spine alone, without a generic radial burst',async()=>{
  const {handlesCue,effect}=await import('../games/arc-mech-duel/six.mjs');
  assert.ok(handlesCue('OVERLOAD_RUN','WORM'));
  const ctx={save(){},restore(){}};
  for(const reduced of [false,true])effect(ctx,{kind:'OVERLOAD_RUN',actorId:1,age:.1,duration:.65},false,[{id:1,identity:'WORM',boost:true}],reduced);
});

test('blood axe replaces generic trails while unrelated swings and charge warnings remain',async()=>{
  const {bloodFx}=await import('../games/arc-mech-duel/six.mjs');
  for(const kind of ['SWING','SIGNATURE','DASH','WINDUP','RAGE']){
    assert.ok(bloodFx({}, {kind,talent:'BLOODAXE'},kind!=='DASH',false));
    assert.ok(!bloodFx({}, {kind,talent:'ASH_WHEEL'},true,false));
  }
  assert.ok(!bloodFx({}, {kind:'BOSS_SKILL',talent:'BLOOD_RAM'},true,false));
});

test('priest gait keeps the staff planted on the same column as the hand',async t=>{
  const {spriteMotion}=await import('../games/arc-mech-duel/sprite-motion.mjs');
  const saved=globalThis.document;
  t.after(()=>{if(saved===undefined)delete globalThis.document;else globalThis.document=saved});
  globalThis.document={createElement(){
    const draws=[];
    return {draws,getContext:()=>({drawImage:(...args)=>draws.push(args),clearRect(){}})};
  }};
  const {walk}=spriteMotion({},10);
  assert.equal(walk.length,12);
  for(const {draws} of walk){
    const upper=draws[0],staff=draws.filter(a=>a[1]===57);
    assert.equal(staff[0][6],upper[6]+upper[4]);
    assert.equal(staff.at(-1)[6],77);
    for(const [i,row] of staff.entries()){
      assert.equal(row[6],staff[0][6]+i);
      assert.equal(row[5]-row[1],upper[5]);
    }
  }
});

test('status overlays stop drawing on death, concealment or expiry',async()=>{
  const {battleStatus}=await import('../games/arc-mech-duel/six.mjs');
  const active={identity:'BLOODAXE',enraged:true,burning:true,magTime:1};
  for(const u of [{...active,hp:0},{...active,hp:1,hidden:true},{hp:1,magTime:0}]){
    for(const back of [true,false])battleStatus({},u,30,30,25,2,false,back);
  }
});
