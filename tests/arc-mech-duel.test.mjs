import assert from "node:assert/strict";
import test from "node:test";
import { setup as createBattle } from "../games/arc-mech-duel/engine.mjs";
import { canShowSilhouette, healthSegments, hitTint, layoutMeters, reservePose, strongestLight } from "../games/arc-mech-duel/arena.mjs";
import { makeThreatEffects } from "../games/arc-mech-duel/threat-effects.mjs";
import { makeWardenEffects } from "../games/arc-mech-duel/warden-effects.mjs";
import { impactFlash, impactMaterial, makeCombatEffects } from "../games/arc-mech-duel/combat-effects.mjs";

test("loss assistance respects pack sizes, stays capped and clears on win or reset",()=>{
  const d=createBattle(6,null,2439,[]);
  assert.equal(d.state().lossStreak,0);
  // No extra pack after the first loss. Subsequent drafts can afford one pack each.
  for(const [round,losses] of [1,2,3,4,5,0,1].entries()){
    const teams=d.state().teams;
    const gap=teams[0].budget-teams[1].budget;
    assert.equal(gap,[-23,7,33,62,32,87,29][round]);
    assert.equal(teams[0].cost-teams[1].cost,[-37,11,46,38,21,110,50][round]);
    for(const team of teams){
      assert.ok(team.roster.length<=3);
      assert.equal(team.cost,team.roster.reduce((sum,row)=>sum+row.cost+(row.count-1)*(row.followCost??row.cost),0));
      assert.ok(team.budget>=team.cost && team.budget-team.cost<=24);
    }
    d.start([1,0,1,0,1,1,0][round],0);
    for(let i=0;i<120 && d.state().phase==="FIGHT";i++)
      for(let j=0;j<60;j++)d.step(1/60,()=>{});
    assert.equal(d.state().phase,"SETTLED");
    assert.equal(d.state().lossStreak,losses);
    d.advance();
  }
  d.reset(null);
  assert.equal(d.state().lossStreak,0);
});

test("local lighting uses a single strongest source and falls off outside its radius",()=>{
  const lamp={x:40,y:50,radius:30,power:.5},dim={...lamp,power:.2};
  assert.equal(strongestLight([lamp,dim],40,50).power,.5);
  assert.equal(strongestLight([dim,lamp],55,50).power,.25);
  assert.equal(strongestLight([lamp],71,50),null);
  assert.equal(strongestLight([],40,50),null);
});

test("hit tint fades quickly and respects visibility and reduced motion",()=>{
  const unit={hp:10,hit:.13};
  assert.ok(hitTint(unit)>.3 && hitTint(unit)<.6);
  assert.ok(hitTint({...unit,hit:.08})>0 && hitTint({...unit,hit:.08})<hitTint(unit));
  for(const override of [{hp:0},{phaseOut:true},{hidden:true},{hit:.03},{blocked:true}])
    assert.equal(hitTint({...unit,...override}),0);
  assert.equal(hitTint(unit,true),0);
});

test("armor impacts show a short directional spark facing the attacker",()=>{
  const flashes=[];
  const ctx={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},
    fillRect(x,y,w,h){if(this.fillStyle==="#fffde5")flashes.push([x,y,w,h])}};
  const effects=makeCombatEffects(ctx,{matches:false});
  const hit={kind:"HIT",material:"metal",x:60,y:70,toY:70,seed:42,duration:.24,age:.06};
  effects.drawEffect({...hit,toX:10},false);
  effects.drawEffect({...hit,toX:110},false);
  effects.drawEffect({...hit,toX:110,age:.12},false);
  assert.deepEqual(flashes,[[56,56,2,2],[62,56,2,2]]);
});

test("common targets get distinct impacts without changing their death animations",()=>{
  for(const [identity,side,expected] of [["CLASSIC",1,"rune"],["HORN_RABBIT",1,"rune"],
    ["FIELD_TURRET",0,"metal"],["PHASE_GUARD",0,"metal"],["SLIME",1,"water"],["AQUA",0,"water"]]){
    for(const kind of ["HIT","CRIT"]) assert.equal(impactMaterial(identity,side,kind),expected);
    assert.equal(impactMaterial(identity,side,"FALL"),null);
  }
});

test("impact materials use recipient identity even for environmental hits",()=>{
  for(const [id,side,expected] of [["GOLEM",1,"stone"],["RIME_GUARD",1,"ice"],["STORM",1,"spirit"],
    ["VOID_JELLY",1,"spirit"],["EXOSUIT",0,"metal"],["CLASSIC",1,null],["CLASSIC",0,"metal"],
    ["SLIME",0,null],[null,null,null]])
    assert.equal(impactMaterial(id,side),expected);
});

test("quake highlights the impact point only during the first 140 ms after release",()=>{
  function rings(age,reduced){
    const centers=[];
    const ctx={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},closePath(){},fill(){},
      ellipse(x,y){centers.push([x,y])}};
    makeThreatEffects(ctx,()=>reduced).drawPerformance({kind:"SIGNATURE",talent:"QUAKE",
      age,duration:.8,side:0,seed:7,radius:38,toX:121,toY:98},false);
    return centers;
  }
  assert.deepEqual(rings(.07,false),[[121,98]]);
  assert.deepEqual(rings(.15,false),[]);
  assert.deepEqual(rings(.07,true),[]);
});

test("local hit highlights fade in 40, 90 and 140 ms with no reduced-motion flash",()=>{
  for(const [kind,duration] of [["HIT",.04],["CRIT",.09],["SIGNATURE",.14]]){
    assert.equal(impactFlash(kind,0,false),1);
    assert.equal(impactFlash(kind,duration/2,false),.5);
    assert.equal(impactFlash(kind,duration,false),0);
    assert.equal(impactFlash(kind,0,true),0);
  }
});

import { paintSupportGround, paintSupportSky } from "../games/arc-mech-duel/support-effects.mjs";

test("airstrike warnings retain the damage boundary until impact with reduced motion",()=>{
  const rings=[];
  const ctx={save(){},restore(){},translate(){},scale(){},rotate(){},beginPath(){},moveTo(){},
    lineTo(){},closePath(){},fill(){},stroke(){},ellipse(...args){rings.push(args)}};
  for(const progress of [0,.5,.99]){
    paintSupportGround(ctx,{item:"AIRSTRIKE",bombs:[{x:137,y:100,radius:27,progress}]},true);
    assert.deepEqual(rings[0],[137,111,27,27*.73,0,0,2*Math.PI]);
    rings.length=0;
  }
});

test("airstrike draws two mirrored pairs from the aircraft sprite in each wave",()=>{
  const sprite={}, draws=[];
  let facing;
  const ctx={save(){},restore(){},translate(){},scale(x){facing=x},fillRect(){},
    drawImage(image,x,y,w,h){
      assert.equal(image,sprite);
      assert.deepEqual([x,y,w,h],[-19.5,-10,39,20]);
      draws.push(facing);
    }};
  const effect={item:"AIRSTRIKE",waves:3,waveInterval:2.4};
  for(let wave=0;wave<3;wave++){
    effect.time=wave*effect.waveInterval+1.6;
    paintSupportSky(ctx,effect,true,sprite);
    assert.equal(draws.length,0);
    paintSupportSky(ctx,effect,false,sprite);
    assert.deepEqual(draws.splice(0),[1,-1,1,-1]);
  }
});

function positions(state) {
  return state.units.map(({ name, side, x, y, facing }) => ({ name, side, x, y, facing }));
}

// Keep the original seeded lineups stable for the focused combat regressions.
// Keep seed-based scenarios on their original roster. Frontier units have separate fixtures.
const openBattle=(seed,arena,seals,inventory,reserve,weather,events)=>
  createBattle(seed,arena,seals,inventory,reserve,weather,events,false);
const openFullChallenge = (seed, arena, seals, inventory, includeReserve=true) =>
  openBattle(seed,arena,seals,inventory,includeReserve,"CLEAR",false);
const openChallenge = (seed, arena, seals, inventory) => openFullChallenge(seed, arena, seals, inventory, false);
const setup = seed => openChallenge(seed, "COURTYARD");

test("hit and fall events carry the struck fighter's identity and side",()=>{
  const d=createBattle(8,null,2439,[]);
  d.start(1,0);
  const seen=new Set();
  for(let i=0;i<800&&!seen.has("FALL");i++) d.step(1/60,(kind,x,y,tx,ty,life,talent,value,side,actor,radius,id,identity,targetSide)=>{
    if(!["HIT","CRIT","FALL"].includes(kind)) return;
    const target=d.state().units.find(u=>u.x===x&&u.y===y&&u.side===targetSide&&u.identity===identity);
    assert.ok(target,kind);
    seen.add(kind);
  });
  assert.ok(seen.has("HIT")&&seen.has("FALL"));
});

test("supports overlap and only the used item enters cooldown",()=>{
  const keys=["LIFE_MIST","SPOTLIGHT","AIRSTRIKE","SUPPLY_DROP","PIGGY_BANK"];
  const duel=openFullChallenge(1,"FOG",0,[...keys,...keys]);
  duel.start(0,1);
  for(const key of keys){
    assert.ok(duel.useItem(0));
    assert.equal(duel.useItem(4),false);
    assert.ok(duel.state().cooldowns[key].remaining>0);
  }
  assert.deepEqual(duel.state().items,keys);
  assert.equal(duel.state().supports.length,3);
  for(let i=0;i<125;i++) duel.step(1/30,()=>{});
  assert.ok(duel.useItem(0));
  assert.equal(duel.useItem(0),false);
  assert.equal(duel.state().supports.filter(s=>s.item==="LIFE_MIST").length,2);
  assert.ok(duel.useItem(1));
  assert.equal(duel.state().supports.filter(s=>s.item==="AIRSTRIKE").length,2);
});

test("supply drop and piggy banks use inventory independently of random chest events", () => {
  const duel=openFullChallenge(1,"COURTYARD",10);
  for(const item of ["SUPPLY_DROP","PIGGY_BANK"]) assert.equal(duel.buy(item),true);
  assert.equal(duel.state().seals,0);
  duel.start(0,1);
  assert.ok(duel.useItem(0));
  const crate=duel.state().units.find(u=>u.pickup==="SUPPLY_DROP");
  assert.ok(crate.arrival>0 && crate.hp===1);
  for(let i=0;i<45;i++) duel.step(1/30,()=>{});
  assert.ok(duel.useItem(0));
  const pigs=duel.state().units.filter(u=>u.pickup==="PIGGY_BANK");
  assert.equal(pigs.length,2);
  assert.ok(pigs[0].x<30 && pigs[1].x>290);
  assert.equal(duel.state().treasureEvent,false);
  assert.deepEqual(duel.state().items,[]);
});

test("piggy payouts stop at ten hits per pig and supply crates grant a timed boost without coins",()=>{
  let escaped=false,boosted=false,paid=false;
  for(let seed=1;seed<=12;seed++){
    const duel=openFullChallenge(seed,"COURTYARD",0,["PIGGY_BANK","SUPPLY_DROP"]);
    duel.start(0,1);
    duel.useItem(0);
    const hits=new Map();
    let gold=0;
    for(let tick=0;tick<600 && duel.state().phase==="FIGHT";tick++){
      if(tick===45) assert.ok(duel.useItem(0));
      duel.step(1/30,(cue,x,y,tx,ty,life,talent,value,side,actor,radius,id)=>{
        assert.notEqual(cue,"CHEST_OPEN");
        if(cue!=="PIG_HIT") return;
        hits.set(id,(hits.get(id)??0)+1);
        assert.ok(hits.get(id)<=10);
        assert.equal(value,side===0?11:0);
        gold+=value;
      });
      const state=duel.state();
      if(state.phase==="FIGHT")assert.equal(state.chips,375+gold);
      paid ||= gold>0;
      escaped ||= state.units.some(u=>u.leaving && hits.get(u.id)===10);
      boosted ||= state.units.some(u=>u.supplyBuff>0 && u.side!==2);
    }
  }
  assert.ok(escaped && boosted && paid);
});

test("treasure chests spawn once after ten seconds and only reward the finishing side's backer", () => {
  function watch(seed, side) {
    const duel=openBattle(seed,"COURTYARD",0,null,true,"CLEAR");
    duel.start(side,1);
    const opened=[], reward=112;
    let count=0;
    for (let tick=0;tick<2400;tick++) {
      duel.step(1/30,(cue,x,y,tx,ty,life,talent,value,killer)=>{
        if (cue!=="CHEST_OPEN") return;
        assert.equal(value,killer===side?reward:0);
        opened.push(killer);
        assert.equal(duel.state().chips,375+opened.filter(credit=>credit===side).length*reward);
      });
      const state=duel.state();
      if (!count && state.treasureEvent) {
        assert.ok(state.time>=10 && state.time<10.04);
        const chests=state.units.filter(unit=>unit.treasure);
        count=chests.length;
        assert.ok(count>=3 && count<=5);
        assert.ok(chests.every(unit=>unit.side===2 && unit.hp===1 && unit.maxHp===80));
        assert.equal(state.hp.length,2);
      }
      if (state.phase!=="FIGHT") break;
    }
    const result=duel.state();
    assert.equal(result.phase,"SETTLED");
    assert.equal(result.chips,375+opened.filter(credit=>credit===side).length*reward+
      (result.winner===side?250:result.winner<0?125:0));
    return {count,opened};
  }
  const left=watch(5,0);
  assert.ok(left.opened.includes(0) && left.opened.includes(1));
  assert.deepEqual(watch(5,1),left);
});

test("both factions prefer an in-range chest before shooting enemy units", () => {
  const duel=openBattle(5,"COURTYARD",0,null,true,"CLEAR");
  duel.start(0,1);
  const shots=[0,0];
  for (let tick=0;tick<1800 && duel.state().phase==="FIGHT";tick++) {
    duel.step(1/60,(cue,x,y,tx,ty,life,talent,value,side,actor,radius,id)=>{
      if (!["ARROW","RUNE"].includes(cue) || side<0 || side>1 || id<0) return;
      const state=duel.state();
      if (state.time<10.8) return;
      const unit=state.units.find(unit=>unit.id===id);
      const range=state.teams[side].roster.find(row=>row.art===unit?.art)?.attackReach;
      if (!(range>30)) return;
      const inRange=state.units.filter(target=>target.treasure && target.hp>0 &&
        Math.hypot(target.x-x,target.y-y)<range-4);
      if (!inRange.length) return;
      assert.ok(state.units.some(target=>target.treasure && target.x===tx && target.y===ty));
      shots[side]++;
    });
  }
  assert.ok(shots.every(count=>count>0));
});

test("a challenge keeps its weather across rounds and sandstorms can change wind", () => {
  const drawn=new Set();
  for (let seed=0;seed<24;seed++) drawn.add(openBattle(seed).state().weather);
  assert.deepEqual(drawn,new Set(["CLEAR","THUNDERSTORM","SANDSTORM","ECLIPSE"]));
  const duel=openBattle(3,"COURTYARD",0,null,true,"SANDSTORM",false);
  const winds=new Set();
  for (let round=1;round<=3;round++) {
    const {arena,weather,windAngle}=duel.state();
    assert.equal(arena,"COURTYARD");
    assert.equal(weather,"SANDSTORM");
    winds.add(windAngle);
    duel.start(0,0);
    settle(duel);
    duel.advance();
  }
  assert.ok(winds.size>1);
});

test("thunderstorms warn for one second and triple their strikes from twenty seconds", () => {
  const duel=openBattle(3,"FOG",0,null,true,"THUNDERSTORM",false);
  const waves=new Map();
  const lightSamples=[];
  let damage=0;
  duel.start(0,0);
  for (let tick=0;tick<1270;tick++) {
    let strike=false;
    duel.step(1/60,(cue,x,y,tx,ty,life,talent,value,side)=>{
      if (cue==="WEATHER_THUNDER") {
        strike=true;
        const {weatherBolts,time}=duel.state();
        const bolt=weatherBolts.find(bolt=>bolt.x===x && bolt.y===y);
        assert.ok(bolt?.landed && Math.abs(bolt.age)<.018 && bolt.lightRadius>bolt.radius);
        const second=Math.round(time);
        waves.set(second,(waves.get(second)??0)+1);
      } else if (strike && cue==="HIT" && side===-1) damage++;
    });
    const {time,weatherBolts}=duel.state();
    if ([5.35,5.85,6.35].some(second=>Math.abs(time-second)<.008)) {
      lightSamples.push(weatherBolts.find(bolt=>bolt.landed).lightRadius);
    }
    if ([4,8,12,16,20].some(second=>Math.abs(time-second-.5)<.008)) {
      assert.equal(weatherBolts.filter(bolt=>!bolt.landed).length,time>=20?3:1);
    }
  }
  assert.deepEqual([...waves],[[5,1],[9,1],[13,1],[17,1],[21,3]]);
  assert.ok(damage>0);
  assert.equal(lightSamples.length,3);
  assert.ok(lightSamples[0]>lightSamples[1] && lightSamples[1]>lightSamples[2] && lightSamples[2]>0);
});

test("eclipse boosts attack and movement while sandstorm speed follows the wind", () => {
  const step = weather => {
    const duel=openBattle(3,"COURTYARD",0,null,true,weather,false);
    const before=duel.state();
    duel.start(0,0);
    duel.step(1/60,()=>{});
    return [before,duel.state()];
  };
  const [before,clear]=step("CLEAR");
  const [,eclipse]=step("ECLIPSE");
  const [,sandstorm]=step("SANDSTORM");
  assert.ok(eclipse.attackBoost>clear.attackBoost);
  let downwind=false, upwind=false;
  for (const [index,unit] of before.units.entries()) {
    const dx=clear.units[index].x-unit.x, dy=clear.units[index].y-unit.y;
    const plain=Math.hypot(dx,dy);
    if (plain<.1) continue;
    assert.ok(Math.hypot(eclipse.units[index].x-unit.x,eclipse.units[index].y-unit.y)>plain);
    const direction=dx*Math.cos(sandstorm.windAngle)+dy*Math.sin(sandstorm.windAngle);
    const windy=Math.hypot(sandstorm.units[index].x-unit.x,sandstorm.units[index].y-unit.y);
    if (direction>.1) downwind ||= Math.abs(windy-plain-.35*direction)<.001;
    if (direction<-.1) upwind ||= Math.abs(windy-plain-.35*direction)<.001;
  }
  assert.ok(downwind && upwind);
});

test("an eclipse warden warns before landing and follows its wide sweep with five fireballs", () => {
  const duel=openBattle(28,"COURTYARD",0,null,true,"ECLIPSE",false);
  duel.start(0,0);
  let warnedAt, landedAt, sweep;
  const warnings=new Set(), impacts=new Set();
  for (let tick=0;tick<2400 && duel.state().phase==="FIGHT";tick++) {
    duel.step(1/60,(cue,x,y,tx,ty,life,talent,value,side,actor,radius)=>{
      if (cue==="WARDEN_LAND") {
        assert.equal(landedAt,undefined);
        landedAt=duel.state().time;
        const state=duel.state();
        const unit=state.units.find(unit=>unit.side===2);
        assert.equal(unit.name,"蚀环守卫");
        assert.ok(unit.maxHp>380 && unit.maxHp<450);
        assert.ok(landedAt-warnedAt>=1.97);
        assert.equal(state.teams.length,2);
        assert.equal(state.hp.length,2);
      }
      if (cue==="WARDEN_SWEEP") sweep={radius,angle:value};
      if (cue==="WARDEN_FIRE") {
        assert.ok(sweep && radius===22);
        impacts.add(`${x},${y}`);
      }
    });
    const state=duel.state();
    if (state.wardenArrival) warnedAt??=state.time;
    for (const warning of state.warnings) {
      if (warning.talent==="WARDEN_FIRE") warnings.add(`${warning.toX},${warning.toY}`);
    }
  }
  assert.ok(sweep?.radius>=70 && sweep.angle>=130);
  assert.equal(warnings.size,5);
  assert.deepEqual(impacts,warnings);
  const result=settle(duel);
  assert.equal(result.phase,"SETTLED");
  assert.notEqual(result.winner,2);
});

test("tutorial seals use the live shop balance and survive a new challenge", () => {
  const duel=openChallenge(1,"COURTYARD",2);
  duel.grantSeals(10);
  assert.equal(duel.state().seals,12);
  assert.equal(duel.buy("SPOTLIGHT"),true);
  duel.reset();
  assert.equal(duel.state().seals,7);
  assert.deepEqual(duel.state().items,["SPOTLIGHT"]);
});

test("reserve attacks choose distinct frames for windup, release and follow-through", () => {
  const pose={ready:{},reserveFrames:[{},{},{}]};
  const [ready,release,follow]=pose.reserveFrames;
  assert.equal(reservePose({identity:"MORTAR",recruitPose:"MORTAR"},pose,null,false),ready);
  assert.equal(reservePose({identity:"MORTAR"},pose,{kind:"MORTAR_SHELL",age:.1},false),release);
  assert.equal(reservePose({identity:"MORTAR"},pose,{kind:"MORTAR_SHELL",age:.24},false),follow);
  assert.equal(reservePose({identity:"SHREDDER",recruitPose:"SHREDDER"},pose,{kind:"SHREDDER_VOLLEY",age:.03},false),release);
  assert.equal(reservePose({identity:"GOLEM",recruitPose:"BOULDER"},pose,null,false),ready);
  assert.equal(reservePose({identity:"GOLEM"},pose,{kind:"SWING",age:.1},false),follow);
  assert.deepEqual(["TORNADO","LIGHTNING","WIND"].map(recruitPose=>
    reservePose({identity:"STORM",recruitPose},pose,null,false)),pose.reserveFrames);
  assert.equal(reservePose({identity:"BLOOD_SWORD",recruitPose:"SHEATHE"},pose,null,false),ready);
  assert.equal(reservePose({identity:"BLOOD_SWORD"},pose,{kind:"BLOOD_CUT",age:.04},false),release);
  assert.equal(reservePose({identity:"BLOOD_SWORD"},pose,{kind:"BLOOD_CUT",age:.09},true),release);
  assert.equal(reservePose({identity:"BLOOD_SWORD"},pose,{kind:"SWING",age:.07},false),follow);
  assert.equal(reservePose({identity:"SPIDER",spiderFuse:.17},pose,null,false),follow);
});

function observeReserve(seed, onCue, seconds=22, arena="COURTYARD") {
  const duel=openFullChallenge(seed,arena);
  const lineup=duel.state();
  duel.start(0,0);
  for (let tick=0;tick<seconds*60 && duel.state().phase==="FIGHT";tick++) {
    duel.step(1/60,(cue,x,y,toX,toY,life,talent,value,side,art,radius,id)=>{
      onCue({cue,x,y,toX,toY,life,talent,value,side,art,radius,id,at:tick/60},duel);
    });
  }
  return {lineup,final:duel.state()};
}

test("mechanical spiders arm once and explode after one second beside a golem lineup", () => {
  const armed=new Map();
  let spiderBlasts=0, boulderStuns=0;
  const {lineup}=observeReserve(6,(event,duel)=>{
    if (event.cue==="SPIDER_ARM") {
      assert.equal(armed.has(event.id),false);
      armed.set(event.id,event);
      assert.equal(event.life,1);
    }
    if (event.cue==="SPIDER_BLAST") {
      const arm=armed.get(event.id);
      assert.ok(arm && Math.abs(event.at-arm.at-1)<.04);
      assert.deepEqual([event.x,event.y,event.radius],[arm.x,arm.y,32]);
      spiderBlasts++;
    }
    if (event.cue==="BOULDER_HIT" && duel.state().units.some(unit=>unit.side===0 && unit.stunned)) boulderStuns++;
  });
  assert.ok(lineup.teams[0].roster.some(unit=>unit.talent==="SPIDER" && unit.charge==="NONE"));
  assert.ok(lineup.teams[1].roster.some(unit=>unit.talent==="GOLEM" && unit.charge==="FLOW"));
  assert.ok(spiderBlasts>0 && boulderStuns>0);
});

test("mortar turrets stay fixed and bombard a cluster with five spaced impacts", () => {
  const aim=[], impacts=[];
  const {lineup}=observeReserve(20,(event,duel)=>{
    if (event.cue==="MORTAR_AIM") {
      const enemies=duel.state().units.filter(unit=>unit.side===1 && unit.hp>0 && !unit.airborne && !unit.hidden);
      const nearby=(x,y)=>enemies.filter(unit=>Math.hypot(unit.x-x,unit.y-y)<=event.radius).length;
      assert.ok(nearby(event.toX,event.toY)>=Math.max(...enemies.map(unit=>nearby(unit.x,unit.y))));
      aim.push(event);
    }
    if (event.cue==="MORTAR_BURST") impacts.push(event);
  });
  const mortar=lineup.units.find(unit=>unit.identity==="MORTAR");
  assert.ok(mortar && aim.length>=1 && impacts.length>=5);
  assert.ok(aim.every(event=>event.x===mortar.x && event.y===mortar.y));
  assert.ok(aim.every(event=>event.radius===46) && impacts.every(event=>event.radius===18));
  assert.deepEqual(impacts.slice(0,5).map(event=>event.value),[0,1,2,3,4]);
  for (let i=1;i<5;i++) assert.ok(Math.abs(impacts[i].at-impacts[i-1].at-.48)<.035);
});

test("fog mortars find targets with a small moving reticle even outside their own vision", () => {
  let lock;
  const {lineup}=observeReserve(20,(event,duel)=>{
    if (event.cue!=="MORTAR_AIM" || lock) return;
    const {units,fogSight}=duel.state();
    const mortar=units.find(unit=>unit.id===event.id);
    assert.ok(Math.hypot(mortar.x-event.toX,mortar.y-event.toY)>fogSight);
    assert.ok(Math.hypot(event.x-event.toX,event.y-event.toY)<=15.01);
    assert.ok(Math.hypot(mortar.x-event.x,mortar.y-event.y)>15);
    lock=event;
  },8,"FOG");
  assert.ok(lineup.units.some(unit=>unit.identity==="MORTAR") && lock);
});

test("a fighter follows a distant mortar's last position after its reveal expires", () => {
  const duel=openFullChallenge(158,"FOG");
  const mortarIds=new Set(duel.state().units.filter(unit=>unit.identity==="MORTAR").map(unit=>unit.id));
  let mark, previousRange, pursued=false;
  duel.start(0,0);
  for (let tick=0;tick<600 && !pursued;tick++) {
    duel.step(1/60,(cue,x,y,tx,ty,life,talent,value,side,art,radius,id)=>{
      if (!mark && cue==="FOG_MARK" && mortarIds.has(id) && duel.state().units.some(unit=>unit.id===value && unit.moveSpeed>0)) {
        mark={x,y,id,victim:value,tick};
      }
    });
    if (!mark || tick<mark.tick+101) continue;
    const {units,fogSight}=duel.state();
    const victim=units.find(unit=>unit.id===mark.victim);
    const mortar=units.find(unit=>unit.id===mark.id);
    if (!victim?.hp || !mortar?.hp || mortar.fogRevealedTo.includes(victim.id)) continue;
    const range=Math.hypot(victim.x-mark.x,victim.y-mark.y);
    if (tick===mark.tick+101) previousRange=range;
    if (tick===mark.tick+160) pursued=range>fogSight && previousRange-range>18;
  }
  assert.ok(pursued);
});

test("nano repair links run for seven seconds with no energy recovery until they end", () => {
  const duel=openFullChallenge(20,"COURTYARD");
  const repairer=duel.state().units.find(unit=>unit.talent==="MENDER");
  assert.equal(repairer.skillCost,50);
  let started, ended;
  duel.start(0,0);
  for (let tick=0;tick<780 && ended==null;tick++) {
    duel.step(1/60,()=>{});
    const unit=duel.state().units.find(unit=>unit.id===repairer.id);
    if (unit.nanoLinks?.length) {
      started ??= tick;
      assert.ok(unit.nanoLinks.length<=5 && !unit.nanoLinks.includes(unit.id));
      assert.equal(unit.energy,0);
    } else if (started!=null && unit.hp>0) {
      ended=tick;
      assert.ok(unit.energy>0 && unit.energy<.01);
    }
  }
  assert.equal(ended-started,420);
});

test("nano repair heals several allies and moves some of their damage to the repairer", () => {
  const duel=openFullChallenge(24,"COURTYARD");
  const repairer=duel.state().units.find(unit=>unit.talent==="MENDER");
  const healed=new Set();
  let linked=0, shared=0;
  duel.start(0,0);
  for (let tick=0;tick<600 && duel.state().phase==="FIGHT";tick++) {
    duel.step(1/60,(cue,x,y,tx,ty,life,talent,value,side)=>{
      if (cue!=="HEAL" && cue!=="HIT") return;
      const {units}=duel.state();
      const caster=units.find(unit=>unit.id===repairer.id);
      if (!caster.nanoLinks?.length) return;
      if (cue==="HEAL" && talent==="MENDER" && tx===caster.x && ty===caster.y) {
        healed.add(units.find(unit=>caster.nanoLinks.includes(unit.id) && unit.x===x && unit.y===y)?.id);
      }
      if (cue==="HIT" && side===-1 && x===caster.x && y===caster.y && x===tx && y===ty) shared+=value;
    });
    linked=Math.max(linked,duel.state().units.find(unit=>unit.id===repairer.id).nanoLinks?.length??0);
  }
  assert.equal(linked,5);
  assert.ok(healed.size>=2 && !healed.has(undefined) && shared>0);
});

test("shredders charge for one second, then fire ten directional fans at quarter-second intervals", () => {
  let charged;
  const volleys=[];
  observeReserve(85,(event,duel)=>{
    if (event.talent!=="SHREDDER") return;
    assert.ok(!["SWING","ARROW","RUNE"].includes(event.cue));
    if (event.cue==="CAST" && !charged) charged=event;
    if (event.cue==="SHREDDER_VOLLEY" && charged?.id===event.id && volleys.length<10) {
      const direction=Math.atan2(event.toY-event.y,event.toX-event.x);
      if (event.value%2===1) {
        const enemies=duel.state().units.filter(unit=>unit.side!==event.side && unit.hp>0 && !unit.hidden &&
          !unit.airborne && Math.hypot(unit.x-event.x,unit.y-event.y)<=event.radius);
        if (enemies.length) assert.ok(enemies.some(unit=>
          Math.cos(Math.atan2(unit.y-event.y,unit.x-event.x)-direction)>=Math.cos(.57)-.00001));
      }
      volleys.push(event);
    }
  },14);
  assert.equal(volleys.length,10);
  assert.ok(Math.abs(volleys[0].at-charged.at-1)<.035);
  for (let i=1;i<10;i++) assert.ok(Math.abs(volleys[i].at-volleys[i-1].at-.25)<.035);
  const randomShots=volleys.filter(event=>event.value%2===0);
  assert.equal(new Set(randomShots.map(event=>Math.atan2(event.toY-event.y,event.toX-event.x))).size,5);
});

test("storm elementals use all three spells and blood warriors slide, counter, and gain blood stacks", () => {
  const storm=new Set(), counters=[], slashes=[], steps=[], waits=new Map(), blocks=new Map();
  observeReserve(56,event=>{
    if (event.talent==="STORM") {
      assert.ok(!["SWING","ARROW","RUNE"].includes(event.cue));
      storm.add(event.cue);
    }
  });
  assert.ok(["TORNADO","STORM_BOLT","WIND_FIELD","WIND_PULL"].every(cue=>storm.has(cue)));
  // The taunted target now triggers both guards in seed 93. Seed 128 also exercises timeout.
  const {lineup,final}=observeReserve(128,(event,duel)=>{
    if (event.talent!=="BLOOD_SWORD") return;
    if (event.cue==="CAST") waits.set(event.id,event.at);
    if (event.cue==="BLOCK") {
      const {hp,barrier}=duel.state().units.find(unit=>unit.id===event.id);
      blocks.set(event.id,{hp,barrier});
    }
    if (event.cue==="BLOOD_STEP") {
      const unit=duel.state().units.find(unit=>unit.id===event.id);
      assert.deepEqual([unit.x,unit.y],[event.x,event.y]);
      steps.push(event);
    }
    if (event.cue==="BLOOD_SLASH") slashes.push(event);
    if (event.cue==="BLOOD_CUT") {
      counters.push(event);
      const units=duel.state().units;
      const {hp,barrier,x,y}=units.find(unit=>unit.id===event.id);
      assert.deepEqual([x,y],[event.toX,event.toY]);
      if (event.radius===21) {
        assert.ok(units.some(unit=>unit.side===0 && Math.hypot(unit.x-event.x,unit.y-event.y)<.01));
        assert.deepEqual({hp,barrier},blocks.get(event.id));
      } else assert.ok(Math.abs(event.at-waits.get(event.id)-2)<.036);
    }
  });
  assert.ok(counters.length>0 && steps.length>3);
  for (const [radius,first] of [[21,0],[18,3]]) {
    const counter=counters.find(event=>event.radius===radius);
    assert.ok(counter);
    const wave=slashes.filter(event=>event.id===counter.id && event.at>=counter.at && event.at<counter.at+.36);
    assert.deepEqual(wave.map(event=>event.value),[first,first+1,first+2]);
    assert.ok(wave.every((event,index)=>event.x===counter.x && event.y===counter.y &&
      event.radius===radius && Math.abs(event.at-counter.at-(.05+index*.12))<.036));
  }
  assert.ok(steps.some(event=>Math.hypot(event.toX-event.x,event.toY-event.y)>18));
  assert.ok(steps.every(event=>Math.hypot(event.toX-event.x,event.toY-event.y)<=19.01));
  const warrior=final.units.find(unit=>unit.identity==="BLOOD_SWORD");
  const original=lineup.units.find(unit=>unit.id===warrior.id);
  assert.ok(warrior.bloodStacks>0 && warrior.bloodStacks<=10);
  assert.equal(warrior.maxHp,original.maxHp+Math.round(original.maxHp*warrior.bloodStacks*.01));
});

test("health bars share one width and divide it into proportional sixty-health cells", () => {
  assert.deepEqual(healthSegments(56).map(cell=>cell.maxHp),[56]);
  const cells=healthSegments(90);
  assert.deepEqual(cells.map(cell=>cell.maxHp),[60,30]);
  assert.equal(cells[0].width,2*cells[1].width);
  assert.deepEqual(healthSegments(160).map(cell=>cell.maxHp),[60,60,40]);
  assert.equal(cells[1].x+cells[1].width,healthSegments(56)[0].width);
  const boss=healthSegments(90,true);
  assert.equal(boss[0].width,2*boss[1].width);
  assert.ok(boss[1].x+boss[1].width>cells[1].x+cells[1].width);
});

test("a fog plant scouts forward with a shorter sight circle at its vine tip", () => {
  const duel=openChallenge(5,"FOG");
  const { units, fogSight }=duel.state();
  const plant=units.find(unit=>unit.identity==="DEVOUR");
  assert.ok(plant && units.every(unit=>unit.side===plant.side ||
    Math.hypot(unit.x-plant.x,unit.y-plant.y)>fogSight));
  duel.start(0,0);
  let scouting=false, distantStrike=false;
  for (let tick=0;tick<340 && !distantStrike;tick++) {
    duel.step(1/30,(cue,x,y,tx,ty,life,talent,value,side,art,radius,id)=>{
      if (talent!=="VINE" || id!==plant.id) return;
      if (cue==="WINDUP" && !scouting) {
        assert.ok((plant.x-tx)*(side===1?1:-1)>fogSight);
        const vine=duel.state().units.find(unit=>unit.id===id).vine;
        assert.ok(vine.sight>=vine.radius && vine.sight<fogSight);
        scouting=true;
      }
      if (cue==="REINFORCEMENT") distantStrike ||= Math.hypot(tx-x,ty-y)>fogSight;
    });
  }
  assert.ok(scouting && distantStrike);
});

test("a fog plant can sweep the opposite back line and reach a stationary mortar", () => {
  const duel=openFullChallenge(1703,"FOG");
  const {units}=duel.state();
  const plant=units.find(unit=>unit.identity==="DEVOUR");
  const mortar=units.find(unit=>unit.identity==="MORTAR");
  assert.ok(plant && mortar && Math.hypot(plant.x-mortar.x,plant.y-mortar.y)>200);
  duel.start(0,0);
  let reached=false;
  for (let tick=0;tick<5*60 && !reached;tick++) {
    duel.step(1/60,(cue,x,y,tx,ty,life,talent,value,side,art,radius,id)=>{
      if (cue==="REINFORCEMENT" && talent==="VINE" && id===plant.id) {
        reached ||= Math.hypot(tx-mortar.x,ty-mortar.y)<=radius;
      }
    });
  }
  assert.ok(reached);
});

test("rift mercenaries have faster base stats and no starting shield", () => {
  const seen=new Set();
  for (let seed=1;seed<=12 && seen.size<2;seed++) {
    const duel=setup(seed);
    for (let round=1;round<=8 && seen.size<2;round++) {
      const {units,teams}=duel.state();
      for (const unit of units.filter(unit=>unit.name==="界隙佣兵")) {
        const roster=teams[unit.side].roster.find(card=>card.name===unit.name);
        assert.equal(unit.barrier,0);
        assert.equal(roster.passive,false);
        assert.ok(roster.attackInterval<1.4 && roster.moveSpeed>34 && roster.maxHp>62 && roster.attack>9);
        seen.add(unit.side);
      }
      duel.start(0,0);
      settle(duel);
      duel.advance();
    }
  }
  assert.deepEqual(seen,new Set([0,1]));
});
function goToFog(duel) {
  for (const arena of ["MINES", "RUINS", "FOG"]) duel.reset(arena);
}

function settle(duel, observe = () => {}) {
  for (let tick = 0; tick < 2800; tick++) {
    if (tick % 30 === 0 && duel.state().phase !== "FIGHT") break;
    duel.step(1 / 30, observe);
  }
  return duel.state();
}

function openingAt(seed, round) {
  const duel = setup(seed);
  for (let previous = 1; previous < round; previous++) {
    duel.start(0, 0);
    settle(duel);
    duel.advance();
  }
  return duel;
}

test("the opening battlefield is random, stays between rounds, and changes randomly on restart", () => {
  const maps = new Set(["COURTYARD", "MINES", "RUINS", "FOG"]);
  const openings = new Set();
  const successors = new Map();
  for (let seed = 1; seed <= 64; seed++) {
    const duel = openChallenge(seed);
    const first = duel.state().arena;
    openings.add(first);
    duel.reset();
    const next = duel.state().arena;
    assert.notEqual(next, first);
    if (!successors.has(first)) successors.set(first, new Set());
    successors.get(first).add(next);
  }
  assert.deepEqual(openings, maps);
  for (const [first, next] of successors) assert.deepEqual(next, new Set([...maps].filter(map => map !== first)));
  const duel = openChallenge(4);
  const first = duel.state().arena;
  duel.start(0, 0);
  settle(duel);
  duel.advance();
  assert.equal(duel.state().arena, first);
  duel.reset();
  assert.equal(duel.state().round, 1);
});

test("the minefield scatters five to twelve mines without mining either starting formation", () => {
  const counts = new Set();
  const distribution = new Set();
  for (let seed = 1; seed <= 60; seed++) {
    const duel = setup(seed);
    duel.reset("MINES");
    const { mines, units } = duel.state();
    counts.add(mines.length);
    distribution.add(mines.filter(mine => mine.x < 128).length);
    assert.ok(mines.length >= 5 && mines.length <= 12);
    for (const [i, mine] of mines.entries()) {
      assert.ok(units.every(unit => Math.hypot(unit.x - mine.x, unit.y - mine.y) >= 13));
      assert.ok(mines.slice(i + 1).every(other => Math.hypot(other.x - mine.x, other.y - mine.y) >= 30));
    }
  }
  assert.deepEqual([...counts].sort((a,b) => a-b), [5, 6, 7, 8, 9, 10, 11, 12]);
  assert.ok(distribution.size > 2);
});

test("the first grounded unit to step on a mine starts a neutral 0.7 second warning", () => {
  const duel = setup(1);
  duel.reset("MINES");
  duel.start(0, 0);
  const armed = new Map();
  let exploded = false;
  for (let tick = 0; tick < 360 && !exploded; tick++) {
    duel.step(1 / 30, (cue, x, y, tx, ty, life, talent, value, side, art, radius, actor) => {
      const key = `${x},${y}`;
      if (cue === "MINE_ARM") {
        const { time, units, mines } = duel.state();
        const trigger = units.find(unit => unit.id === actor);
        assert.ok(trigger.hp > 0 && !trigger.hovering && Math.hypot(trigger.x - x, trigger.y - y) <= 9);
        assert.ok(Math.abs(life - .7) < .0001 && side === -1 && radius === 24);
        assert.ok(mines.find(mine => mine.x === x && mine.y === y).progress < .001);
        assert.ok(!armed.has(key));
        armed.set(key, time);
      }
      if (cue === "MINE_BLAST") {
        assert.ok(Math.abs(duel.state().time - armed.get(key) - .7) <= 1 / 30);
        assert.equal(side, -1);
        exploded = true;
      }
    });
  }
  assert.ok(exploded);
});

test("mines break shields and halve their true damage after the four closest targets", () => {
  const duel = openChallenge(3, "MINES");
  let lightlyArmored = false;
  let shieldedArmor = false;
  let shieldedBoss = false;
  for (let round = 1; round <= 10 && !(lightlyArmored && shieldedArmor && shieldedBoss); round++) {
    assert.ok(duel.start(0, 0));
    for (let tick = 0; tick < 2800; tick++) {
      if (tick % 30 === 0 && duel.state().phase !== "FIGHT") break;
      let targets;
      let ranks;
      const broken = new Set();
      duel.step(1 / 30, (cue, x, y, tx, ty, life, talent, value, side, art, radius, actor) => {
        if (cue === "MINE_BLAST") {
          targets = duel.state().units.filter(unit => unit.hp > 0 && !unit.hovering && !unit.knockedUp &&
            Math.hypot(unit.x - x, unit.y - y) <= radius);
          ranks = targets.slice().sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
          broken.clear();
        }
        if (cue === "SHIELD_BREAK" && side === -1) broken.add(actor);
        if (cue !== "HIT" || side !== -1 || !targets) return;
        const target = targets.find(unit => unit.x === x && unit.y === y);
        if (!target) return;
        targets = targets.filter(unit => unit.id !== target.id);
        const current = duel.state().units.find(unit => unit.id === target.id);
        const damage = Math.round((target.maxHp * .14 + 12) * (ranks.indexOf(target)<4?1:.5));
        assert.equal(value, damage);
        assert.ok(Math.abs(current.hp - Math.max(0, target.hp - damage / target.maxHp)) < .001);
        assert.equal(current.barrier, 0);
        assert.equal(current.blockCharges, 0);
        if (target.barrier || target.blockCharges) assert.ok(broken.has(target.id));
        lightlyArmored ||= target.maxHp < 90;
        shieldedArmor ||= target.identity === "RIME_GUARD" && target.barrier > 0;
        shieldedBoss ||= target.identity === "QUAKE" && target.barrier > 0;
      });
    }
    duel.advance();
  }
  assert.ok(lightlyArmored && shieldedArmor && shieldedBoss);
});

test("upper ruins rocks leave a walkable lane above their collision margin",()=>{
  const {cover}=openChallenge(2,"RUINS").state();
  for(const rock of cover.filter(r=>r.x<124 || r.x>202))
    assert.ok(rock.y-rock.radius-3>=32);
});

test("an exosuit moves with its frontline and covers the clustered allies",()=>{
  const duel=openChallenge(143,"COURTYARD");
  duel.start(0,0);
  for(let tick=0;tick<500;tick++){
    duel.step(1/30,()=>{});
    const {units,beacons:[b]}=duel.state();
    if(!b) continue;
    const allies=units.filter(u=>u.side===0 && u.hp>0 && u.identity!=="EXOSUIT");
    assert.ok(allies.length>=2);
    assert.ok(allies.every(u=>Math.hypot(u.x-b.x,u.y-b.y)<=b.radius));
    return;
  }
  assert.fail("no beacon");
});

test("ruins intercept a straight shot at the edge of cover", () => {
  const duel = setup(10);
  duel.reset("MINES");
  duel.reset("RUINS");
  const {cover,units}=duel.state();
  assert.equal(cover.length,8);
  assert.equal(cover.filter(rock=>rock.x<124).length,2);
  assert.equal(cover.filter(rock=>rock.x>202).length,2);
  assert.equal(new Set(cover.map(rock=>rock.shape)).size,4);
  assert.ok(cover.every(rock=>units.every(unit=>Math.hypot(unit.x-rock.x,unit.y-rock.y)>rock.radius)));
  duel.start(0, 0);
  let intercepted = false;
  for (let tick = 0; tick < 240 && !intercepted; tick++) {
    duel.step(1 / 30, (cue, x, y) => {
      if (cue !== "COVER_HIT") return;
      assert.ok(duel.state().cover.some(rock => Math.abs(Math.hypot(x - rock.x, y - rock.y) - rock.radius) < .001));
      intercepted = true;
    });
  }
  assert.ok(intercepted);
});

test("fog briefly reveals a successful attacker only to its victim", () => {
  const duel = setup(4);
  goToFog(duel);
  duel.start(0, 0);
  const opening = duel.state().units;
  for (let tick = 0; tick < 36; tick++) duel.step(1 / 60, cue => assert.notEqual(cue, "FOG_MARK"));
  assert.ok(duel.state().units.some(unit => unit.moving && opening[unit.id].x !== unit.x));
  let exposed;
  for (let tick = 0; tick < 720 && !exposed; tick++) {
    duel.step(1 / 60, (cue, x, y, tx, ty, life, talent, victimId, side, art, radius, actor) => {
      if (cue !== "FOG_MARK" || exposed) return;
      assert.equal(life, 1.5);
      const { units, time } = duel.state();
      const attacker = units.find(unit => unit.id === actor);
      const victim = units.find(unit => unit.id === victimId);
      assert.ok(attacker && victim && attacker.side !== victim.side);
      assert.deepEqual(attacker.fogRevealedTo, [victim.id]);
      assert.deepEqual(victim.fogRevealedTo, []);
      assert.ok(units.some(unit => unit.side === victim.side && unit.id !== victim.id && unit.hp > 0));
      exposed = { actor, victimId, time };
    });
  }
  assert.ok(exposed);
  let duration;
  for (let tick = 0; tick < 120; tick++) {
    duel.step(1 / 60, () => {});
    const { units, time } = duel.state();
    if (units.find(unit => unit.id === exposed.actor).fogRevealedTo.includes(exposed.victimId)) continue;
    duration = time - exposed.time;
    break;
  }
  assert.ok(Math.abs(duration - 1.5) < .02);
});

test("ranged units start firing in fog after spotting an enemy inside the sight circle", () => {
  let fired = false;
  for (const seed of [1, 2, 3, 4, 5]) {
    const duel = setup(seed);
    goToFog(duel);
    assert.equal(duel.state().fogSight, 32);
    duel.start(0, 0);
    for (let tick = 0; tick < 180; tick++) {
      duel.step(1 / 60, (cue, x, y, tx, ty, life, talent, value, side, art, radius, id) => {
        if (cue !== "RUNE") return;
        const target = duel.state().units.find(unit => unit.x === tx && unit.y === ty && unit.hp > 0);
        if (target && !target.fogRevealedTo.includes(id)) {
          assert.ok(Math.hypot(tx - x, ty - y) <= 32);
          fired = true;
        }
      });
    }
  }
  assert.ok(fired);
});

test("chain jumps and ground strikes can hit enemies hidden beyond the caster's sight in fog", () => {
  let chainHit=false;
  let areaHit=false;
  for (const seed of [1,2,4,5,8]) {
    const duel=openChallenge(seed,"FOG");
    for (let round=1;round<=8 && !(chainHit&&areaHit);round++) {
      duel.start(0,0);
      let lastTick, chain;
      let hiddenHits=[];
      settle(duel,(cue,x,y,tx,ty,life,talent,value,side,art,radius,id)=>{
        if (cue!=="FOG_MARK" && cue!=="GROUND_IMPACT" && !(cue==="SIGNATURE" && talent==="CHAIN" && value>0)) return;
        const {units,time,fogSight}=duel.state();
        if (lastTick!==time) {
          hiddenHits=[];
          chain=null;
          lastTick=time;
        }
        if (cue==="SIGNATURE") {
          chain={id,x,y};
        } else if (cue==="FOG_MARK") {
          const victim=units.find(unit=>unit.id===value);
          if (!victim || victim.spotlit || victim.fogRevealedTo.includes(id) ||
              Math.hypot(victim.x-x,victim.y-y)<=fogSight) return;
          hiddenHits.push({id,x:victim.x,y:victim.y});
          chainHit ||= chain?.id===id && chain.x===victim.x && chain.y===victim.y;
        } else {
          areaHit ||= hiddenHits.some(hit=>hit.id===id && Math.hypot(hit.x-x,hit.y-y)<=radius);
        }
      });
      duel.advance();
    }
    if (chainHit&&areaHit) break;
  }
  assert.ok(chainHit,"a chain jump should damage a target outside the caster's sight");
  assert.ok(areaHit,"a ground strike should damage a target outside the caster's sight");
});

test("a unit searching unattended in fog leaves the opposing approach and patrols back across the arena", () => {
  const duel = setup(15);
  goToFog(duel);
  duel.start(0, 0);
  const patrolling = new Set();
  let crossed = false;
  for (let tick = 0; tick < 950 && !crossed; tick++) {
    duel.step(1 / 30, () => {});
    const { units, time, fogSight } = duel.state();
    if (time < 6) continue;
    for (const unit of units.filter(u => u.hp > 0 && u.moving && !u.scrambled && !u.rolling && !u.flightStage && !u.rushing && !u.knockedUp)) {
      const enemies = units.filter(other => other.side !== unit.side && other.hp > 0);
      if (enemies.some(other => other.fogRevealedTo.includes(unit.id) ||
        Math.hypot(unit.x - other.x, unit.y - other.y) <= fogSight + 5)) {
        patrolling.delete(unit.id);
        continue;
      }
      const across = unit.side === 0 ? unit.x > 260 : unit.x < 60;
      if (across) patrolling.add(unit.id);
      const returned = unit.side === 0 ? unit.x < 155 : unit.x > 165;
      crossed ||= patrolling.has(unit.id) && returned;
    }
  }
  assert.ok(crossed);
});

test("a time-regenerating unit gains five charge per second without attacking", () => {
  const duel = setup(1);
  const initial = duel.state().units.find(unit => unit.charge === "FLOW" && unit.openingEnergy < unit.skillCost - 5);
  assert.ok(initial);
  duel.start(0, 0);
  for (let i = 0; i < 12; i++) duel.step(1 / 60, () => {});
  const charged = duel.state().units.find(unit => unit.id === initial.id);
  assert.ok(Math.abs((charged.energy - initial.energy) * initial.skillCost - 1) < .001);
});

test("each army spends its own fluctuating budget on actual unit costs", () => {
  let techAdvantage = false;
  let magicAdvantage = false;
  const costs = new Map();
  for (let seed = 1; seed <= 180; seed++) {
    const { teams } = setup(seed).state();
    const [tech, magic] = teams;
    techAdvantage ||= tech.budget > magic.budget && tech.cost > magic.cost;
    magicAdvantage ||= magic.budget > tech.budget && magic.cost > tech.cost;
    assert.ok(Math.abs(tech.budget - magic.budget) <= 36);
    for (const { roster, cost, budget } of teams) {
      assert.ok(roster.length <= 3);
      assert.equal(cost, roster.reduce((sum, unit) => sum + unit.cost * unit.count, 0));
      assert.ok(cost <= budget && budget - cost <= 24);
      for (const unit of roster) costs.set(unit.identity, unit.cost);
    }
  }
  assert.ok(techAdvantage && magicAdvantage);
  assert.equal(costs.get("RIME_GUARD"), 2 * costs.get("VENOM"));
  assert.ok(costs.get("CHAIN") < 100);
});

test("a rooted plant keeps striking at its vine tip and relocates the tip after enemies leave", () => {
  let repeated = false;
  let advanced = false;
  let rerouted = false;
  let struckDuringRetreat = false;
  {
    const duel = openingAt(2, 3);
    assert.ok(duel.state().units.some(unit => unit.identity === "DEVOUR"));
    const swings = new Map();
    const retreating = new Set();
    const reusedTips = new Map();
    duel.start(0, 0);
    for (let tick = 0; tick < 1440 && !(repeated && advanced && rerouted && struckDuringRetreat); tick++) {
      duel.step(1 / 30, (cue, x, y, tx, ty, life, talent, value, side, art, radius, id) => {
        if (cue !== "REINFORCEMENT" || talent !== "VINE") return;
        const { time, units } = duel.state();
        const plant = units.find(unit => unit.id === id);
        if (!plant?.vine) return;
        assert.equal(plant.vine.phase, "STRIKE");
        assert.deepEqual([tx, ty, radius], [plant.vine.x, plant.vine.y, plant.vine.radius]);
        assert.ok(units.some(unit => unit.side !== side && Math.hypot(unit.x - tx, unit.y - ty) <= radius));
        const previous = swings.get(id);
        if (previous && previous.x === tx && previous.y === ty && time - previous.time < 1.1) repeated = true;
        swings.set(id, { x: tx, y: ty, time });
        const tip = reusedTips.get(id);
        struckDuringRetreat ||= (retreating.has(id) || tip?.x===tx && tip.y===ty) && Math.hypot(tx-plant.x,ty-plant.y)>25;
      });
      const { phase, units } = duel.state();
      if (phase !== "FIGHT") break;
      const retracted = new Set(retreating);
      retreating.clear();
      for (const unit of units.filter(unit => unit.identity === "DEVOUR" && unit.vine)) {
        const { phase, points } = unit.vine;
        if (unit.digesting > 0) assert.fail("a digesting plant must have no active vine");
        advanced ||= phase === "EXTEND" && points.length > 2;
        rerouted ||= phase === "RETRACT";
        if (phase === "RETRACT") retreating.add(unit.id);
        if (phase === "STRIKE" && retracted.has(unit.id)) reusedTips.set(unit.id,unit.vine);
      }
    }
  }
  assert.ok(repeated, "the vine should hit again without retracting");
  assert.ok(advanced, "the vine should be able to extend past its first tip");
  assert.ok(rerouted, "the vine should withdraw when it needs a new direction");
  assert.ok(struckDuringRetreat, "the vine should strike a new target on the way back without returning to its origin");
});

test("the plant deals heavy bite damage to a boss and digests a smaller prey faster", () => {
  const digestion = [];
  for (const [seed,round,boss] of [[2,1,false],[19,9,true]]) {
    const duel = openingAt(seed,round);
    assert.ok(duel.state().units.some(unit => unit.identity === "DEVOUR"));
    duel.start(0,0);
    let duration;
    for (let tick = 0; tick<2800 && !duration && duel.state().phase==="FIGHT"; tick++) {
      let hit;
      duel.step(1/30,(cue,x,y,tx,ty,life,talent,value,side,art,radius,id)=>{
        if (cue==="HIT") hit={x,y,tx,ty,value};
        if (cue!=="REINFORCEMENT" || talent!=="DEVOUR" || (value<0)!==boss) return;
        if (boss && !(hit?.x===tx && hit.y===ty && hit.tx===x && hit.ty===y && hit.value>=135)) return;
        const { units } = duel.state();
        const plant=units.find(unit=>unit.id===id);
        if (!boss) assert.equal(units.find(unit=>unit.id===value)?.hp,0);
        assert.equal(plant.vine,undefined);
        duration=plant.digesting;
      });
    }
    assert.ok(duration>5 && duration<=18.001,`expected a bite in seed ${seed}, round ${round}`);
    digestion.push(duration);
  }
  assert.ok(digestion[1]-digestion[0]>5);
});

test("a rooted plant can hit a distant enemy beyond its former vine range", () => {
  let hit = false;
  for (let seed = 1; seed <= 120 && !hit; seed++) {
    const duel = setup(seed);
    if (!duel.state().units.some(unit => unit.identity === "DEVOUR")) continue;
    duel.start(0, 0);
    let impacts = 0;
    for (let tick = 0; tick < 600 && !hit; tick++) {
      duel.step(1 / 30, (cue, x, y, tx, ty, life, talent, value) => {
        if (cue === "REINFORCEMENT" && talent === "VINE" && Math.hypot(tx - x, ty - y) > 181) {
          assert.ok(value > 0);
          impacts++;
        }
      });
      hit = impacts > 0;
      if (tick % 30 === 0 && duel.state().phase !== "FIGHT") break;
    }
  }
  assert.ok(hit);
});

test("the griffin rises vertically before following a descending line to the damage zone", () => {
  const duel = setup(11);
  const opening = duel.state().units.find(unit => unit.identity === "GRIFFIN");
  assert.ok(opening);
  let highest = 0;
  let target;
  let landed = false;
  let lastHeight = 1;
  let traveled = false;
  duel.start(0, 0);
  for (let tick = 0; tick < 100 && !landed; tick++) {
    duel.step(1 / 60, (cue, x, y, tx, ty, life, talent, value, side, art, radius, id) => {
      if (cue !== "REINFORCEMENT" || talent !== "GRIFFIN" || id !== opening.id) return;
      assert.ok(target);
      assert.deepEqual([tx, ty], target);
      landed = true;
    });
    const state = duel.state();
    const unit = state.units.find(unit => unit.id === opening.id);
    if (unit.flightStage === "RISE") {
      highest = Math.max(highest, unit.flightHeight);
      assert.deepEqual([unit.x, unit.y], [opening.x, opening.y]);
      assert.equal(unit.flightToX, null);
    }
    if (unit.flightStage === "DIVE") {
      target ??= [unit.flightToX, unit.flightToY];
      assert.deepEqual([unit.flightToX, unit.flightToY], target);
      assert.ok(unit.flightHeight <= lastHeight);
      lastHeight = unit.flightHeight;
      const progress = 1 - unit.flightHeight;
      assert.ok(Math.abs(unit.x - (opening.x + (target[0] - opening.x) * progress)) < .01);
      traveled ||= Math.abs(unit.x - opening.x) > 10;
    }
  }
  assert.ok(highest > .85 && traveled && landed);
});

test("griffins choose separate visible enemies for their opening dives", () => {
  const duel = setup(30);
  const griffins = duel.state().units.filter(unit => unit.identity === "GRIFFIN");
  assert.equal(griffins.length, 2);
  duel.start(0, 0);
  const targets = new Map();
  for (let tick = 0; tick < 60; tick++) {
    duel.step(1 / 60, (cue, x, y, tx, ty, life, talent, value, side, art, radius, id) => {
      if (cue !== "WINDUP" || talent !== "GRIFFIN") return;
      const target = duel.state().units.find(unit => unit.side !== side && unit.hp > 0 && unit.x === tx && unit.y === ty);
      assert.ok(target);
      targets.set(id, target.id);
    });
  }
  assert.equal(targets.size, griffins.length);
  assert.equal(new Set(targets.values()).size, griffins.length);
});

test("griffins search on the ground in fog and only begin the dive with a visible enemy", () => {
  const duel = setup(4);
  goToFog(duel);
  const griffins = duel.state().units.filter(unit => unit.identity === "GRIFFIN");
  assert.ok(griffins.length);
  duel.start(0, 0);
  let walked = false;
  for (let tick = 0; tick < 24; tick++) {
    duel.step(1 / 30, () => {});
    for (const unit of duel.state().units.filter(unit => unit.identity === "GRIFFIN")) {
      assert.ok(!unit.flightStage && !unit.hovering);
      walked ||= unit.moving;
    }
  }
  assert.ok(walked);
  let aimed = false;
  for (let tick = 0; tick < 240 && !aimed; tick++) {
    duel.step(1 / 30, (cue, x, y, tx, ty, life, talent, value, side, art, radius, id) => {
      if (cue !== "WINDUP" || talent !== "GRIFFIN") return;
      const { units, fogSight } = duel.state();
      const target = units.find(unit => unit.side !== side && unit.hp > 0 && unit.x === tx && unit.y === ty);
      assert.ok(target && (target.fogRevealedTo.includes(id) || Math.hypot(target.x - x, target.y - y) <= fogSight));
      aimed = true;
    });
  }
  assert.ok(aimed);
});

test("the gargoyle reaches an enemy overhead before locking a vertical drop", () => {
  const seed = Array.from({ length: 120 }, (_, index) => index + 1).find(index =>
    setup(index).state().units.some(unit => unit.identity === "GARGOYLE"));
  const duel = setup(seed);
  const opening = duel.state().units.filter(unit => unit.identity === "GARGOYLE");
  const locked = new Map();
  let landed = false;
  assert.ok(opening.length > 0 && opening.every(unit => unit.moveSpeed >= 120 && unit.moveSpeed <= 128));
  duel.start(0, 0);
  for (let tick = 0; tick < 360 && !landed; tick++) {
    duel.step(1 / 60, (cue, x, y, tx, ty, life, talent, value, side, art, radius, id) => {
      if (talent !== "GARGOYLE") return;
      if (cue === "WINDUP") {
        assert.deepEqual([x, y], [tx, ty]);
        assert.ok(duel.state().units.some(unit => unit.side !== side && unit.hp > 0 &&
          Math.hypot(unit.x - tx, unit.y - ty) <= 1));
        locked.set(id, { x, y, height: 1, held: false });
      } else if (cue === "REINFORCEMENT") {
        const lock = locked.get(id);
        assert.ok(lock?.held && lock.height < .2);
        assert.deepEqual([tx, ty], [lock.x, lock.y]);
        assert.ok(duel.state().units.find(unit => unit.id === id).perched);
        landed = true;
      }
    });
    for (const unit of duel.state().units) {
      const lock = locked.get(unit.id);
      if (!lock || unit.flightStage !== "DROP") continue;
      assert.deepEqual([unit.x, unit.y], [lock.x, lock.y]);
      assert.ok(unit.flightHeight <= lock.height);
      lock.held ||= tick > 0 && unit.flightProgress > .20 && unit.flightHeight === 1;
      lock.height = unit.flightHeight;
    }
  }
  assert.ok(landed);
});

test("a gargoyle moves away from enemies while recharging between drops", () => {
  let circled = false;
  for (let seed = 1; seed <= 70 && !circled; seed++) {
    const duel = setup(seed);
    if (!duel.state().units.some(unit => unit.identity === "GARGOYLE")) continue;
    duel.start(0, 0);
    const landed = new Set();
    for (let tick = 0; tick < 480 && !circled; tick++) {
      const before = duel.state();
      if (before.phase !== "FIGHT") break;
      let displacement = false;
      duel.step(1 / 30, cue => { displacement ||= cue === "KNOCKBACK"; });
      if (displacement || before.hazards.length || before.warnings.some(warning => warning.talent === "ORBITAL_BOMB")) continue;
      for (const unit of duel.state().units.filter(unit => unit.identity === "GARGOYLE" && unit.hp > 0)) {
        if (unit.perched) landed.add(unit.id);
        if (!landed.has(unit.id) || !unit.hovering || unit.chargePose || !unit.moving || unit.scrambled) continue;
        const last = before.units.find(old => old.id === unit.id);
        const enemies = before.units.filter(enemy => enemy.side !== unit.side && enemy.hp > 0 && !enemy.hidden && !enemy.airborne);
        if (!enemies.some(enemy => Math.hypot(last.x - enemy.x, last.y - enemy.y) < 20)) continue;
        circled ||= enemies.every(enemy =>
          Math.hypot(unit.x - enemy.x, unit.y - enemy.y) > Math.hypot(last.x - enemy.x, last.y - enemy.y) + .1);
      }
    }
  }
  assert.ok(circled);
});

test("a grounded gargoyle rises continuously before it resumes movement", () => {
  const duel=openingAt(2, 5);
  const heights=new Map();
  let complete=false;
  duel.start(0,0);
  for (let tick=0; tick<900 && !complete && duel.state().phase==="FIGHT"; tick++) {
    duel.step(1/30,()=>{});
    for (const unit of duel.state().units.filter(unit=>unit.identity==="GARGOYLE" && unit.hp>0)) {
      if (unit.flightStage!=="RISE") {
        complete ||= heights.get(unit.id)?.last>.97 && unit.hovering;
        heights.delete(unit.id);
        continue;
      }
      const current=heights.get(unit.id)??{x:unit.x,y:unit.y,last:0};
      assert.deepEqual([unit.x,unit.y],[current.x,current.y]);
      assert.ok(unit.flightHeight>=current.last && unit.flightHeight<=1);
      assert.equal(unit.moving,false);
      heights.set(unit.id,{...current,last:unit.flightHeight});
    }
  }
  assert.ok(complete);
});

test("the engineer aims a new emplacement toward enemies approaching from another lane", () => {
  let sighted = false;
  for (let seed = 1; seed <= 150 && !sighted; seed++) {
    const duel = setup(seed);
    if (!duel.state().units.some(unit => unit.identity === "ENGINEER")) continue;
    duel.start(0, 0);
    for (let tick = 0; tick < 360 && !sighted; tick++) {
      duel.step(1 / 30, (cue, x, y, tx, ty, life, talent, value, side) => {
        if (cue !== "CAST" || talent !== "ENGINEER") return;
        const nearest = duel.state().units.filter(unit => unit.side !== side && unit.hp > 0 && !unit.hidden && !unit.airborne)
          .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
        if (!nearest || Math.abs(nearest.y - y) < 24 || Math.hypot(nearest.x - x, nearest.y - y) < 40) return;
        sighted ||= Math.sign(ty - y) === Math.sign(nearest.y - y) && Math.abs(ty - y) >= 2;
      });
    }
  }
  assert.ok(sighted);
});

test("engineers build early from stored energy and spend the same amount on every turret", () => {
  let earlyCast = false;
  let rebuilt = false;
  for (let seed = 1; seed <= 150 && !(earlyCast && rebuilt); seed++) {
    const duel = setup(seed);
    const engineers = duel.state().units.filter(unit => unit.identity === "ENGINEER");
    if (!engineers.length) continue;
    assert.ok(engineers.every(unit => unit.skillCost === 70 && unit.openingEnergy === 51));
    const deployments = new Map();
    duel.start(0, 0);
    for (let tick = 0; tick < 1200 && !(earlyCast && rebuilt); tick++) {
      duel.step(1 / 30, (cue, x, y, tx, ty, life, talent, value, side, art, radius, id) => {
        if (talent !== "ENGINEER") return;
        if (cue === "REINFORCEMENT" && value === 0) {
          const { time, units } = duel.state();
          const owner = units.find(unit => unit.id === id);
          assert.equal(owner.skillCost, 70);
          assert.equal(owner.energy, 0);
          deployments.set(id, time);
        }
        if (cue !== "CAST") return;
        const time = duel.state().time;
        if (!deployments.has(id)) {
          earlyCast ||= time < 6;
        } else {
          assert.ok(time - deployments.get(id) >= 10.7);
          rebuilt = true;
        }
      });
      if (tick % 30 === 0 && duel.state().phase !== "FIGHT") break;
    }
  }
  assert.ok(earlyCast && rebuilt);
});

test("engineers heal their own turrets from cover", () => {
  let repairedFromCover = false;
  for (let seed = 1; seed <= 150 && !repairedFromCover; seed++) {
    const duel = setup(seed);
    if (!duel.state().units.some(unit => unit.identity === "ENGINEER")) continue;
    const emplacements = new Map();
    duel.start(0, 0);
    for (let tick = 0; tick < 990 && !repairedFromCover; tick++) {
      let heal;
      duel.step(1 / 30, (cue, x, y, tx, ty, life, talent, value, side, art, radius, id) => {
        if (talent !== "ENGINEER") return;
        if (cue === "HEAL") heal = { x, y, value };
        if (cue !== "REINFORCEMENT") return;
        if (value === 0) emplacements.set(id, [tx, ty]);
        if (value !== 1) return;
        assert.deepEqual(emplacements.get(id), [tx, ty]);
        assert.ok(heal?.x === tx && heal?.y === ty && heal.value > 0);
        const gun = duel.state().units.find(unit => unit.identity === "FIELD_TURRET" && unit.x === tx && unit.y === ty);
        assert.ok(gun && gun.hp > 0);
        const distance = Math.hypot(tx - x, ty - y);
        assert.ok(distance <= 38.01);
        repairedFromCover ||= distance > 29.1;
      });
      if (tick % 30 === 0 && duel.state().phase !== "FIGHT") break;
    }
  }
  assert.ok(repairedFromCover);
});

test("turret and hound owners keep charging while their summons are active without reaching full energy", () => {
  const replaced = new Set();
  for (let seed = 1; seed <= 150 && replaced.size < 2; seed++) {
    const duel = setup(seed);
    if (!duel.state().units.some(unit => ["ENGINEER", "DRONE"].includes(unit.talent))) continue;
    const summons = new Map();
    duel.start(0, 0);
    for (let tick = 0; tick < 1500 && replaced.size < 2; tick++) {
      duel.step(1 / 30, () => {});
      const { phase, time, units } = duel.state();
      for (const entry of summons.values()) {
        if (entry.gone === undefined && !units.some(unit => unit.id === entry.id && unit.hp > 0)) entry.gone = time;
      }
      for (const [ownerId, entry] of summons) {
        const owner = units.find(unit => unit.id === ownerId);
        if (entry.gone !== undefined && owner.hp > 0 && owner.energy > .1 && owner.energy < .9) entry.recharging = true;
      }
      for (const unit of units.filter(unit => unit.summoned && unit.hp > 0)) {
        const owner = units.find(candidate => candidate.id === unit.summonerId);
        assert.ok(owner, "each active summon identifies its owner");
        assert.ok(owner.energy <= .74, "the next summon still needs energy when the current one expires");
        const last = summons.get(owner.id);
        if (last?.id === unit.id) {
          last.chargedWhileActive ||= owner.energy > .15;
          continue;
        }
        if (last) {
          assert.ok(time - last.gone >= (owner.talent === "ENGINEER" ? 4 : 3.5) - 1 / 30);
          assert.ok(last.chargedWhileActive);
          assert.ok(last.recharging, "the gap must be visible as a filling energy bar");
          replaced.add(owner.talent);
        }
        summons.set(owner.id, { id: unit.id });
      }
      if (phase !== "FIGHT") break;
    }
  }
  assert.deepEqual([...replaced].sort(), ["DRONE", "ENGINEER"]);
});

test("a lone prayer keeper gains a stronger ward and resumes fighting immediately", () => {
  let solo = false;
  for (let seed = 1; seed <= 120 && !solo; seed++) {
    const duel = setup(seed);
    if (!duel.state().units.some(unit => unit.identity === "PRAYER")) continue;
    duel.start(0, 0);
    settle(duel, (cue, x, y, tx, ty, life, talent, value, side, art, radius, id) => {
      if (cue !== "PRAY" || talent !== "PRAYER") return;
      const units = duel.state().units;
      if (units.some(unit => unit.id !== id && unit.side === side && unit.hp > 0)) return;
      const keeper = units.find(unit => unit.id === id);
      assert.equal(keeper.praying, false);
      assert.equal(keeper.barrier, Math.round(keeper.maxHp * .54));
      solo = true;
    });
  }
  assert.ok(solo);
});

test("the prayer keeper's shields scale with the caster's health and burst around their holders", () => {
  const verified = new Set();
  let sawCap = false;
  let sawOpeningPulse = false;
  for (let seed = 1; seed <= 160 && (verified.size < 2 || !sawCap || !sawOpeningPulse); seed++) {
    const duel = setup(seed);
    if (!duel.state().units.some(unit => unit.identity === "PRAYER")) continue;
    duel.start(0, 0);
    for (let tick = 0; tick < 1200 && (verified.size < 2 || !sawCap || !sawOpeningPulse); tick++) {
      const bursts = [];
      duel.step(1 / 30, (cue, x, y, tx, ty, life, talent, value, side, art, radius, id) => {
        if (talent !== "PRAYER" || (cue !== "BARRIER" && cue !== "SHIELD_BREAK")) return;
        const { units } = duel.state();
        if (cue === "BARRIER") {
          const caster = units.find(unit => unit.id === id);
          const bearer = units.find(unit => unit.x === x && unit.y === y && unit.side === side &&
            unit.shieldArt === talent && unit.barrier === value);
          assert.ok(caster && bearer);
          if (id === bearer.id) {
            assert.equal(value, Math.round(caster.maxHp * .54));
          } else {
            const cap = Math.round(caster.maxHp * .11);
            assert.ok(value > 0 && value <= cap && caster.praying);
            const elapsed = 4.8 - caster.prayerLeft;
            const pulse = Math.round(elapsed / .5);
            assert.ok(pulse >= 1 && Math.abs(elapsed - pulse * .5) <= 1 / 30 + .001);
            if (!sawCap && value === cap) sawCap = true;
            if (pulse === 1 && value === Math.round(caster.maxHp * .03)) sawOpeningPulse = true;
          }
          return;
        }
        const bearer = units.find(unit => unit.id === id);
        assert.ok(bearer);
        assert.equal(bearer.barrier, 0);
        assert.equal(radius, 26);
        const enemies = units.filter(unit => unit.side !== side && unit.hp > 0 && !unit.airborne &&
          Math.hypot(unit.x - x, unit.y - y) <= radius);
        assert.equal(value, enemies.length);
        if (enemies.length) bursts.push({ kind: bearer.identity === "PRAYER" ? "keeper" : "ally", enemies });
      });
      const { phase, units } = duel.state();
      for (const { kind, enemies } of bursts) {
        assert.ok(enemies.some(before => {
          const now = units.find(unit => unit.id === before.id);
          return !now || now.hp < before.hp || now.barrier < before.barrier || now.blockCharges < before.blockCharges;
        }));
        verified.add(kind);
      }
      if (phase !== "FIGHT") break;
    }
  }
  assert.deepEqual([...verified].sort(), ["ally", "keeper"]);
  assert.ok(sawOpeningPulse && sawCap);
});

test("a prayer ward can break again during its holder's burst cooldown", () => {
  let suppressed = false;
  for (let seed = 1; seed <= 140 && !suppressed; seed++) {
    const duel = setup(seed);
    if (!duel.state().units.some(unit => unit.identity === "PRAYER")) continue;
    duel.start(0, 0);
    const lastBurst = new Map();
    for (let tick = 0; tick < 1000 && !suppressed; tick++) {
      duel.step(1 / 30, (cue, x, y, tx, ty, life, talent, value, side, art, radius, id) => {
        if (talent !== "PRAYER") return;
        const { time, units } = duel.state();
        const last = lastBurst.get(id);
        if (cue === "SHIELD_BREAK") {
          assert.ok(last === undefined || time - last >= 2 - .0001);
          lastBurst.set(id, time);
        } else if (cue === "BLOCK" && last !== undefined && time - last < 2 &&
          units.find(unit => unit.id === id)?.barrier === 0) {
          suppressed = true;
        }
      });
      if (duel.state().phase !== "FIGHT") break;
    }
  }
  assert.ok(suppressed);
});

test("a charged prayer keeper closes on the allied group before channeling", () => {
  let regrouped = false;
  for (let seed = 1; seed <= 100 && !regrouped; seed++) {
    const duel = setup(seed);
    if (!duel.state().units.some(unit => unit.identity === "PRAYER")) continue;
    const regrouping = new Map();
    duel.start(0, 0);
    for (let tick = 0; tick < 720 && !regrouped; tick++) {
      const before = duel.state();
      if (before.phase !== "FIGHT") break;
      for (const keeper of before.units.filter(unit => unit.identity === "PRAYER" && unit.energy > .99 && unit.hp > 0 && unit.moving)) {
        if (regrouping.has(keeper.id)) continue;
        const allies = before.units.filter(unit => unit.identity !== "PRAYER" && unit.side === keeper.side && unit.hp > 0);
        const inRange = allies.filter(unit => Math.hypot(unit.x - keeper.x, unit.y - keeper.y) < 58).length;
        if (inRange > 0 && allies.some(anchor =>
          allies.filter(unit => Math.hypot(unit.x - anchor.x, unit.y - anchor.y) < 50).length > inRange)) {
          regrouping.set(keeper.id, inRange);
        }
      }
      duel.step(1 / 30, (cue, x, y, tx, ty, life, talent, value, side, art, radius, id) => {
        if (cue !== "PRAY" || radius !== 58 || !regrouping.has(id)) return;
        const covered = duel.state().units.filter(unit =>
          unit.identity !== "PRAYER" && unit.side === side && unit.hp > 0 && Math.hypot(unit.x - x, unit.y - y) < radius).length;
        regrouped ||= covered > regrouping.get(id);
        regrouping.delete(id);
      });
    }
  }
  assert.ok(regrouped);
});

test("prayer keepers channel near the frontline but only shield themselves when no other kinds are left", () => {
  const duel=openingAt(30, 7);
  assert.ok(duel.state().units.filter(unit=>unit.identity==="PRAYER").length>1);
  duel.start(0,0);
  let frontlineCast=false, onlyKeepers=false;
  settle(duel,(cue,x,y,tx,ty,life,talent,value,side,art,radius,id)=>{
    if (cue!=="PRAY") return;
    const team=duel.state().units.filter(unit=>unit.side===side && unit.hp>0);
    if (radius>0) {
      assert.ok(team.some(unit=>unit.identity!=="PRAYER" && Math.hypot(unit.x-x,unit.y-y)<radius));
      frontlineCast=true;
    } else if (team.length>1 && team.every(unit=>unit.identity==="PRAYER")) {
      const caster=team.find(unit=>unit.id===id);
      assert.equal(caster.praying,false);
      assert.ok(caster.selfPrayerWard);
      onlyKeepers=true;
    }
  });
  assert.ok(frontlineCast && onlyKeepers);
});

test("the scout's first phase jump grants exactly one hit block", () => {
  let blocked = false;
  for (let seed = 1; seed <= 150 && !blocked; seed++) {
    const duel = setup(seed);
    if (!duel.state().units.some(unit => unit.name === "潜跃斥候")) continue;
    const warded = new Set();
    duel.start(0, 0);
    for (let tick = 0; tick < 600 && !blocked; tick++) {
      const before = duel.state();
      if (before.phase !== "FIGHT") break;
      duel.step(1 / 30, (cue, x, y, tx, ty, life, talent, value, side, art, radius, id) => {
        if (talent !== "PHASE_GUARD") return;
        const scout = duel.state().units.find(unit => unit.id === id);
        if (cue === "DASH") {
          assert.equal(scout.name, "潜跃斥候");
          assert.equal(scout.blockCharges, 1);
          assert.equal(before.units.find(unit => unit.id === id).blockCharges, 0);
          assert.ok(!warded.has(id));
          warded.add(id);
        } else if (cue === "BLOCK") {
          assert.ok(warded.has(id) && value > 0);
          assert.equal(scout.blockCharges, 0);
          assert.equal(scout.hp, before.units.find(unit => unit.id === id).hp);
          blocked = true;
        }
      });
    }
  }
  assert.ok(blocked);
});

test("both rosters draft all six reinforcements, with double-sized rabbit groups", () => {
  const seen = [new Set(), new Set()];
  let rabbitSwarm = false;
  for (const seed of [2214, ...Array.from({length:320}, (_,i)=>i+1)]) {
    const { teams, units } = setup(seed).state();
    for (const [side, team] of teams.entries()) {
      assert.ok(team.roster.length <= 3);
      for (const troop of team.roster) {
        if (troop.art < 19) continue;
        assert.equal(troop.tier, troop.art < 23 ? 0 : 1);
        seen[side].add(troop.art);
        if (troop.identity === "HORN_RABBIT") {
          assert.equal(troop.count % 2, 0);
          assert.equal(units.filter(unit => unit.identity === troop.identity).length, troop.count);
          rabbitSwarm ||= troop.count >= 20;
        }
      }
    }
    if (seen.every(pool => pool.size === 6) && rabbitSwarm) break;
  }
  assert.deepEqual(seen.map(pool => pool.size), [6, 6]);
  assert.ok(rabbitSwarm);
});

test("reinforcements use their distinct attacks, deployables, and combat states", () => {
  const observed = new Set();
  const needed = [
    "three-round burst", "shotgun cone", "turret fire", "turret repair", "grenade",
    "blade resonance", "autocannon", "gatling", "beacon missile", "gargoyle ground and air",
    "griffin dive", "grip", "rabbit marks", "vine", "devour", "jelly scramble and aura",
  ];
  for (const seed of [1, 2, 3, 5, 6, 12, 14, 18, 26, 33, 48, 67]) {
    if (needed.every(label => observed.has(label))) break;
    const duel = setup(seed);
    for (let round = 1; round <= 10; round++) {
      const { units: opening } = duel.state();
      duel.start(0, 0);
      const bursts = new Map();
      const airborne = new Set();
      const observe = (cue,x,y,tx,ty,life,talent,value,side,art,radius,id) => {
        if (cue === "CAST" && talent === "ENGINEER") {
          assert.equal(art, 21);
          return;
        }
        if ((cue === "SWING" || cue === "ARROW" || cue === "RUNE") && side === 0) assert.notEqual(art, 21);
        if (cue !== "REINFORCEMENT") return;
        if (talent === "CARBINE") {
          if (value === 2) bursts.set(id, [2]);
          else if (bursts.has(id)) {
            const shots = bursts.get(id);
            shots.push(value);
            if (value === 0) {
              assert.deepEqual(shots, [2, 1, 0]);
              observed.add("three-round burst");
            }
          }
        }
        if (talent === "BUCKSHOT" && radius === 43) observed.add("shotgun cone");
        if (talent === "FIELD_TURRET" && duel.state().units.some(unit => unit.id === id && unit.summoned)) observed.add("turret fire");
        if (talent === "ENGINEER" && value === 1) observed.add("turret repair");
        if (talent === "GRAPPLE" && radius === 24) observed.add("grenade");
        if (talent === "AUTOCANNON") observed.add("autocannon");
        if (talent === "GATLING") observed.add("gatling");
        if (talent === "EXOSUIT" && value === 1 && duel.state().beacons.some(marker => marker.life > 0)) observed.add("beacon missile");
        if (talent === "GRIFFIN" && duel.state().time < 1.5) observed.add("griffin dive");
        if (talent === "MAGIC_GLOVE" && life > .7) observed.add("grip");
        if (talent === "VINE" && radius === 19) observed.add("vine");
        if (talent === "DEVOUR") {
          const { units } = duel.state();
          const plant = units.find(unit => unit.id === id);
          assert.ok(plant.digesting > 5 && plant.digesting <= 18 && plant.moveSpeed === 0);
          if (units.some(unit => unit.side !== side && unit.x === tx && unit.y === ty &&
            (unit.tier === 2 || unit.hp === 0))) observed.add("devour");
        }
      };
      for (let tick = 0; tick < 5100 && (tick % 12 || duel.state().phase === "FIGHT"); tick++) {
        duel.step(1 / 60, observe);
        if (tick % 12) continue;
        const { units } = duel.state();
        if (units.some(unit => unit.talent === "LASER_BLADE" && unit.laserBoost &&
          unit.attackInterval >= 1 && unit.barrier > 0 && unit.shieldArt === "LASER_BLADE")) observed.add("blade resonance");
        if (units.some(unit => unit.rabbitMarks > 1)) observed.add("rabbit marks");
        if (units.some(unit => unit.voidAura > 0) && units.some(unit => unit.scrambled)) observed.add("jelly scramble and aura");
        for (const unit of units.filter(unit => unit.talent === "GARGOYLE" && unit.hp > 0)) {
          if (unit.hovering) airborne.add(unit.id);
          if (airborne.has(unit.id) && unit.perched && !unit.hovering) observed.add("gargoyle ground and air");
        }
        for (const unit of units.filter(unit => unit.digesting > 0)) {
          const position = opening.find(original => original.id === unit.id);
          assert.deepEqual([unit.x,unit.y,unit.energy,unit.windup], [position.x,position.y,0,0]);
        }
      }
      duel.advance();
      if (needed.every(label => observed.has(label))) break;
    }
  }
  assert.deepEqual(needed.filter(label => !observed.has(label)), []);
});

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

test("a wiped side settles on the same tick even when a death field is still active", () => {
  let sawDeathFieldAtWipe=false;
  for(let seed=1;seed<=18 && !sawDeathFieldAtWipe;seed++) {
    const duel=setup(seed);
    for(let round=0;round<10 && !sawDeathFieldAtWipe;round++) {
      duel.start(0,0);
      for(let tick=0;tick<2600;tick++) {
        let fallenSideWithField=-1;
        duel.step(1/30,(cue,x,y,tx,ty,life,talent,value,side)=>{
          if(cue!=="DEATHRATTLE") return;
          const {units,hazards}=duel.state();
          if(!units.some(unit=>unit.hp>0 && unit.side===side) && hazards.some(zone=>zone.side===side && zone.life>0)) {
            fallenSideWithField=side;
          }
        });
        const state=duel.state();
        const live=[0,1].map(side=>state.units.some(unit=>unit.side===side && unit.hp>0));
        if(fallenSideWithField>=0 && !live[fallenSideWithField]) {
          assert.notEqual(state.phase,"FIGHT");
          assert.equal(state.winner,live[1-fallenSideWithField]?1-fallenSideWithField:-1);
          sawDeathFieldAtWipe=true;
        }
        if(state.phase!=="FIGHT") break;
        assert.ok(live.every(Boolean), "a team with no living units kept fighting");
      }
      duel.advance();
    }
  }
  assert.ok(sawDeathFieldAtWipe);
});

test("opening matches vary in troop counts and tiers beyond simply swapping sides", () => {
  const matchups = new Set();
  for (let seed = 1; seed <= 32; seed++) {
    const shapes = setup(seed).state().teams.map(({ roster }) => {
      assert.ok(roster.length <= 3);
      const counts = [0, 0, 0];
      for (const unit of roster) counts[unit.tier] += unit.count;
      assert.ok(counts.some(count=>count>0));
      return counts.join(",");
    });
    matchups.add(shapes.sort().join(" / "));
  }
  assert.ok(matchups.size >= 6, `only ${matchups.size} opening matchup patterns`);
});

test("warden landing and fireballs use red danger markers and preserve the sweep angle",()=>{
  const strokes=[],arcs=[],points=[];
  const ctx={save(){},restore(){},scale(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},
    translate(x,y){points.push([x,y])},stroke(){strokes.push(this.strokeStyle)},arc(...args){arcs.push(args)}};
  const warden=makeWardenEffects(ctx,null,null);
  warden.arrival({x:65,y:100,radius:30,left:.6,progress:.7},false,false);
  assert.equal(strokes[0].slice(0,7),'#ff6761');
  assert.equal(arcs[0][2],30);
  strokes.length=0;
  warden.warning({talent:'WARDEN_FIRE',side:2,toX:140,toY:100,radius:22,progress:.98},false,false);
  assert.equal(strokes[0].slice(0,7),'#ffbc59');
  assert.deepEqual(points,[[65,111],[140,111]]);
  warden.warning({talent:'ECLIPSE_WARDEN',x:100,y:100,toX:130,toY:100,halfAngle:1.2,radius:72,progress:.9});
  assert.deepEqual(arcs.at(-1),[0,0,72,-1.2,1.2]);
});

test("circular warnings keep their footprint and reduce stacked fill without losing faction cues",()=>{
  function trace(side,progress,overlap,quiet=false,reduced=false){
    const arcs=[],lines=[],fills=[],strokes=[];
    const ctx={save(){},restore(){},scale(){},translate(){},beginPath(){},closePath(){},stroke(){strokes.push(this.strokeStyle)},
      moveTo(){},lineTo(x,y){lines.push([x,y])},arc(...args){arcs.push(args)},
      fill(){fills.push(this.fillStyle)}};
    makeThreatEffects(ctx,()=>reduced).drawWarning({shape:"CIRCLE",toX:145,toY:80,radius:24,
      side,progress,quiet,talent:["GRENADIER","STORM","WARDEN_FIRE"][side]},overlap);
    assert.deepEqual(arcs[0],[0,0,24,0,Math.PI*2]);
    return {lines,arcs,fills,strokes};
  }
  for(const side of [0,1,2]){
    const early=trace(side,.1,false),late=trace(side,.95,false);
    assert.equal(early.lines.length,[4,12,8][side]);
    assert.ok(early.arcs[1][2]<late.arcs[1][2]);
    assert.equal(late.arcs[1][4],Math.PI*2);
    assert.notEqual(early.strokes[0],late.strokes[0]);
    if(side===2) assert.notDeepEqual(early.lines,late.lines);
    else assert.deepEqual(early.lines,late.lines);
    assert.deepEqual(trace(side,.1,false,false,true).lines,trace(side,.95,false,false,true).lines);
    assert.equal(trace(side,.9,false,true).lines.length,0);
    assert.ok(trace(side,.9,true).fills.length<late.fills.length);
  }
  assert.notDeepEqual(trace(0,.5,false).lines,trace(1,.5,false).lines);
});

test("a fixed ground warning needs only its destination to follow a unit across the canvas", () => {
  const points=[];
  const ctx={
    save(){},restore(){},scale(){},beginPath(){},arc(){},ellipse(){},moveTo(){},lineTo(){},fill(){},stroke(){},
    translate(x,y){ points.push([x,y]); },
  };
  makeThreatEffects(ctx,()=>false).drawWarning({
    shape:"CIRCLE",toX:245,toY:104,radius:47,side:0,progress:.4,
  });
  assert.deepEqual(points,[[245,38+104*.73]]);
});

test("teams without bosses field a troop-heavy formation against two bosses", () => {
  const swarms=new Set();
  let largeRegularDraft=false;
  for(const seed of [...Array.from({length:36},(_,i)=>i+1),40,70,74]) {
    const duel=setup(seed);
    for(let round=0;round<10;round++) {
      const formations=duel.state().teams.map(({roster,budget,cost})=>{
        assert.ok(cost <= budget && budget - cost <= 24);
        const counts=[0,0,0];
        for(const unit of roster) counts[unit.tier]+=unit.count;
        return counts;
      });
      for(const [side,team] of formations.entries()) {
        const [troops,elites,bosses]=formations[1-side];
        if(team[2]<2 && bosses===0 && troops+elites>15) largeRegularDraft=true;
        if(team[2]===2&&bosses===0) {
          assert.ok(troops>=14 && elites>=1,
            `expected reinforcements against two bosses, found ${troops} troops and ${elites} elites`);
          swarms.add(side);
        }
      }
      for(const unit of duel.state().units) {
        if(formations[unit.side].reduce((count,value)=>count+value,0)>15) {
          assert.ok(unit.x>=24 && unit.x<=296 && unit.y>=20 && unit.y<=146);
        }
      }
      duel.start(0,0);
      settle(duel);
      duel.advance();
    }
  }
  assert.equal(swarms.size,2);
  assert.ok(largeRegularDraft);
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

test("the binder starts with one cast and the meteor mage fires slower, heavier attacks", () => {
  const observed = new Set();
  for (let seed = 1; seed <= 100 && observed.size < 2; seed++) {
    const duel = setup(seed);
    const units = duel.state().units;
    const binders = units.filter(unit => unit.talent === "BIND");
    for (const binder of binders) assert.equal(binder.energy, 1);
    if (units.some(unit => unit.talent === "METEOR")) {
      const meteors = units.filter(unit => unit.talent === "METEOR");
      assert.ok(meteors.every(unit => unit.attackInterval >= 3));
      duel.start(0, 0);
      for (let tick = 0; tick < 300 && !observed.has("meteor"); tick++) {
        const { units:before } = duel.state();
        const events=[];
        duel.step(1/60, (...event) => events.push(event));
        if (!events.some(([cue,,,,,,talent]) => cue==="SIGNATURE" && talent==="METEOR")) continue;
        const losses=duel.state().units.map(unit => {
          const prior=before.find(old => old.id===unit.id);
          return prior ? Math.round((prior.hp-unit.hp)*unit.maxHp)+prior.barrier-unit.barrier : 0;
        });
        if (losses.some(loss => loss>=16)) observed.add("meteor");
      }
    }
    if (!binders.length || duel.state().phase!=="SCOUT") continue;
    duel.start(0,0);
    let firstCast=false;
    for (let tick=0;tick<300 && !firstCast;tick++) {
      duel.step(1/60,(cue,x,y,tx,ty,life,talent,amount,side,art) => {
        if (cue!=="RUNE" || side!==1 || art!==14) return;
        assert.equal(talent,"BIND");
        firstCast=true;
      });
    }
    if (firstCast) observed.add("bind");
  }
  assert.deepEqual([...observed].sort(),["bind","meteor"]);
});

test("the cold moon damages groups and storm chains deal a separate delayed lightning hit", () => {
  let group=false, lightning=false;
  for(let seed=1;seed<=16 && !(group&&lightning);seed++) {
    const duel=setup(seed);
    for(let round=0;round<10 && !(group&&lightning);round++) {
      const {units}=duel.state();
      duel.start(0,0);
      if (!units.some(u=>u.talent==="ECLIPSE" || u.talent==="CHAIN")) {
        settle(duel);
        duel.advance();
        continue;
      }
      let lastArc=-Infinity;
      for(let tick=0;tick<2550 && duel.state().phase==="FIGHT";tick++) {
        const hits=[];
        let moon;
        let thunder;
        duel.step(1/40,(cue,x,y,tx,ty,life,talent,value,side,art,radius)=>{
          if(cue==="HIT"||cue==="BLOCK"||cue==="CRIT") hits.push([x,y,value]);
          if(cue==="SIGNATURE"&&talent==="ECLIPSE") moon={x,y,radius};
          if(cue==="SIGNATURE"&&talent==="CHAIN") lastArc=duel.state().time;
          if(cue==="LIGHTNING"&&talent==="CHAIN") thunder={x,y};
        });
        if(moon) {
          assert.equal(moon.radius,40);
          const inRange=hits.filter(([x,y,value])=>value>0&&Math.hypot(x-moon.x,y-moon.y)<=moon.radius);
          group ||= new Set(inRange.map(([x,y])=>`${x},${y}`)).size>=2;
        }
        if(thunder) {
          assert.ok(duel.state().time>lastArc || units.filter(u=>u.talent==="CHAIN").length>1);
          assert.ok(hits.some(([x,y,value])=>x===thunder.x&&y===thunder.y&&value>0));
          lightning=true;
        }
      }
      duel.advance();
    }
  }
  assert.ok(group&&lightning);
});

test("field aid heals immediately and then once per second for three seconds", () => {
  const duel=openFullChallenge(89,"COURTYARD");
  const healer=duel.state().teams.flatMap(team=>team.roster).find(unit=>unit.talent==="AID");
  const heals=[];
  let cast;
  duel.start(0,0);
  for (let tick=0;tick<660 && duel.state().phase==="FIGHT";tick++) {
    duel.step(1/60,(cue,x,y,tx,ty,life,talent,value,side)=>{
      if (talent!=="AID" || !["HEAL","SIGNATURE"].includes(cue)) return;
      const target=duel.state().units.find(unit=>unit.side===side && unit.hp>0 && unit.x===x && unit.y===y);
      if (!target) return;
      if (cue==="HEAL") heals.push({id:target.id,tick,value});
      else cast ??= {id:target.id,tick};
    });
  }
  assert.ok(cast);
  const pulses=heals.filter(heal=>heal.id===cast.id && heal.tick>=cast.tick && heal.tick<=cast.tick+181);
  assert.deepEqual(pulses.map(heal=>Math.round((heal.tick-cast.tick)/60)),[0,1,2,3]);
  assert.equal(pulses[0].value,Math.round(healer.attack*1.2));
  assert.equal(pulses.reduce((total,heal)=>total+heal.value,0),Math.round(healer.attack*2.1));
});

test("healers attack between skills and the Flower Cleric closes in and shares damaging buds", () => {
  const normal=new Set(), healed=new Set();
  let budHit=false, giftedHit=false, advancedWithBuds=false;
  const supports=new Set(["MENDER","AID","ROSE_GUARD"]);
  for (let seed=1;seed<=20 && !(normal.size===3 && healed.size===3 && budHit && giftedHit && advancedWithBuds);seed++) {
    const duel=setup(seed);
    for(let round=0;round<10;round++) {
      const healers=duel.state().units.filter(unit=>supports.has(unit.talent));
      duel.start(0,0);
      if (!healers.length) {
        settle(duel);
        duel.advance();
        continue;
      }
      const casts=new Set();
      let lastTime=-1;
      const aidCasts=new Map();
      const observe=(cue,x,y,tx,ty,life,talent,value,side,art,radius,actorId)=>{
        const healer=healers.find(unit=>unit.side===side && unit.art===art);
        if (!healer) return;
        if (cue==="RUNE") normal.add(healer.talent);
        if (cue==="CAST" || cue==="HEAL") {
          const {time}=duel.state();
          if(time!==lastTime) {
            casts.clear();
            lastTime=time;
          }
          if(cue==="CAST") casts.add(talent);
          if(cue==="HEAL" && supports.has(talent)) {
            const linked = talent==="MENDER" && duel.state().units.some(unit =>
              unit.side===side && unit.x===tx && unit.y===ty && unit.nanoLinks?.length);
            const aidRecovery=talent==="AID" && time-(aidCasts.get(side+":"+art)??-Infinity)<=3.04;
            assert.ok(linked || aidRecovery || casts.has(talent), `${talent} healed without casting a skill`);
            healed.add(talent);
          }
        }
        if (cue==="SIGNATURE" && talent==="AID") aidCasts.set(side+":"+art,duel.state().time);
        if(cue==="SIGNATURE" && talent==="ROSE_GUARD" && Math.hypot(x-tx,y-ty)>0.1) {
          const ally=duel.state().units.find(unit=>unit.side===side && unit.x===x && unit.y===y);
          assert.ok(ally?.buds?.length>=1);
        }
        if(cue==="BUD_HIT") {
          const carrier=duel.state().units.find(unit=>unit.id===actorId);
          assert.ok(carrier?.buds?.some(bud=>Math.hypot(bud.x-tx,bud.y-ty)<.01));
          assert.ok(Math.hypot(tx-x,ty-y)<14);
          budHit ||= carrier.talent==="ROSE_GUARD" && carrier.buds.length>=2;
          giftedHit ||= carrier.buds.length===1;
        }
      };
      for(let tick=0;tick<2800;tick++) {
        const before=duel.state();
        if(before.phase!=="FIGHT") break;
        duel.step(1/30,observe);
        if(advancedWithBuds || !before.units.some(u=>u.talent==="ROSE_GUARD"&&u.buds?.length>=2)) continue;
        for(const unit of duel.state().units.filter(u=>u.talent==="ROSE_GUARD" && u.moving && u.buds?.length>=2)) {
          const old=before.units.find(u=>u.id===unit.id);
          const enemies=before.units.filter(u=>u.side!==unit.side&&u.hp>0&&!u.hidden&&!u.airborne);
          const distance=(x,y)=>Math.min(...enemies.map(u=>Math.hypot(u.x-x,u.y-y)));
          const prior=distance(old.x,old.y);
          if(prior>32&&prior<43&&distance(unit.x,unit.y)<prior-.12) advancedWithBuds=true;
        }
      }
      duel.advance();
    }
  }
  assert.equal(normal.size,3);
  assert.equal(healed.size,3);
  assert.ok(budHit);
  assert.ok(giftedHit);
  assert.ok(advancedWithBuds);
});

test("ranged fighters circle in either direction while they already have an enemy in range", () => {
  const directions=[new Set(),new Set()];
  for(let seed=1;seed<=14 && directions.some(side=>side.size<2);seed++) {
    const duel=setup(seed);
    duel.start(0,0);
    for(let tick=0;tick<330;tick++) {
      const {units:before}=duel.state();
      duel.step(1/60,()=>{});
      for(const unit of duel.state().units) {
        if (!unit.moving || unit.role<2 || unit.role>4) continue;
        const old=before.find(fighter=>fighter.id===unit.id);
        const enemies=before.filter(fighter=>fighter.side!==unit.side && fighter.hp>0 && !fighter.hidden);
        const closest=enemies.sort((a,b)=>Math.hypot(old.x-a.x,old.y-a.y)-Math.hypot(old.x-b.x,old.y-b.y))[0];
        if (!closest) continue;
        const rx=closest.x-old.x, ry=closest.y-old.y, range=Math.hypot(rx,ry);
        const dx=unit.x-old.x, dy=unit.y-old.y, step=Math.hypot(dx,dy);
        if(range<73 || range>89 || step<.13) continue;
        const tangent=(rx*dy-ry*dx)/(range*step);
        if(Math.abs(tangent)>.90) directions[unit.side].add(Math.sign(tangent));
      }
    }
  }
  for(const side of directions) assert.deepEqual([...side].sort(),[-1,1]);
});

test("a ranged engineer runs past its pursuer and returns to open floor when cornered", () => {
  const duel = openingAt(382, 1);
  const dt = 1 / 30;
  const room = ({ x, y }) => Math.min(x - 15, 305 - x, y - 20, 146 - y);
  const range = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const trapped = new Map();
  let escaped = false;
  duel.start(0, 0);
  while (duel.state().phase === "FIGHT" && duel.state().time < 23 && !escaped) {
    const before = duel.state().units;
    duel.step(dt, () => {});
    const { units, time } = duel.state();
    for (const engineer of units.filter(unit => unit.identity === "ENGINEER" && unit.hp > 0)) {
      const pursuer = units.filter(unit => unit.side !== engineer.side && unit.hp > 0 && !unit.hidden)
        .sort((a, b) => range(engineer, a) - range(engineer, b))[0];
      const old = before.find(unit => unit.id === engineer.id);
      if (range(old, engineer) > 2.6 || time - trapped.get(engineer.id)?.time > 2.15) trapped.delete(engineer.id);
      if (!trapped.has(engineer.id) && pursuer?.identity === "MAGIC_GLOVE" && range(engineer, pursuer) < 23 &&
          room(engineer) < 10 && room(pursuer) > room(engineer) + 9) {
        trapped.set(engineer.id, { start: engineer, guard: pursuer, time });
      }
      const trap = trapped.get(engineer.id);
      if (!trap) continue;
      const { start, guard } = trap;
      const pastGuard = ((engineer.x - guard.x) * (guard.x - start.x) + (engineer.y - guard.y) * (guard.y - start.y)) /
        range(start, guard);
      escaped ||= engineer.moving && pastGuard > 9 && room(engineer) > 25;
    }
  }
  assert.ok(escaped);
});

test("fighters can keep walking outward through the closing poison and still take damage there", () => {
  const duel = setup(329);
  const exposure = ({ x, y }) => Math.max(Math.abs(x - 160) / 160, Math.abs(y - 82) / 65);
  let walkedIntoPoison = false;
  let poisonDamagedFighter = false;
  duel.start(0, 0);
  let before = duel.state();
  while (before.phase === "FIGHT" && before.time < 68 && !(walkedIntoPoison && poisonDamagedFighter)) {
    duel.step(1 / 30, (cue, x, y, tx, ty, life, talent, value) => {
      if (cue !== "RING_HIT") return;
      assert.ok(exposure({ x, y }) > 1 - duel.state().ring);
      assert.ok(value > 0);
      poisonDamagedFighter = true;
    });
    const after = duel.state();
    if (after.time > 49) walkedIntoPoison ||= after.units.some(unit => {
      if (!unit.moving || unit.hp <= 0 || unit.scrambled || exposure(unit) <= 1.025 - after.ring) return false;
      const old = before.units.find(previous => previous.id === unit.id);
      return old && exposure(unit) > exposure(old) + .004 && Math.hypot(unit.x - old.x, unit.y - old.y) < 6;
    });
    before = after;
  }
  assert.ok(poisonDamagedFighter, "the closing ring should keep damaging units outside");
  assert.ok(walkedIntoPoison, "walking AI should be able to move farther outside the closing ring");
});

test("the sniper can fire while cloaked, takes splash damage and reveals on its timer", () => {
  let firedWhileHidden = false;
  let hurtWhileHidden = false;
  let revealedOnTimer = false;
  for (const [seed, round] of [[1, 2], [8, 5], [4, 10], [13, 3], [4, 5], [7, 3]]) {
    const duel = openingAt(seed,round);
    const sniperIds = duel.state().units.filter(unit => unit.talent === "CLOAK").map(unit => unit.id);
    if (!sniperIds.length) continue;
    duel.start(0, 0);
    for (let tick = 0; tick < 153 && duel.state().phase === "FIGHT"; tick++) {
      const before = duel.state();
      duel.step(1/30, (cue, x, y, toX, toY, life, talent, value, side, actor) => {
        if (cue === "ARROW" && side === 0 && actor === 16 && before.time < 4.7) {
          firedWhileHidden ||= duel.state().units.some(unit =>
            sniperIds.includes(unit.id) && unit.x === x && unit.y === y && unit.hidden);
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
  const duel = setup(2);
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

test("a live fuse warns at the vehicle's feet and shatters the Frost Guard's shield before damaging its health", () => {
  let verified=false;
  for(const seed of [12]) {
    if(verified) break;
    const duel=setup(seed);
    for(let round=1;round<=10&&!verified;round++) {
      const units=duel.state().units;
      const frostMatch=units.some(u=>u.talent==="FUSE")&&units.some(u=>u.talent==="RIME_GUARD");
      duel.start(0,0);
      let victim;
      let shattered=false;
      const observe=(cue,x,y,tx,ty,life,talent,value,side,art,radius,id)=>{
        if(!frostMatch) return;
        if(cue==="ARM" && talent==="FUSE") {
          const state=duel.state();
          const car=state.units.find(u=>u.id===id);
          const warning=state.warnings.find(w=>w.actor===id && w.talent==="FUSE");
          assert.ok(car && warning);
          assert.deepEqual([warning.toX,warning.toY,warning.radius],[car.x,car.y,radius]);
        }
        if(cue==="BLAST") {
          victim=duel.state().units.find(u=>u.talent==="RIME_GUARD" && u.hp>0 && u.barrier>0 &&
            Math.hypot(u.x-x,u.y-y)<=radius);
          shattered=false;
        }
        if(!victim || x!==victim.x || y!==victim.y) return;
        if(cue==="SHIELD_BREAK" && talent==="FUSE") {
          const now=duel.state().units.find(u=>u.id===victim.id);
          assert.equal(now.barrier+now.blockCharges,0);
          assert.equal(now.hp,victim.hp);
          shattered=true;
        }
        if(cue==="HIT" && shattered) {
          const now=duel.state().units.find(u=>u.id===victim.id);
          assert.ok(Math.round((victim.hp-now.hp)*now.maxHp)>=65);
          verified=true;
          victim=undefined;
        }
      };
      for(let tick=0;tick<5100 && (tick%20!==0 || duel.state().phase==="FIGHT");tick++) duel.step(1/60,observe);
      duel.advance();
    }
  }
  assert.ok(verified);
});

test("magnetic rail fire warns on a wide line beyond the arena and can pierce multiple enemies", () => {
  let pierced=false;
  for(let seed=1;seed<=20&&!pierced;seed++) {
    const duel=setup(seed);
    for(let round=0;round<10&&!pierced;round++) {
      duel.start(0,0);
      const warnings=new Map();
      settle(duel,(cue,x,y,tx,ty,life,talent,value,side,art,radius)=>{
        if(talent!=="DUSK_SHOT") return;
        if(cue==="CAST") {
          const warning=duel.state().warnings.find(area=>area.talent===talent && area.x===x && area.y===y);
          assert.equal(warning?.shape,"LINE");
          assert.ok(warning.radius>=16);
          assert.ok(tx<0 || tx>320 || ty<0 || ty>156);
          warnings.set(`${x},${y}`,warning);
        }
        if(cue==="SIGNATURE") {
          const warning=warnings.get(`${x},${y}`);
          assert.ok(warning);
          assert.deepEqual([x,y,tx,ty,radius],[warning.x,warning.y,warning.toX,warning.toY,warning.radius]);
          pierced ||= value>1;
        }
      });
      duel.advance();
    }
  }
  assert.ok(pierced);
});

test("a fuse explosion pushes a surviving enemy away from the blast center", () => {
  const duel=setup(35);
  let pushed=false;
  duel.start(0,0);
  for(let tick=0;tick<5100&&!pushed&&(tick%20!==0||duel.state().phase==="FIGHT");tick++) {
    let blast;
    duel.step(1/60,(cue,x,y,tx,ty,life,talent,value,side,art,radius)=>{
      if(talent!=="FUSE") return;
      if(cue==="BLAST") blast={x,y,radius};
      if(cue!=="KNOCKBACK"||!blast||(x===tx&&y===ty)) return;
      const before=Math.hypot(x-blast.x,y-blast.y);
      const after=Math.hypot(tx-blast.x,ty-blast.y);
      assert.ok(before<=blast.radius && after>before);
      pushed=true;
    });
  }
  assert.ok(pushed);
});

test("Matrix Bulwark charges by attacking and releases three successively larger waves", () => {
  let complete=false;
  for(let seed=1;seed<=18&&!complete;seed++) {
    const duel=setup(seed);
    for(let round=0;round<10&&!complete;round++) {
      const matrices=duel.state().units.filter(u=>u.name==="矩阵壁垒");
      assert.ok(matrices.every(u=>u.charge==="ATTACK"&&u.talent==="MATRIX_WAVE"));
      duel.start(0,0);
      const waves=new Map();
      settle(duel,(cue,x,y,tx,ty,life,talent,stage,side,art,radius,id)=>{
        if(talent!=="MATRIX_WAVE") return;
        if(cue==="CAST") waves.set(id,[]);
        if(cue==="GROUND_IMPACT"){
          const sequence=waves.get(id);
          assert.ok(sequence);
          sequence.push(radius);
          if(sequence.length===3) {
            assert.ok(sequence[0]<sequence[1]&&sequence[1]<sequence[2]&&sequence[2]>=125);
            complete=true;
          }
        }
      });
      duel.advance();
    }
  }
  assert.ok(complete);
});

test("Titan channels four stationary orbital targets and gains follow-up melee strikes only in phase two", () => {
  let launched=false,followed=false;
  for(let seed=1;seed<=22&&!(launched&&followed);seed++) {
    const duel=setup(seed);
    for(let round=0;round<10&&!(launched&&followed);round++) {
      const titans=duel.state().units.filter(u=>u.name==="泰坦要塞");
      assert.ok(titans.every(u=>u.charge==="FLOW"));
      duel.start(0,0);
      const marks=new Map();
      settle(duel,(cue,x,y,tx,ty,life,talent,stage,side,art,radius,id)=>{
        if(cue==="CAST"&&talent==="ORBITAL_BOMB"){
          const points=duel.state().warnings.filter(a=>a.talent===talent&&a.actor===id);
          assert.equal(points.length,4);
          assert.equal(new Set(points.map(({toX,toY})=>`${toX},${toY}`)).size,4);
          assert.ok(life>=1);
          marks.set(id,points);
        }
        if(cue==="GROUND_IMPACT"&&talent==="ORBITAL_BOMB"){
          const point=marks.get(id)?.[stage];
          assert.ok(point);
          assert.deepEqual([x,y,radius],[point.toX,point.toY,point.radius]);
          launched=true;
        }
        if(cue==="COMBO"){
          assert.equal(duel.state().units.find(u=>u.id===id)?.form,2);
          followed=true;
        }
      });
      duel.advance();
    }
  }
  assert.ok(launched&&followed);
});

test("Solar High Priest casts an attack-charged fireball, sequences a cross, and ignites the arena on rebirth", () => {
  const seen=new Set();
  for(let seed=1;seed<=22&&seen.size<3;seed++) {
    const duel=setup(seed);
    for(let round=0;round<10&&seen.size<3;round++) {
      const priests=duel.state().units.filter(u=>u.name==="日蚀大祭司");
      assert.ok(priests.every(u=>u.charge==="ATTACK"));
      duel.start(0,0);
      const pillars=new Map();
      settle(duel,(cue,x,y,tx,ty,life,talent,value,side,art,radius,id)=>{
        if(cue==="SIGNATURE"&&talent==="SOLAR_FIREBALL"){
          assert.ok(radius>0);
          seen.add("fireball");
        }
        if(cue==="BOSS_SKILL"&&talent==="WILDFIRE") pillars.set(id,[]);
        if(cue==="GROUND_IMPACT"&&talent==="WILDFIRE"){
          assert.ok(!duel.state().hazards.some(zone=>zone.talent==="WILDFIRE"));
          const strikes=pillars.get(id);
          assert.ok(strikes);
          strikes.push([x,y,value]);
          if(value===4) {
            assert.equal(strikes[0][2],0);
            assert.ok(new Set(strikes.map(([x,y])=>`${x},${y}`)).size>=5);
            seen.add("pillars");
          }
        }
        if(cue==="CAST"&&talent==="SOLAR_WILDFIRE"){
          const state=duel.state();
          assert.ok(state.units.some(u=>u.name==="日蚀大祭司"&&u.form===2));
          assert.ok(state.hazards.some(zone=>zone.talent===talent&&zone.radius>=178&&zone.life>4));
          seen.add("wildfire");
        }
      });
      duel.advance();
    }
  }
  assert.deepEqual([...seen].sort(),["fireball","pillars","wildfire"]);
});

test("Blood Moon's charged rush follows its warned lane and launches an enemy it crosses", () => {
  let knocked=false;
  for(let seed=1;seed<=16&&!knocked;seed++) {
    const duel=setup(seed);
    for(let round=0;round<10&&!knocked;round++) {
      duel.start(0,0);
      const lanes=new Map();
      settle(duel,(cue,x,y,tx,ty,life,talent,value,side,art,radius,id)=>{
        if(talent!=="BLOOD_RAM") return;
        if(cue==="BOSS_SKILL") {
          const lane=duel.state().warnings.find(a=>a.actor===id&&a.talent===talent);
          assert.equal(lane.shape,"LINE");
          assert.ok(Math.hypot(lane.x-lane.toX,lane.y-lane.toY)>30);
          lanes.set(id,lane);
        }
        if(cue==="CHARGE_HIT") {
          const state=duel.state(),lane=lanes.get(id);
          const source=state.units.find(u=>u.id===id);
          assert.ok(source.rushing&&source.x!==lane.x);
          knocked ||= state.units.some(u=>u.side!==side&&u.knockedUp>0);
        }
      });
      duel.advance();
    }
  }
  assert.ok(knocked);
});

test("the stealth sniper banks passive charge until struck, then blinks and recloaks for two seconds", () => {
  let blinked=false, revealed=false;
  for(let seed=1;seed<=12&&!revealed;seed++) {
    const duel=setup(seed);
    for(let round=0;round<10&&!revealed;round++) {
      const snipers=duel.state().units.filter(u=>u.talent==="CLOAK");
      if(snipers.length) assert.ok(snipers.every(u=>u.charge==="FLOW"));
      duel.start(0,0);
      if(!snipers.length) {
        settle(duel);
        duel.advance();
        continue;
      }
      const starts=new Map();
      for(let tick=0;tick<2650 && duel.state().phase==="FIGHT";tick++) {
        const before=duel.state();
        duel.step(1/40,(cue,x,y,tx,ty,life,talent)=>{
          if(talent!=="CLOAK") return;
          if(cue==="EVADE") {
            assert.equal(life,2);
            assert.ok(Math.hypot(x-tx,y-ty)>=44);
            const hit=duel.state().units.find(u=>u.talent==="CLOAK" && u.x===tx && u.y===ty);
            assert.ok(hit && hit.hidden && hit.energy<.02);
            const prior=before.units.find(u=>u.id===hit.id);
            assert.ok(prior.energy>.98 && (hit.hp<prior.hp || hit.barrier<prior.barrier));
            starts.set(hit.id,duel.state().time);
            blinked=true;
          }
          if(cue==="REVEAL") {
            const unit=duel.state().units.find(u=>u.talent==="CLOAK" && u.x===x && u.y===y);
            const start=starts.get(unit?.id);
            if(start===undefined) return;
            assert.ok(Math.abs(duel.state().time-start-2)<.03);
            revealed=true;
            starts.delete(unit.id);
          }
        });
      }
      duel.advance();
    }
  }
  assert.ok(blinked && revealed);
});

test("blinking resets the stealth sniper's attack and empowers precisely its next shot", () => {
  let countered = false;
  let returnedToNormal = false;
  let landed = false;
  for (let seed = 1; seed <= 12 && !(returnedToNormal && landed); seed++) {
    const duel = setup(seed);
    for (let round = 0; round < 10 && !(returnedToNormal && landed); round++) {
      const opening = duel.state().units.filter(unit => unit.identity === "CLOAK");
      const ready = new Map();
      const spent = new Set();
      const inFlight = new Map();
      for (const unit of opening) assert.ok(unit.attackInterval >= 2);
      duel.start(0, 0);
      settle(duel, (cue, x, y, tx, ty, life, talent, value, side, art, radius, id) => {
        if (talent !== "CLOAK") return;
        if (cue === "EVADE") {
          const state = duel.state();
          assert.ok(state.units.find(unit => unit.id === id)?.sniperFollowup);
          ready.set(id, state.time);
          spent.delete(id);
        }
        if (cue === "REINFORCEMENT") {
          const flight = inFlight.get(id);
          const { time } = duel.state();
          assert.ok(flight && time >= flight.launch + flight.life - .001);
          landed = true;
          inFlight.delete(id);
        }
        if (cue !== "ARROW") return;
        if (ready.has(id)) {
          assert.equal(value, 1);
          const state = duel.state();
          assert.equal(state.units.find(unit => unit.id === id).sniperFollowup, false);
          countered ||= state.time - ready.get(id) < .45;
          ready.delete(id);
          spent.add(id);
          inFlight.set(id, { launch: state.time, life });
        } else {
          assert.equal(value, 0);
          returnedToNormal ||= spent.has(id) && countered;
        }
      });
      duel.advance();
    }
  }
  assert.ok(countered && landed && returnedToNormal);
});

test("wind swordsmen pursue ranged enemies and close a short gap during their basic attack", () => {
  const duel = setup(18);
  const opening = duel.state();
  const swordsmen = opening.units.filter(unit => unit.talent === "GALE");
  assert.ok(swordsmen.length > 0);
  const breed = opening.teams[1].roster.find(unit => unit.identity === "GALE");
  const windups = new Map();
  let firstTarget;
  let firstLunge;
  let maxStep = 0;
  duel.start(0, 0);
  for (let tick = 0; tick < 300 && !firstTarget; tick++) {
    const before = duel.state();
    duel.step(1 / 40, (cue, x, y, tx, ty, life, talent, value, side, art) => {
      if (cue === "SWING" && side === 1 && art === 9 && !firstTarget) {
        const { units } = duel.state();
        firstTarget = units.find(unit => unit.side === 0 && unit.x === tx && unit.y === ty);
        const swordsman = units.find(unit => unit.side === 1 && unit.art === 9 && unit.x === x && unit.y === y);
        const start = windups.get(swordsman.id);
        firstLunge = Math.hypot(start.x - tx, start.y - ty) - Math.hypot(x - tx, y - ty);
      }
    });
    for (const sword of duel.state().units.filter(unit => unit.talent === "GALE")) {
      const previous = before.units.find(unit => unit.id === sword.id);
      maxStep = Math.max(maxStep, Math.hypot(sword.x - previous.x, sword.y - previous.y));
      if (sword.windup > 0 && previous.windup <= 0) windups.set(sword.id, sword);
    }
  }
  assert.ok(maxStep < 3, `a swordsman jumped ${maxStep.toFixed(1)} units in one tick`);
  assert.ok(swordsmen.every(unit => unit.maxHp >= 64));
  assert.ok(breed.moveSpeed >= 65);
  assert.ok(firstTarget && [2, 3, 4].includes(firstTarget.role));
  assert.ok(firstLunge >= 6 && firstLunge <= 11, `expected a short forward lunge, got ${firstLunge}`);
});

test("wind swordsmen step out after a melee strike and close in to attack again", () => {
  const duel = setup(34);
  let exchange;
  let greatestRetreat = 0;
  let followUp = false;
  duel.start(0, 0);
  for (let tick = 0; tick < 400 && !followUp; tick++) {
    duel.step(1 / 40, (cue, x, y, tx, ty, life, talent, value, side, art) => {
      if (cue !== "SWING" || side !== 1 || art !== 9) return;
      const { time, units } = duel.state();
      const swordsman = units.find(unit => unit.talent === "GALE" && unit.x === x && unit.y === y);
      const target = units.find(unit => unit.side === 0 && unit.hp > 0 && unit.x === tx && unit.y === ty);
      if (exchange) {
        if (swordsman?.id === exchange.swordsman && target?.id === exchange.target) {
          followUp = Math.hypot(x - tx, y - ty) < exchange.distance + greatestRetreat - 4;
        }
        return;
      }
      exchange = {
        time,
        swordsman: swordsman.id,
        target: target.id,
        distance: Math.hypot(x - tx, y - ty)
      };
    });
    if (!exchange) continue;
    const state = duel.state();
    const sword = state.units.find(unit => unit.id === exchange.swordsman);
    const target = state.units.find(unit => unit.id === exchange.target);
    if (!sword || !target || state.time - exchange.time > 1.2) break;
    const distance = Math.hypot(sword.x - target.x, sword.y - target.y);
    greatestRetreat = Math.max(greatestRetreat, distance - exchange.distance);
  }
  assert.ok(greatestRetreat >= 7, "expected a clear retreat during attack cooldown");
  assert.ok(followUp, "expected a follow-up attack against the same melee opponent");
});

test("wind swordsmen charge by attacking and cut a small circle without silencing", () => {
  let cut=false;
  for(let seed=1;seed<=20&&!cut;seed++) {
    const duel=setup(seed);
    for(let round=0;round<10&&!cut;round++) {
      const swordsmen=duel.state().units.filter(u=>u.name==="疾风剑客");
      assert.ok(swordsmen.every(u=>u.charge==="ATTACK" && u.talent==="GALE"));
      duel.start(0,0);
      settle(duel,(cue,x,y,tx,ty,life,talent,value,side,actor,radius)=>{
        if(side!==1 || actor!==9) return;
        assert.notEqual(cue,"SILENCE");
        if(cue==="SIGNATURE" && talent==="GALE") {
          assert.equal(radius,28);
          assert.deepEqual([x,y],[tx,ty]);
          cut ||= value>0;
        }
      });
      duel.advance();
    }
  }
  assert.ok(cut);
});

test("the Dawn Judge telegraphs a fan and an airborne landing aimed at the largest enemy cluster", () => {
  let leapt=false, fanned=false;
  for(let seed=1;seed<=16&&!(leapt&&fanned);seed++) {
    const duel=setup(seed);
    for(let round=0;round<10&&!(leapt&&fanned);round++) {
      const judge=duel.state().units.find(u=>u.name==="破晓审判官");
      if (judge) assert.equal(judge.barrier,Math.round(judge.maxHp*.10));
      duel.start(0,0);
      let landing,fan;
      settle(duel,(cue,x,y,tx,ty,life,talent,value,side,art,radius)=>{
        if(!judge || side!==1 || art!==13) return;
        if(cue==="BOSS_SKILL" && talent==="DAWN_LEAP") {
          const state=duel.state();
          const boss=state.units.find(u=>u.id===judge.id);
          const enemies=state.units.filter(u=>u.side===0 && u.hp>0 && !u.hidden && !u.airborne);
          landing=state.warnings.find(a=>a.talent===talent);
          assert.ok(boss.airborne && boss.coreTalent===talent);
          assert.equal(landing.shape,"LEAP");
          assert.ok(radius>=50 && life>=1);
          const count=(x,y)=>enemies.filter(u=>Math.hypot(u.x-x,u.y-y)<=radius+.0001).length;
          assert.ok(enemies.every(u=>count(tx,ty)>=count(u.x,u.y)));
        }
        if(cue==="SIGNATURE" && talent==="DAWN_LEAP") {
          const boss=duel.state().units.find(u=>u.id===judge.id);
          assert.ok(landing && !boss.airborne && boss.coreProgress<.25);
          assert.deepEqual([boss.x,boss.y,tx,ty],[landing.toX,landing.toY,landing.toX,landing.toY]);
          leapt ||= value>0;
        }
        if(cue==="CAST" && talent==="EXECUTE") {
          fan=duel.state().warnings.find(a=>a.talent===talent);
          assert.equal(fan.shape,"FAN");
          assert.ok(fan.halfAngle>0 && fan.halfAngle<Math.PI/2);
        }
        if(cue==="SIGNATURE" && talent==="EXECUTE") {
          assert.ok(fan);
          assert.deepEqual([x,y,tx,ty],[fan.x,fan.y,fan.toX,fan.toY]);
          fanned ||= value>0;
        }
      });
      duel.advance();
    }
  }
  assert.ok(leapt && fanned);
});

test("the Dawn Judge gains no shield after a lethal Morning Verdict", () => {
  const duel=setup(27);
  let verified=false;
  for(let round=1;round<=10&&!verified;round++) {
    duel.start(0,0);
    for(let tick=0;tick<5100&&!verified&&(tick%20!==0||duel.state().phase==="FIGHT");tick++) {
      const before = round===10 ? duel.state().units : [];
      let enemyFell=false;
      duel.step(1/60,(cue,x,y,tx,ty,life,talent,value,side,art,radius,id)=>{
        if(round!==10) return;
        if(cue==="FALL" && side===0) enemyFell=true;
        if(enemyFell && cue==="SIGNATURE" && talent==="EXECUTE" && value>0 &&
            before.find(unit=>unit.id===id)?.barrier===0) {
          assert.equal(duel.state().units.find(u=>u.id===id).barrier,0);
          verified=true;
        }
      });
    }
    duel.advance();
  }
  assert.ok(verified);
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
        let lastImpact = prior;
        duel.step(1/40, (cue, x, y, toX, toY, duration, talent, value) => {
          if (talent !== "MISSILE_SALVO") {
            // Several attacks can resolve at the same coordinates in one simulation step.
            if (["HIT","CRIT","BLOCK","HEAL","BARRIER","SHIELD_BREAK"].includes(cue)) {
              const now = boss(duel.state());
              if (now.x === x && now.y === y) lastImpact = now;
            }
            return;
          }
          if (cue === "BOSS_SKILL") {
            const time = duel.state().time;
            assert.ok(time >= 8.5 - 1e-7 && time - started >= 13 - 1e-7);
            repeats ||= Number.isFinite(started);
            lastImpact = boss(duel.state());
            assert.equal(lastImpact.blockCharges, 3);
            started = time;
            missiles = 0;
          }
          if (cue === "MISSILE") {
            assert.ok(duel.state().time - started >= 1.23);
            if (++missiles === 9) volleys++;
          }
          if (cue === "BLOCK") {
            const now = boss(duel.state());
            assert.ok(value > 0 && now.blockCharges === lastImpact.blockCharges - 1);
            assert.equal(now.hp, lastImpact.hp);
            assert.equal(now.barrier, lastImpact.barrier);
            lastImpact = now;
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
  for (const seed of [1, 2, 6, 27]) {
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
        const drones = state.units.filter(unit => unit.art === 18 && unit.summoned && unit.hp > 0);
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

function earnSeals(arena = "COURTYARD",seed=1,rounds=5) {
  const probe = openChallenge(seed, arena);
  const duel = openChallenge(seed, arena);
  assert.equal(duel.state().seals, 0);
  assert.equal(duel.buy("AIRSTRIKE"), false);
  const rewards = [1,2,4,8,16,32,64,64,64,64];
  let total=0;
  for (let round = 1; round <= rounds; round++) {
    probe.start(0, 0);
    const { winner } = settle(probe);
    assert.ok(winner >= 0);
    probe.advance();
    duel.start(winner, 0);
    assert.equal(duel.buy("AIRSTRIKE"), false);
    total+=rewards[round-1];
    const result=settle(duel);
    assert.equal(result.seals, total);
    assert.equal(result.sealsEarned,rewards[round-1]);
    duel.advance();
    assert.equal(duel.state().sealsEarned,0);
  }
  return duel;
}

test("consecutive wins double the seal reward up to 64 per round", () => {
  earnSeals("COURTYARD",1,8);
});

test("correct picks award seals and a five-seal purchase stores an item until manually used", () => {
  const duel = earnSeals("COURTYARD",3);
  assert.equal(duel.buy("UNKNOWN"), false);
  assert.equal(duel.buy("AIRSTRIKE"), true);
  assert.equal(duel.state().seals, 26);
  assert.deepEqual(duel.state().items, ["AIRSTRIKE"]);
  assert.equal(duel.useItem(0),false);
  duel.reset("COURTYARD");
  assert.deepEqual(duel.state().items, ["AIRSTRIKE"]);
  assert.ok(duel.start(0, 0));
  for (let tick=0;tick<36;tick++) duel.step(1/30,()=>{});
  assert.equal(duel.state().support,undefined);
  assert.equal(duel.useItem(1),false);
  assert.equal(duel.useItem(0),true);
  assert.deepEqual(duel.state().items, []);
  const impacts = [];
  const warned = new Set();
  for (let tick=0; tick<260; tick++) {
    duel.step(1/30,(cue,x,y,tx,ty,life,talent,value,side)=>{
      if (cue==="MINE_BLAST") {
        assert.equal(side,-1);
        assert.ok(warned.has(`${x},${y}`));
        impacts.push({x,time:duel.state().support.time});
      }
    });
    const { support } = duel.state();
    for (const bomb of support?.bombs ?? []) warned.add(`${bomb.x},${bomb.y}`);
  }
  assert.equal(impacts.length,18);
  const inCenter=({x})=>x>=80 && x<=240;
  assert.ok(impacts.filter(inCenter).length>12,"some flights prefer the center even with open flanks");
  assert.ok(impacts.some(({x})=>x<80) && impacts.some(({x})=>x>240),"either flank can still be bombed");
  for (let wave=0;wave<3;wave++) {
    const group=impacts.slice(wave*6,wave*6+6);
    assert.ok(group.filter(inCenter).length>=4);
    assert.ok(group.at(-1).time-group[0].time<1);
    if (wave) assert.ok(group[0].time-impacts[wave*6-1].time>1);
  }
  assert.equal(duel.state().support,undefined);
  const { seals } = settle(duel);
  duel.advance();
  duel.reset("COURTYARD");
  assert.equal(duel.state().seals, seals);
});

test("the spotlight sweeps across the arena, marks units in its radius, and expires after thirty seconds", () => {
  const duel = earnSeals("FOG",4);
  assert.equal(duel.buy("SPOTLIGHT"),true);
  assert.ok(duel.start(0,0));
  assert.equal(duel.useItem(0),true);
  const first = duel.state().support;
  let lit = false;
  let fastest=0,minX=first.x,maxX=first.x;
  let previous=first;
  for (let tick=0; tick<897; tick++) {
    duel.step(1/30,()=>{});
    const { support, units } = duel.state();
    assert.equal(support.radius,49);
    fastest=Math.max(fastest,Math.hypot(support.x-previous.x,support.y-previous.y)*30);
    minX=Math.min(minX,support.x);
    maxX=Math.max(maxX,support.x);
    previous=support;
    for (const unit of units.filter(unit=>unit.hp>0)) {
      assert.equal(Boolean(unit.spotlit),Math.hypot(unit.x-support.x,unit.y-support.y)<=support.radius);
      if (unit.spotlit) assert.equal(unit.hidden,false);
      lit ||= Boolean(unit.spotlit);
    }
  }
  assert.ok(lit && maxX-minX>160 && fastest>55);
  for(let tick=0;tick<7;tick++) duel.step(1/30,()=>{});
  assert.equal(duel.state().support,undefined);
});

test("life mist heals injured units from both sides up to fifteen per pulse and lasts seven seconds", () => {
  const duel = earnSeals();
  assert.equal(duel.buy("LIFE_MIST"),true);
  assert.ok(duel.start(0,0));
  assert.equal(duel.useItem(0),true);
  const healedSides = new Set();
  let fullPulse=false;
  for(let tick=0;tick<239;tick++) {
    duel.step(1/30,(cue,x,y,tx,ty,life,talent,value,side)=>{
      if (cue!=="HEAL" || talent!=="MENDER" || x!==tx || y!==ty) return;
      const { time } = duel.state();
      assert.ok(Math.abs(time-Math.round(time))<.035 && time<7.035);
      assert.ok(value>0 && value<=15);
      fullPulse ||= value===15;
      healedSides.add(side);
    });
    if(tick<207) assert.equal(duel.state().support?.item,"LIFE_MIST");
  }
  assert.deepEqual(healedSides,new Set([0,1]));
  assert.ok(fullPulse);
  assert.equal(duel.state().support,undefined);
});

test("ALL IN unlocks in round three after two opening wins and stays available after use", () => {
  const seed = 1;
  const probe = setup(seed);
  const duel = setup(seed);
  for (let round = 1; round <= 3; round++) {
    assert.ok(probe.start(0, 0));
    const { winner } = settle(probe);
    assert.ok(winner >= 0);
    probe.advance();
    assert.equal(duel.state().allIn, round === 3);
    if (round < 3) assert.equal(duel.start(winner, 3), false);
    assert.equal(duel.start(winner, round === 3 ? 3 : 0), true);
    assert.equal(settle(duel).winner, winner);
    duel.advance();
  }
  assert.equal(duel.state().round, 4);
  assert.equal(duel.state().allIn, true);
  assert.equal(duel.start(0, 3), true);
});

test("ALL IN opens by round four without wins and ends the challenge on a loss", () => {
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
    assert.equal(duel.state().allIn, false);
    assert.equal(duel.start(1 - winner, 0), true);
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
  const duel = setup(19);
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
  const duel = setup(1);
  let verified = false;
  for (let round = 1; round <= 10 && !verified; round++) {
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
      const move = [unit.salvo,unit.leap,unit.technique].find(move=>move?.talent===cast.talent);
      const opener = move?.initial ?? unit.initial;
      assert.ok(cast.talent===unit.extra || move);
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
        if (cue === "CAST") assert.ok(!basic[side].has(actor));
      });
      for (const unit of result.units.filter(unit => basic[unit.side].has(unit.art))) {
        assert.equal(unit.energy, 0);
      }
      duel.advance();
    }
  }
  for (const [side, roster] of regulars.entries()) {
    const units = [...roster.values()];
    const basic = units.filter(unit => unit.charge === "NONE");
    assert.equal(units.length, 12);
    assert.equal(basic.length, side === 0 ? 6 : 7);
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
  let largeFrostGroup = false;
  let chainJump = false;
  let bulkheadBlock = false;
  let bulkheadRecipients = false;
  const areaSizes = new Map();
  const healingEffects = new Set();
  let poisonField = false;
  for (const seed of [...Array.from({length:24},(_,index)=>index+1),47,58,59,62]) {
    const duel = setup(seed);
    for (let round = 0; round < 10; round++) {
      const draft = duel.state().teams.map(({ roster }, side) => {
        assert.ok(roster.length <= 3);
        largeFrostGroup ||= roster.some(unit => unit.identity === "RIME_GUARD" && unit.count >= 3);
        for (const unit of roster) units[side].add(unit.name);
        return { count: roster.reduce((sum, unit) => sum + unit.count, 0), roster };
      });
      swarmMatch ||= draft.some(({ count, roster }) => count >= 13 && roster.every(unit => unit.tier === 0)) &&
        draft.some(({ count, roster }) => count <= 6 && roster.every(unit => unit.tier === 1));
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
        if (cue === "CAST" && talent === "MENDER") skills.add(talent);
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
  assert.deepEqual(units.map(side => side.size), [24, 24]);
  assert.equal(new Set([...units[0], ...units[1]]).size, 47);
  assert.ok(swarmMatch);
  assert.ok(largeFrostGroup, "later budgets can buy more than two Frost Guards");
  assert.ok(skills.has("NIGHTFALL"), "Shadow Walk must trigger a hit effect after its dash");
  assert.ok(skills.has("BLOODAXE"), "Blood Charge must trigger a cleave effect after its dash");
  assert.equal(skills.size, 29);
  assert.equal(secondary.size, 14);
  for (const talent of ["MISSILE_SALVO","BULWARK","QUAKE","WILDFIRE","BLOOD_RAM"]) assert.ok(secondary.has(talent));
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

test("centaur arrowhead stops at the first contact and its trail stays inside the lane",()=>{
  const xs=[];
  const ctx={beginPath(){},closePath(){},moveTo(x){xs.push(x)},lineTo(x){xs.push(x)},fill(){},stroke(){}};
  for(const reduced of [false,true]){
    const fx=makeThreatEffects(ctx,()=>reduced);
    for(const span of [4,120]){
      xs.length=0;
      fx.fanArrow(span,.4);
      assert.equal(Math.max(...xs),span);
      assert.ok(Math.min(...xs)>=0);
    }
  }
});

test("battlefield meters keep the same width when allies converge and disperse",()=>{
  const bars=[{x:42,y:60,height:3},{x:42,y:60,height:3},{x:43,y:68,height:4,boss:true},
    {x:200,y:60,height:3},{x:265,y:60,height:3,summoned:true}];
  layoutMeters(bars);
  assert.deepEqual(bars.map(b=>b.width),[19,19,25,19,9]);
  assert.ok(Math.abs(bars[0].offset-bars[1].offset)>=3);
  assert.equal(bars[3].offset,0);
  bars[0].x=110;
  layoutMeters(bars);
  assert.deepEqual(bars.map(b=>b.width),[19,19,25,19,9]);
  assert.equal(bars[0].offset,0);
});

test("cover silhouettes exclude concealed, dead, segmented and marching units",()=>{
  const knight={hp:100};
  assert.ok(canShowSilhouette(knight,null));
  for(const change of [{hp:0},{hidden:true},{phaseOut:true},{segment:1}])
    assert.equal(canShowSilhouette({...knight,...change},null),false);
  assert.equal(canShowSilhouette(knight,{out:true}),false);
});

test("bottom edge does not clip the energy meter",()=>{
  const bar={x:160,y:150,height:5};
  layoutMeters([bar]);
  assert.ok(bar.y+bar.offset+3+bar.height<=156);
});
