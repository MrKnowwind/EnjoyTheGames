import {grounding,prepareGrounding,registerReflection,edgeLight} from './grounding.mjs?v=1.4.0-clock';
import {packPose,packModel,packLayers,packAttached,packAura,vineWrap} from './pack-art.mjs?v=1.4.0'
import {bloodFx,battleStatus, mount as mountSix,pose as sixPose,handlesCue as sixCue,effect as sixEffect,paintTail,spinePath,chill,coldStatus,bossPose,bossEffect,challenge,fuelFire,sweepAngle} from './six.mjs?v=1.3.11';
import {galeCut} from './stormfront.mjs?v=1.2.2';
import {induction, shine, ribbon, socket, spellLight, follow, matchImpact, floorLight, drawNode, nodeLink, ports, mend, budOffset, isBeast, isWild, machinePose, isMachine, hasRobe, batchPose, customFall, frameCity, edge, venomMist, stride, trail, night, sky, flight, balance, stance, echo, detail, eventLight, region, air, foreground, prism, tenth} from './visuals.mjs?v=1.2.4';
import {effectDuration, floorY, impactMaterial, makeCombatEffects} from './combat-effects.mjs?v=1.4.0-atlas';
import {measureSprite, spriteMotion} from './sprite-motion.mjs?v=1.3.11';
import {makeWardEffects} from './ward-effects.mjs?v=1.4.0-bands';
import {makeThreatEffects} from './threat-effects.mjs?v=1.3.12-rings';
import {makeSolarEffects} from './solar-effects.mjs?v=1.0.2';
import {makeReinforcementEffects} from './reinforcement-effects.mjs?v=1.2.4';
import {makeFogSight, paintBattlefieldGround, paintCover, paintWeatherGround, paintWeatherSky} from './battlefield.mjs?v=1.4.0-clock';
import {paintSupportGround, paintSupportSky} from './support-effects.mjs?v=1.4.0-bonus';
import {makeReserveEffects, reserveCue} from './reserve-effects.mjs?v=1.2.4';
import {makeWardenEffects} from './warden-effects.mjs?v=1.3.12-rings';
import {paintChest,paintChestLoot,paintPickup,paintSupplyBurst,paintSupplyBoost} from './treasure-effects.mjs?v=1.3.11-emporium';

const palette = [
  ['#26385d','#428ca1','#79f3fc','#e2fcff'], ['#342b58','#874fba','#e4a9ff','#fff0ca'],
];
const healthBarWidth=19;
const healthPerSegment=60;

export function healthSegments(maxHp,boss=false,width=boss?25:healthBarWidth) {
  const count=Math.ceil(maxHp/healthPerSegment);
  const gap=count>1?Math.min(1,(width*.38)/(count-1)):0;
  const pixelsPerHp=(width-gap*(count-1))/maxHp;
  return Array.from({length:count},(_,index)=>{
    const start=index*healthPerSegment;
    const max=Math.min(healthPerSegment,maxHp-start);
    return {start,maxHp:max,x:start*pixelsPerHp+index*gap,width:max*pixelsPerHp};
  });
}
export function strongestLight(lights,x,y) {
  let best=null;
  for(const light of lights){
    const dx=light.x-x,dy=light.y-y;
    if(Math.abs(dx)>=light.radius||Math.abs(dy)>=light.radius) continue;
    const power=light.power*(1-Math.hypot(dx,dy)/light.radius);
    if(power>(best?.power??0)) best={dx,dy,power,color:light.color};
  }
  return best;
}

export function hitTint(unit,reduced=false) {
  if(reduced || unit.hp<=0 || unit.hidden || unit.phaseOut || unit.blocked || !unit.hit) return 0;
  const t=Math.max(0,Math.min(1,(unit.hit-.04)/.07));
  return .43*t*t*(3-2*t);
}

export function canShowSilhouette(unit,march) {
  return unit.hp>0 && !unit.hidden && !unit.phaseOut && !unit.segment && !march;
}

// Keep a fixed health scale. Only move the track a few pixels to avoid overlap.
export function layoutMeters(meters) {
  for (let i=0;i<meters.length;i++) {
    const bar=meters[i];
    bar.width=bar.boss?25:bar.unit?.identity==='WOLF'?10:bar.summoned?9:healthBarWidth;
    bar.offset=Math.min(0,156-bar.height-bar.y-3);
    for (const dy of [0,1,-1,2,-2,3,-3,4]) {
      const top=bar.y+3+dy;
      if (top+bar.height>156) continue;
      let free=true;
      for(let j=0;j<i;j++) {
        const prev=meters[j],otherTop=prev.y+3+prev.offset;
        if (Math.abs(prev.x-bar.x)<(prev.width+bar.width)/2+1 &&
            top<otherTop+prev.height+.5 && otherTop<top+bar.height+.5) {
          free=false;
          break;
        }
      }
      if (free) {bar.offset=dy;break}
    }
  }
}

const tech = new Set(['FROST','ASH_WHEEL','QUAKE','VOLLEY','MENDER','DUSK_SHOT','BULWARK','RAGE']);
const bosses = new Set(['QUAKE','VOLLEY','WILDFIRE','NIGHTFALL','BULWARK','RAGE','BLOODAXE','EXECUTE','DAWN_LEAP']);
const castLabels = {REBIRTH:'二阶段',DEATHRATTLE:'亡语',RAGE:'狂暴',BOSS_SKILL:'首领技',ARM:'启动',EVADE:'闪避',
  SPIDER_ARM:'启动',MORTAR_AIM:'锁定'};
const bossMotion={
  ANCHOR:[-1,4,.13,.97], SCAN:[-2,-1,-.06,1.03], BULKHEAD:[0,1,-.10,1.07],
  OVERLOAD:[-2,-3,-.13,1.06], PYRE:[1,-4,-.08,1.03], SHROUD:[3,-3,.17,.92],
  BLOOD_MOON:[-3,1,.15,1.06], DAWN:[0,-3,-.13,1.02], MISSILE_SALVO:[-2,-2,-.09,1.04],
  DAWN_LEAP:[1,4,.12,1.08], EXECUTE:[3,1,.12,1.01],
  DUSK_SHOT:[-3,-1,-.08,1.04],
  MATRIX_WAVE:[-1,3,.10,1.04], ORBITAL_BOMB:[-2,-2,-.07,1.04], QUAKE:[-1,4,.12,1.07],
  WILDFIRE:[1,-3,-.12,1.04], BLOOD_RAM:[3,2,.20,1.06], TITAN_COMBO:[2,2,.13,1.05],
};
const clamp01 = value => Math.min(1,Math.max(0,value));
const easeOut = value => 1-(1-value)**3;
const CELL = 88;
const ANCHOR_X = 42;
const ANCHOR_Y = 78;
const makeCanvas = (width, height) => Object.assign(document.createElement('canvas'), {width,height});
// Visible height above the feet by coat ID, including unused slots.
const towerHeight=38, orbHeight=towerHeight*.91;
const characterHeights=[
  [25,18,24,25,42,39,24,18,22,20.5,24,25,41,39,25.5,24,24.5,31,13.5,25,28,24,24,27,32,17,14,28,32,24,16,towerHeight,19,21,26,20],
  [24,21.5,25,24,44,41,24,20,21.5,21,27,22,41,44,27.5,31,24,25,0,28,19,26,13,32,26,0,29,23,28,30,26,17,31,36,37],
];
characterHeights[0][36]=26;characterHeights[0][37]=24;
characterHeights[1][36]=29;characterHeights[1][37]=19;characterHeights[1][38]=13;
const completedMotion=new Set(['ARROW','RUNE','MISSILE','WINDUP','BOSS_SKILL','ARM']);
const animationCells=new Map([[44,[0,0,4]],[45,[1,0,4]],[47,[2,0,4]],[39,[3,0,2]],[40,[3,2,1]]]);
const heavyReinforcementHits=new Set(['GRIFFIN','GARGOYLE','DEVOUR','BUCKSHOT']);
const reinforcementCasts=new Set(['ENGINEER','LASER_BLADE','EXOSUIT','VOID_JELLY']);
const eventAttackPose=(side,art)=>art>=19||side===0&&art===17;

function footing(frame) {
  const data=frame.getContext('2d').getImageData(0,0,CELL,CELL).data;
  registerReflection(frame,data);
  const columns=new Uint8Array(CELL);
  let count=0;
  for(let y=ANCHOR_Y-8;y<ANCHOR_Y;y++) {
    for(let x=0;x<CELL;x++) {
      if(data[(y*CELL+x)*4+3]===0) continue;
      columns[x]++;
      count++;
    }
  }
  if(!count) return ANCHOR_X;
  let total=0;
  for(let x=0;x<CELL;x++) {
    total+=columns[x];
    if(total>=count/2) return x;
  }
  return ANCHOR_X;
}

function spriteCell(source,column,row) {
  const frame=makeCanvas(CELL,CELL);
  frame.getContext('2d',{willReadFrequently:true}).drawImage(source,column*CELL,row*CELL,CELL,CELL,0,0,CELL,CELL);
  return frame;
}

export function loadSprites(atlas,specialists,reinforcements,motionAtlas,beacon,swordAtlas,reserveAtlas,reserveMotion,rabbitIdle,frontier,magneticNode,beastSheet,sixSheet) {
  mountSix(sixSheet);
  const swordFrames=new Map();
  if (swordAtlas) {
    swordFrames.set(41,Array.from({length:4},(_,index)=>spriteCell(swordAtlas,index,0)));
    swordFrames.set(27,Array.from({length:6},(_,index)=>spriteCell(swordAtlas,index%3,1+Math.floor(index/3))));
  }
  const fighters = Array.from({length:frontier?62:reserveAtlas?56:reinforcements?50:37},(_,i) => {
    const source=i<28?atlas:i<37?specialists:i<50?reinforcements:i<56?reserveAtlas:frontier;
    const columns=i<28?8:i<37||i>=50?3:5;
    const keys = (i<28?[i*2,i*2+1]:[i-(i<37?28:i<50?37:i<56?50:56)])
      .map(index=>spriteCell(source,index%columns,Math.floor(index/columns)));
    if(i===56||i===59||i===60) keys.push(spriteCell(frontier,i===56?0:i-58,2));
    if(i===19){keys[0]=prism();keys[1]=prism('fire',18)}
    const [ready] = keys;
    const compose = (x,y,angle) => {
      const frame = makeCanvas(CELL,CELL);
      const ctx = frame.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.translate(ANCHOR_X+x,ANCHOR_Y-4+y);
      ctx.rotate(angle*Math.PI/180);
      ctx.drawImage(ready,-ANCHOR_X,-ANCHOR_Y+4);
      return frame;
    };
    const motion=spriteMotion(ready,i);
    const [row,column,count]=animationCells.get(i)??[];
    const actionFrames=motionAtlas&&count&&motionAtlas.height>=(row+1)*CELL?
      Array.from({length:count},(_,frame)=>spriteCell(motionAtlas,column+frame,row)):null;
    const reserveFrames=i>=50&&i<56&&reserveMotion?
      Array.from({length:3},(_,frame)=>spriteCell(reserveMotion,frame,i-50)):null;
    const impact=keys[1]??motion.strikes?.[2]??ready;
    const registration=motion.flying||motion.strikes?0:Math.max(-8,Math.min(8,footing(ready)-footing(impact)));
    return {ready,impact,registration,actionFrames,reserveFrames,sword:swordFrames.get(i),idle:compose(0,-1,0),...motion,bounds:measureSprite(ready),
      windup:motion.strikes?.[0]??compose(-2,1,-4),charge:motion.strikes?.[0]??compose(-5,2,-8),
      recover:motion.strikes?.[3]??compose(1,0,3)};
  });
  const recruits=[['AQUA','HAWK','WORM','LINK'],['LANCE','YETI','BAMBOO']].map(row=>row.map(identity=>{
    const ready=sixPose({identity,hp:1});
    return {ready,idle:ready,impact:ready,registration:0,bounds:measureSprite(ready),walk:[ready],gait:1};
  }));
  const lookup = (side, art) => {
    if(art>=36)return packModel(side,art);if(art>=32)return recruits[side][art-32];
    if (art>=29) return fighters[56+side*3+art-29];
    if (art>=26) return fighters[50+side*3+art-26];
    if (art===25) return fighters[49];
    if (art>=19) return fighters[37+side*6+art-19];
    if (art===18) return fighters[36];
    if (art>=14) return fighters[28+side*4+art-14];
    if (art<6) return fighters[side*6+art];
    if (art===6) return fighters[12+side];
    return fighters[14+side*7+art-7];
  };
  if(beastSheet) for(const art of [21,22]) lookup(1,art).beastSheet=beastSheet;
  if (rabbitIdle) lookup(1,22).still=rabbitIdle;
  const portrait = (side, art, mirrored=false) => {
    const icon = makeCanvas(CELL,CELL);
    icon.setAttribute('aria-hidden','true');
    const ctx=icon.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    if(mirrored){ctx.translate(CELL,0);ctx.scale(-1,1);}
    const pose=lookup(side,art);
    ctx.drawImage(pose.still??pose.ready,0,0);
    return icon;
  };
  return {lookup, portrait, beacon, magneticNode};
}
export function reservePose(unit,pose,stage,reduced) {
  const frames=pose.reserveFrames;
  if (!frames) return null;
  const active=unit.recruitPose;
  switch (unit.identity) {
    case 'SPIDER':
      if (unit.spiderFuse>0) return frames[unit.spiderFuse>.28?1:2];
      if (!reduced && unit.moving && Math.floor(unit.distanceWalked*.6)%2===0) return frames[0];
      break;
    case 'MORTAR':
      if (active==='MORTAR') return frames[0];
      if (stage?.kind==='MORTAR_SHELL') return frames[stage.age<.135?1:2];
      return pose.ready;
    case 'SHREDDER':
      if (stage?.kind==='SHREDDER_VOLLEY' && stage.age<.22) return frames[stage.age<.115?1:2];
      if (active==='SHREDDER') return frames[0];
      break;
    case 'GOLEM':
      if (active==='BOULDER') return frames[0];
      if (stage?.kind==='BOULDER_THROW') return frames[1];
      if (stage?.kind==='SWING' || unit.windup>0 && unit.windup<.085) return frames[2];
      break;
    case 'STORM':
      if (active==='TORNADO') return frames[0];
      if (active==='LIGHTNING') return frames[1];
      if (active==='WIND') return frames[2];
      if (stage?.kind==='TORNADO' || stage?.kind==='STORM_BOLT' || stage?.kind==='WIND_PULL') {
        return frames[stage.kind==='TORNADO'?0:stage.kind==='STORM_BOLT'?1:2];
      }
      break;
    case 'BLOOD_SWORD':
      if (active==='SHEATHE') return frames[0];
      if (stage?.kind==='BLOOD_CUT') return frames[1];
      if (stage?.kind==='SWING' || unit.windup>0 && unit.windup<.085) return frames[2];
      break;
  }
  return null;
}

function actionFrame(unit,pose,stage,bossStage,time,reduced) {
  const recruit=reservePose(unit,pose,stage,reduced);
  if (recruit) return recruit;
  if (unit.identity==='LASER_BLADE' && pose.sword) {
    const [raise,swing,follow,recenter]=pose.sword;
    if (unit.windup>0 || stage?.kind==='CAST') return raise;
    if (stage?.kind==='SWING') return reduced?follow:stage.age<.07?swing:stage.age<.16?follow:recenter;
    if (unit.recover>.05) return recenter;
  }
  if (unit.identity==='EXECUTE' && pose.sword) {
    const [raise,sweep,oath,crouch,leap,land]=pose.sword;
    if (unit.chargePose==='DAWN_LEAP') return unit.swordProgress<.10?crouch:leap;
    if (unit.chargePose==='EXECUTE') return unit.swordProgress<.20?pose.ready:raise;
    if (bossStage?.talent==='DAWN_LEAP') return bossStage.age<.27?land:pose.ready;
    if (bossStage?.talent==='EXECUTE') return bossStage.age<.18?sweep:pose.ready;
    if (bossStage?.talent==='DAWN') return oath;
  }
  const frames=pose.actionFrames;
  if (frames && unit.identity==='ENGINEER' && !unit.moving) {
    return unit.chargePose==='ENGINEER' || stage?.talent==='ENGINEER'?frames[1]:frames[0];
  }
  if (frames && unit.rolling) {
    const progress=unit.rollProgress;
    return progress<.16?pose.charge:progress>.86?pose.recover:frames[0];
  }
  if (frames && unit.identity==='MAGIC_GLOVE') {
    if (unit.grip) {
      const phase=unit.grip.progress;
      return frames[phase<.16||phase>.86?2:3];
    }
    if (stage?.talent==='MAGIC_GLOVE') return stage.age<.1?frames[2]:pose.ready;
    if (unit.windup>0) return frames[0];
    if (unit.recover>.1) return frames[1];
  }
  if (frames && unit.identity==='GRIFFIN') {
    if (unit.flightStage==='RISE') return frames[unit.flightHeight<.18?0:1];
    if (unit.flightStage==='DIVE') return frames[2];
    if (stage?.talent==='GRIFFIN') return frames[stage.age<.17?3:0];
    if (unit.windup>0) return frames[0];
    if (unit.recover>.10) return frames[3];
  }
  if (frames && unit.identity==='DEVOUR') {
    if (unit.chargePose==='DEVOUR') return frames[1];
    if (stage?.talent==='DEVOUR') return frames[stage.age<.19?2:3];
    if (unit.digesting>0) return frames[reduced?3:Math.floor(time*4.5)%3===0?2:3];
    if (unit.chargePose==='VINE') return frames[0];
    if (stage?.talent==='VINE') return frames[2];
  }
  if (pose.strikes && eventAttackPose(unit.side,unit.art) && stage) {
    const age=stage.age;
    return age<.058?pose.strikes[1]:age<.12?pose.strikes[2]:pose.strikes[3];
  }
  return null;
}

export function makeArena(canvas, sprites, reducedMotion, wardenSheet, chestSheet, pickupSheets, cruiser, plates=new Map()) {
  const ctx = canvas.getContext('2d',{alpha:false});
  ctx.imageSmoothingEnabled = false;
  const visuals=makeCombatEffects(ctx,reducedMotion);
  const wards=makeWardEffects(ctx,()=>reducedMotion.matches);
  const threats=makeThreatEffects(ctx,()=>reducedMotion.matches);
  const solar=makeSolarEffects(ctx,()=>reducedMotion.matches);
  const reserve=makeReserveEffects(ctx,()=>reducedMotion.matches);
  const warden=makeWardenEffects(ctx,wardenSheet,healthSegments);
  const reinforcements=makeReinforcementEffects(ctx,()=>reducedMotion.matches,sprites.beacon);
  const paintFogSight=makeFogSight(ctx);
  const lastDescent=new Map();
  const terrain = document.createElement('canvas');
  terrain.width = canvas.width;
  terrain.height = canvas.height;
  const flat = terrain.getContext('2d');
  flat.imageSmoothingEnabled=false;
  let terrainName;
  let eclipsed=false,ambient;
  // Split eclipse lighting between scenery and a shared dusk wash below the HUD.
  const dusk=ctx.createLinearGradient(0,0,0,156);
  dusk.addColorStop(0,'#2c145661');
  dusk.addColorStop(.48,'#35195155');
  dusk.addColorStop(1,'#18174643');
  // Composite before fighters, so eclipse and haze never darken status UI.
  function ambientLight(name,dark) {
    const shade=ctx.createLinearGradient(0,0,0,156);
    if (dark) {
      shade.addColorStop(0,'#230d547e');
      shade.addColorStop(.42,'#32184c49');
      shade.addColorStop(1,'#1613383b');
    } else {
      shade.addColorStop(0,name==='COURTYARD'?'#18243e72':'#17213a33');
      shade.addColorStop(.31,name==='COURTYARD'?'#16223a57':'#14193218');
      shade.addColorStop(.55,'#10192e19');
      shade.addColorStop(1,'#0d102436');
    }
    return shade;
  }
  function prepareTerrain(name,dark) {
    if (terrainName===name && eclipsed===dark) return;
    eclipsed=dark;
    ambient=ambientLight(name,dark);
    terrainName=name;
    const plate=plates.get(name+Number(dark));
    if(plate) flat.drawImage(plate,0,0);
    else if(name!=='COURTYARD') region(flat,name,dark);
    if (name==='COURTYARD') {
      if(!plate) night(flat,dark);
      flat.fillStyle='#10132610';
      flat.fillRect(0,0,canvas.width,canvas.height);
    }
  }
  const effects=[],arrivals=[];
  const lights=[],glows=new Map();
  // Rewriting a canvas just drawn to the battlefield can force a synchronous flush.
  // Reuse separate buffers within a frame. Wrapping bounds memory, not light count.
  const lightBuffers=[];
  let nextLightBuffer=0;
  function gatherLights(zones) {
    nextLightBuffer=0;
    lights.length=0;
    if(reducedMotion.matches) return;
    for(const fx of effects){
      const {kind,x,y,age,duration}=fx;
      if(kind==='BLAST'||kind==='MINE_BLAST'||kind==='MORTAR_BURST'){
        lights.push({x,y,color:'#ff9c42',radius:46,power:.48*(1-age/duration)**2});
      }else if(kind==='LIGHTNING'||kind==='STORM_BOLT'){
        lights.push({x,y,color:'#c4dbff',radius:38,power:.5*(1-age/duration)**2});
      }else if(kind==='RAY'){
        lights.push({x:fx.toX,y:fx.toY,color:'#64e2ff',radius:34,power:.38});
      }
    }
    for(const z of zones){
      if(z.talent==='OVERLOAD'||z.talent==='NIGHTFALL'||z.talent==='EMBER'){
        const color=z.talent==='EMBER'?'#ff9c42':z.talent==='OVERLOAD'?'#64e2ff':'#bf85ff';
        lights.push({x:z.x,y:floorY(z.y),color,radius:z.radius+12,power:.26*Math.min(1,z.life*2)});
      }
    }
  }
  function lightSurface(art,anchor,fit,facing,light){
    if(!glows.has(light.color)){
      const tile=document.createElement('canvas');
      tile.width=tile.height=CELL*2;
      const g=tile.getContext('2d');
      const glow=g.createRadialGradient(CELL,CELL,0,CELL,CELL,CELL);
      glow.addColorStop(0,light.color);
      glow.addColorStop(1,light.color+'00');
      g.fillStyle=glow;
      g.fillRect(0,0,tile.width,tile.height);
      glows.set(light.color,tile);
    }
    const slot=nextLightBuffer++ % 32;
    const surface=lightBuffers[slot]??=makeCanvas(CELL,CELL).getContext('2d');
    surface.globalCompositeOperation='copy';
    surface.drawImage(art,0,0);
    surface.globalCompositeOperation='source-in';
    surface.drawImage(glows.get(light.color),anchor-CELL+facing*light.dx/fit,ANCHOR_Y-CELL+light.dy/fit);
    ctx.save();
    ctx.globalAlpha*=light.power;
    ctx.globalCompositeOperation='screen';
    ctx.drawImage(surface.canvas,-anchor*fit,-ANCHOR_Y*fit,CELL*fit,CELL*fit);
    ctx.restore();
  }
  const hitMasks=new WeakMap();
  function hitMask(art){
    let mask=hitMasks.get(art);
    if(!mask){
      mask=document.createElement('canvas');
      mask.width=mask.height=CELL;
      const g=mask.getContext('2d');
      g.filter='brightness(1.9)';
      g.drawImage(art,0,0);
      g.filter='none';
      g.globalCompositeOperation='source-atop';
      g.globalAlpha=.48;
      g.fillStyle='#fff9ef';
      g.fillRect(0,0,CELL,CELL);
      hitMasks.set(art,mask);
    }
    return mask;
  }
  function flashPose(art,anchor,fit,opacity){
    const mask=hitMask(art);
    ctx.save();
    ctx.filter='none';
    ctx.globalAlpha*=opacity;
    ctx.drawImage(mask,-anchor*fit,-ANCHOR_Y*fit,CELL*fit,CELL*fit);
    ctx.restore();
  }
  const coveredPoses=[];
  const healthLayouts=new Map(),meters=[],meterPool=[],channeling=[];
  const stages=new Map();
  const swordEchoes=new Map();
  const rollStops=new Map();
  const actionStages=new Map();
  const swallowed=new Map();
  const castQueues=Array.from({length:2},()=>({visible:[],waiting:[]}));
  const castFade=.18;
  let march=null;
  let trauma=0;
  let stop=0;
  let impactCooldown=0;
  let effectTime=0;
  const fill = (x,y,w,h,tint) => {
    ctx.fillStyle=tint;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  };
  // The arena has two backing pixels per world unit. Snap both ends of each segment.
  const snap=value=>Math.round(value*2)/2;
  function meterRect(x,y,w,h,color){
    if(w<=0)return;
    const left=snap(x),top=snap(y);
    ctx.fillStyle=color;
    ctx.fillRect(left,top,Math.max(.5,snap(x+w)-left),snap(y+h)-top);
  }
  function emit(kind,x,y,toX,toY,life,talent,value,side=-1,actor=-1,radius=0,actorId=-1,identity,targetSide) {
    if (kind==='MINE_ARM'||kind==='FOG_MARK') return;
    // drawVineTrail follows the live tip, including turns and retraction.
    if (kind==='WINDUP' && talent==='VINE') return;
    const wardenEffect=kind.startsWith('WARDEN_');
    const chestLoot=kind==='CHEST_OPEN'||kind==='PIG_HIT'||kind==='SUPPLY_OPEN';
    if (side===2) { side=-1; actor=-1; }
    const special = kind==='WINDUP'||kind==='SIGNATURE'||kind==='BOSS_SKILL';
    const notice = kind==='RAGE' && (talent==='SAWBLADE'||talent==='ASH_WHEEL')?'过载':castLabels[kind];
    if ((kind==='CAST' || notice) && talent!=='CLASSIC') {
      const cast={talent,actor,side:side<0?(tech.has(talent)?0:1):side,label:notice,life:1.8,leaving:false,count:1,started:effectTime};
      const {visible,waiting}=castQueues[cast.side];
      const same=[...waiting,...visible].find(row=>!row.leaving && row.talent===talent && row.label===notice &&
        effectTime-row.started<.24);
      if(same) same.count++;
      else if (visible.length<3) visible.push(cast);
      else {
        fadeCast(visible[0]);
        waiting.push(cast);
        if (waiting.length>3) waiting.shift();
      }
    }
    const newFx=sixCue(kind,talent)||['BLADE_WAVE','CURRENT','FAN_ARROW','CORE_DROP','SLIME_POP','AXE_FLASH'].includes(kind)||reserveCue(kind,talent);
    const castFx=kind==='CAST'&&(reinforcementCasts.has(talent)||talent==='CENTAUR'||talent==='GRAPPLE');
    if (kind==='CAST'&&!castFx&&!newFx) return;
    const heavy=kind==='REINFORCEMENT'&&(heavyReinforcementHits.has(talent)||talent==='CLOAK');
    const rail=kind==='SIGNATURE'&&talent==='DUSK_SHOT';
    const wardenImpact=kind==='WARDEN_LAND'||kind==='WARDEN_SWEEP';
    if (!reducedMotion.matches && (wardenImpact||heavy||rail||kind==='CRIT'||kind==='REBIRTH'||kind==='BLAST'||(kind==='SIGNATURE'&&bosses.has(talent))) && impactCooldown===0) {
      trauma=Math.max(trauma,wardenImpact?.50:heavy?.28:kind==='CRIT'?.32:rail?.46:kind==='BLAST'?.56:.68);
      stop=wardenImpact?.034:heavy?.018:kind==='CRIT'?.02:rail?.038:kind==='BLAST'?.048:.06;
      impactCooldown=.23;
    }
    const repair=kind==='REINFORCEMENT'&&talent==='ENGINEER'&&value===1;
    const countershot=kind==='ARROW'&&talent==='CLOAK'&&value===1;
    const prominent=kind==='REINFORCEMENT'&&talent==='VINE'||chestLoot||wardenEffect||newFx||heavy||countershot||repair||talent==='PHASE_GUARD'||castFx||special||notice||['OPENING','CRIT','RING','FRENZY','RESULT','BLAST','MINE_BLAST','SUMMON','ROOT','PRAY','MISSILE_IMPACT',
      'LIGHTNING','GROUND_IMPACT','COMBO','CHARGE_HIT','SHIELD_BREAK'].includes(kind);
    if (effects.length>=112) {
      if (!prominent) return;
      const routine=effects.findIndex(effect=>!effect.prominent);
      effects.splice(Math.max(0,routine),1);
    }
    const serpent=kind==='DASH'&&side===1&&actor===11;const duration=serpent?.235:wardenEffect||newFx||chestLoot?life:castFx?(life||.54):kind==='REINFORCEMENT'?life:kind==='EVADE'?.52:effectDuration(kind,talent,life,value);
    const charging=kind==='ARM'||kind==='BOSS_SKILL'&&['QUAKE','OVERLOAD','BLOOD_MOON','ANCHOR','BLOOD_RAM'].includes(talent);
    const simulated=kind==='BOSS_SKILL'||kind==='CAST'&&actorId>=0&&['ORBITAL_BOMB','EXECUTE'].includes(talent)||talent==='FROST'||serpent||charging||newFx||castFx||kind==='REINFORCEMENT'||kind==='SWING'&&actor>=19||
      kind==='WINDUP'||kind==='ARROW'||kind==='RUNE'||kind==='MISSILE'||talent==='MISSILE_SALVO'&&kind==='BOSS_SKILL';
    const fx={kind,x,y:kind==='RESULT'?y:floorY(y),toX,toY:floorY(toY),worldToY:toY,talent,value,side,actor,actorId,
      duration,radius,age:0,seed:Math.random()*100,prominent,simulated};
    if(identity) fx.material=impactMaterial(identity,targetSide,kind);
    if(kind==='RUNE'&&actor===4&&side===1){
      const dir=Math.sign(toX-x)||-1;
      fx.x+=dir*34;
      fx.y-=talent==='SOLAR_FIREBALL'?9:17;
    }
    if(kind==='BLIZZARD'||kind==='RAY'){
      const prior=effects.findIndex(e=>e.kind===kind&&e.actorId===actorId);
      if(prior>=0)effects.splice(prior,1);
    }
    matchImpact(fx,arrivals);effects.push(fx);
    if (actorId>=0&&eventAttackPose(side,actor)&&['REINFORCEMENT','SWING','ARROW'].includes(kind)) {
      if (talent!=='EXOSUIT') actionStages.set(actorId,fx);
      if (talent==='DEVOUR'&&value>=0) swallowed.set(value,fx);
    }
    if (actorId>=0 && castFx && talent==='LASER_BLADE') actionStages.set(actorId,fx);
    if (actorId>=0 && ['MORTAR_SHELL','BOULDER_THROW','SHREDDER_VOLLEY','BLOOD_CUT','TORNADO','STORM_BOLT','WIND_PULL'].includes(kind)) actionStages.set(actorId,fx);
    if(actorId>=0&&(kind==='RUNE'&&side===0&&actor===2||serpent||kind==='SWING'&&side===1&&actor===11||kind==='CAST'&&talent==='BLOOD_SWORD'||kind==='BLOOD_STEP'))actionStages.set(actorId,fx);const poseEvent=kind==='BOSS_SKILL'||kind==='SIGNATURE'||kind==='COMBO'||
      (kind==='GROUND_IMPACT'&&talent==='MATRIX_WAVE');
    if((poseEvent||kind==='CAST'&&talent==='EXECUTE')&&bossMotion[talent]&&actorId>=0) stages.set(actorId,fx);
    if(side===1&&(actor===4||actor===12||actor===13)&&(kind==='SWING'||kind==='RUNE'))stages.delete(actorId);
  }
  function fadeCast(cast) {
    cast.life=Math.min(cast.life,castFade);
    cast.leaving=true;
  }
  function ageEffects(dt,simulated) {
    for (let i=effects.length-1;i>=0;i--) {
      const fx=effects[i];
      if (fx.simulated!==simulated) continue;
      fx.age+=dt;
      if (fx.age>=fx.duration){if(fx.kind==='RUNE'&&fx.side===1&&fx.talent==='CLASSIC')arrivals.push(fx);effects.splice(i,1)}
    }
    for (const [id,fx] of actionStages) {
      const window=fx.kind==='MORTAR_SHELL'?.39:fx.kind==='SWING'?.22:fx.kind==='BLOOD_CUT'?.17:
        fx.talent==='ENGINEER'&&fx.value===1?fx.duration:.26;
      if (fx.age>=Math.min(fx.duration,window) || !effects.includes(fx)) actionStages.delete(id);
    }
    for (const [id,fx] of swallowed) {
      if (fx.age>=fx.duration || !effects.includes(fx)) swallowed.delete(id);
    }
  }
  // World-space wakes stay at the footfall even when a fighter turns.
  const footprints=new Map(),ripples=[];
  let waterTime=null;
  function drawRipples(time) {
    waterTime=time;
    ctx.save();
    ctx.lineWidth=.65;
    for (let i=ripples.length-1;i>=0;i--) {
      const {x,y,start,direction}=ripples[i];
      const t=(time-start)/.54;
      if (t>=1 || t<0) {ripples.splice(i,1);continue}
      const radius=4+13*t;
      ctx.globalAlpha=(1-t)*.88;
      ctx.strokeStyle='#91dfff';
      ctx.beginPath();
      ctx.ellipse(x,y,radius,radius*.32,0,.18,1.25);
      ctx.moveTo(x+radius*Math.cos(1.53),y+radius*.32*Math.sin(1.53));
      ctx.ellipse(x,y,radius,radius*.32,0,1.53,2.82);
      ctx.stroke();
      ctx.strokeStyle='#ffe8b9';
      ctx.beginPath();
      ctx.ellipse(x,y,radius*.84,radius*.23,0,3.7,5.52);
      ctx.stroke();
      if (t<.46) {
        const u=t/.46;
        ctx.fillStyle='#c4f6ff';
        for (let k=0;k<4;k++) {
          const travel=(k%2?1:-1)*(3+u*(k+4))-direction*3*u;
          const lift=4*u*(1-u)*(2+k);
          ctx.fillRect(snap(x+travel),snap(y-lift+k%2),k%2?1:1.5,1);
        }
      }
    }
    ctx.restore();
  }
  function paintUnit(unit,time,unitWarnings,cover,rock) {
    const reduced=reducedMotion.matches;
    const takeoff=unit.airborne && !reduced && unit.swordProgress<.22;
    if (unit.airborne && !takeoff || unit.fall>.38 || (march?.out && unit.hp<=0)) return;
    const drop=unit.talent==='GARGOYLE';
    const rising=drop&&unit.flightStage==='RISE';
    const leap=actionStages.get(unit.id);const vault=unit.hp>0&&leap?.kind==='DASH'&&!reduced;const progress=vault?flight(leap.age):1;const y=vault?leap.y+(leap.toY-leap.y)*progress:floorY(unit.y);
    const formation=formationAt(unit);
    if (march && formation===0) return;
    const pose=sprites.lookup(unit.side,unit.art);
    const bounds=pose.bounds;
    const fit=(unit.identity==='SLIME'&&unit.summoned ? .57 : 1)*characterHeights[unit.side][unit.art]/(bounds.bottom-bounds.top+1);
    const size=fit*60;
    const gate=unit.side===0?-16:336;
    const x=vault?leap.x+(leap.toX-leap.x)*progress:formationX(unit,formation);
    const walking=(march||unit.moving)&&!reduced;
    const pace=march?Math.abs(x-gate):unit.distanceWalked;
    const cycle=pose.walk[Math.floor(pace*pose.walk.length/pose.gait)%pose.walk.length];
    const sniper=unit.talent==='CLOAK';
    const attack=unit.art<32&&unit.identity!=='ENGINEER'&&unit.recover>(unit.signature?.17:.10);
    const strike=pose.strikes && unit.recover>(unit.signature?.33:.24)?pose.strikes[1]:pose.impact;
    const stage=stages.get(unit.id);
    const skill=unit.identity==='BLOOD_SWORD'&&!march&&effects.find(f=>f.actorId===unit.id&&f.kind==='BLOOD_CUT');const action=skill||actionStages.get(unit.id);
    const playing=stage && stage.age<Math.min(stage.duration,.46) && unit.hp>0 && !unit.moving && !march;
    const held=unit.chargePose||unit.salvoing;
    const gesture=!march&&bossPose(unit,stage,reduced);
    const chosen=gesture|| (unit.art<32&&unit.hp>0&&!march?actionFrame(unit,pose,action,playing?stage:null,time,reduced):null);
    const choreography=chosen||tenth(unit)?null:bossMotion[unit.chargePose]??(playing?bossMotion[stage.talent]:null);
    const power=reduced||!choreography?0:held ? .75 : Math.sin(Math.PI*clamp01(stage.age/.46));
    let art=unit.identity==='CAPACITOR'?pose.ready:unit.art>=29&&(attack||held||unit.rushing||unit.windup>0)?pose.impact:chosen??(drop?(rising&&!reduced&&unit.flightHeight<.18?pose.charge:walking?cycle:pose.ready) : unit.rushing?pose.impact : held?pose.charge : playing?pose.impact : unit.praying ? (unit.recover>.17?pose.impact:pose.ready) : walking&&march ? cycle
      : sniper&&unit.windup>0 ? pose.windup
      : unit.windup>0 ? (unit.windup>(unit.signature?.23:.12)?pose.ready:unit.signature?pose.charge:pose.windup)
      : attack ? strike : unit.recover>0 ? pose.recover
      : walking ? cycle
      : pose.still ? (march||unit.moving?pose.ready:pose.still)
      : !reduced && Math.floor(time*3+unit.x*.16)%2 ? pose.idle : pose.ready);
    const featured=unit.identity==='FROST'||unit.identity==='VENOM'||unit.identity==='LASER_BLADE'||unit.identity==='BLOOD_SWORD';if(action&&unit.identity==='BLOOD_SWORD')action.artScale=fit;if(featured&&!reduced)art=stance(unit,pose,art,action,walking,pace,time);if(unit.art>=36){art=packPose(unit,time)}else if(unit.art>=32){
      const deploying=unit.identity==='HAWK'&&effects.some(f=>f.actorId===unit.id&&f.kind==='NAPALM'&&f.age<.46);
      const dash=unit.identity==='BAMBOO'&&effects.find(f=>f.actorId===unit.id&&f.kind==='LEAF_STEP'&&f.age<.32);
      const charge=unit.identity==='LANCE'&&effects.find(f=>f.actorId===unit.id&&f.kind==='GALLOP');
      let travel=pace;
      if(unit.identity==='AQUA'&&!march){
        if(unit.mode==='JET'&&unit.timer<=2.9)rollStops.set(unit.id,pace);
        travel=Math.max(0,pace-(rollStops.get(unit.id)??0));
      }
      art=sixPose(deploying||dash||charge?{...unit,deploy:deploying,dashAge:dash?.age,launchAge:charge?.age}:unit,time,walking,travel,reduced);
    }else if(gesture)art=gesture;
    else if(unit.identity!=='WILDFIRE'&&!featured&&!reduced&&(!march||customFall(unit)))art=batchPose(unit,pose,art,effects,time,walking,pace,unitWarnings);const direction=unit.grip?.x??unit.flightToX??
      (action?.kind==='BLOOD_CUT'?action.x:
        action?.talent==='DEVOUR'||action?.kind==='SHREDDER_VOLLEY'&&action.age<.16?action.toX:null);
    const worm=unit.identity==='WORM'&&unit.hp>0;
    const aiming=worm&&(['AIM_RAY','RAY','LOCK','VENT'].includes(unit.mode));
    const facing=aiming?(unit.rayFacing||unit.facing):march?.out?(unit.side===0?-1:1):direction==null||Math.abs(direction-unit.x)<1?unit.facing:Math.sign(direction-unit.x);
    const hit=unit.hit/.13;
    const bump=reduced||unit.salvoing?0:-facing*hit*3;
    const [weight,rise]=featured&&!reduced?balance(unit,action,walking,pace,time):[0,0];const lunge=featured?weight*facing:!gesture&&attack&&unit.identity!=='GOLEM'&&!reduced&&!sniper&&(!chosen||!pose.sword)?(unit.role<2||unit.role===5?facing:-facing)*
      (unit.signature?4:2)*unit.recover/.34:0;
    const shield=formation>.92 && unit.hp>0 && (unit.shield||unit.blockCharges>0);
    const anchor=ANCHOR_X-(art.travel||0)-(art===pose.impact?pose.registration:0);
    const grip=unit.grip;
    const reach=grip?easeOut(clamp01(grip.progress/.20))*(1-easeOut(clamp01((grip.progress-.86)/.14))):0;
    const step=!reduced&&!march&&unit.hp>0&&!unit.stunned&&!unit.knockedUp&&unit.recruitPose!=='SHEATHE'&&action?.kind==='BLOOD_STEP'?action:null;const bud=!reduced?budOffset(unit,effects,y):null;const drawX=x+(bud?.dx??0)+stride(step)+bump+lunge+(choreography?.[0]??0)*facing*power+(grip?(grip.x-x-facing*6)*reach:0);
    const floatHeight=unit.lowHover?2.5:takeoff?18*easeOut(clamp01((unit.swordProgress-.10)/.12))
      : drop ? (unit.hovering?18*(unit.flightHeight??1)+(!held&&!rising&&!reduced?Math.sin(time*5+unit.id)*1.2:0):0)
      : unit.flightStage?Math.min(40,floorY(unit.flightOriginY)-31)*unit.flightHeight
      : ['MAGIC_GLOVE','VOID_JELLY','SHREDDER','STORM'].includes(unit.talent)?
        (unit.talent==='SHREDDER'?6:4)+(!reduced?Math.sin(time*5+unit.id)*1.5:0):0;
    const lift=floatHeight+(bud?.lift??0)+(!reduced&&unit.knockedUp>0?Math.sin(Math.PI*clamp01(unit.knockedUp/.58))*size*.40:0);
    const drawY=y+(bud?.dy??0)+rise+(choreography?.[1]??0)*power-lift+(grip?(floorY(grip.y)-y-4)*reach:0);
    const shieldX=drawX+facing*((bounds.left+bounds.right)/2-anchor)*fit;
    const shieldY=y-lift;
    const shieldTop=shieldY-(ANCHOR_Y-bounds.top)*fit;
    const wardWidth=(bounds.right-bounds.left)*fit;
    const bound=formation>.92 && unit.hp>0 && unit.rooted;
    const devour=swallowed.get(unit.id);
    if (devour&&unit.hp<=0&&!reduced) {
      const snap=clamp01(devour.age/.22);
      if(snap<1) {
        ctx.save();
        ctx.globalAlpha=1-snap;
        ctx.translate(devour.toX+(devour.x+Math.sign(devour.toX-devour.x)*8-devour.toX)*snap**.72,
          devour.toY+(devour.y-14-devour.toY)*snap**.72);
        ctx.rotate(facing*snap*.9);
        ctx.scale(facing*(1-snap*.8),1-snap*.8);
        ctx.drawImage(pose.ready,-anchor*fit,-ANCHOR_Y*fit,CELL*fit,CELL*fit);
        ctx.restore();
      }
      return;
    }
    if(step)trail(ctx,step,pose,fit,drawX,drawY,facing);if(featured&&!reduced)echo(ctx,unit,art,fit,drawX,drawY,facing,walking,pace,time,formation,terrainName);if (bound) {if(unit.vineLeft>0)vineWrap(ctx,x,y,size,unit.vineLeft,true);else wards.drawBinding(x,y,size,unit.rootLeft,true);}
    if (shield) wards.drawShield(unit,shieldX,shieldY,shieldTop,wardWidth,size,true,effectTime);
    wards.drawBuds(unit,x,y,true);if(!march)packAura(ctx,unit,drawX,y,time,reduced);
    if (unit.hp>0 && formation>.92) reserve.bloodMist(unit,x,drawY,size,effectTime);
    ctx.save();
    ctx.globalAlpha=(unit.phaseOut?.22:1)*(unit.fall?1-unit.fall/.39:1)*clamp01(formation*3)*(unit.hidden?.34:1);
    if(unit.identity==='BAMBOO'&&!reduced&&!march){
      let history=swordEchoes.get(unit.id)||[];
      history=history.filter(old=>time>=old.time&&time-old.time<.16);
      if(!unit.hp||unit.phaseOut||unit.hidden||unit.stunned)history=[];
      else if(walking||unit.recover>0||unit.mode==='DRAW'){
        for(const old of history){
          ctx.save();
          ctx.globalAlpha*=.22*(1-(time-old.time)/.16);
          ctx.translate(old.x,old.y);ctx.scale(old.facing,1);
          old.art.paint(ctx,fit,anchor);
          ctx.restore();
        }
        if(!history.length||time-history.at(-1).time>=.045)
          history.push({time,x:drawX,y:drawY,facing,art});
      }
      swordEchoes.set(unit.id,history);
    }
    if(formation>.92)battleStatus(ctx,unit,drawX,drawY,size,effectTime,reduced,true,(bounds.bottom-bounds.top+1)*fit);
    ctx.save();
    // Reduce mirror images on stone and keep a tighter contact shadow at the feet.
    ctx.globalAlpha*=terrainName==='FOG'?.82:terrainName==='MINES'?1:.65;
    grounding(ctx,art,anchor,fit,drawX,y+(bud?.dy??0),facing,lift,reduced?0:time,terrainName,eclipsed);
    if (terrainName==='FOG' && lift<1 && !vault && !unit.hidden && unit.hp>0 && !unit.phaseOut) {
      if (waterTime!==null && walking && !march && !unit.segment && pace-(footprints.get(unit.id)??0)>=10) {
        footprints.set(unit.id,pace);
        ripples.push({x,y,start:waterTime,direction:facing});
      }
      // Broken reflection at the waterline, below the sprite and above its shadow.
      ctx.fillStyle='#94dfff9c';
      const edge=Math.min(wardWidth*.4,12);
      ctx.fillRect(snap(drawX-edge-2),snap(y),3,.5);
      ctx.fillRect(snap(drawX+edge-1),snap(y+.5),4,.5);
    }
    if (lift<3 && !vault) {
      ctx.fillStyle='#040817b0';
      ctx.beginPath();
      ctx.ellipse(drawX,y+(bud?.dy??0),Math.min(wardWidth*.36,fit*24),1.25,0,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
    if (takeoff) ctx.globalAlpha*=clamp01((.22-unit.swordProgress)/.05);
    ctx.translate(Math.round(drawX*2)/2,Math.round((drawY+(reduced||customFall(unit)?0:unit.fall*15))*2)/2);
    ctx.scale(facing,1);
    if(worm){
      ctx.translate(0,-1.7);
      ctx.scale(.85,.85);
      if(aiming){
        const theta=sweepAngle(unit);
        const turn=Math.atan2(.73*Math.sin(theta),facing*Math.cos(theta));
        const progress=unit.mode!=='AIM_RAY'||reduced?1:clamp01(1-unit.timer/.36);
        ctx.translate(0,-11.5);
        ctx.rotate(turn*easeOut(progress));
        ctx.translate(0,11.5);
      }
    }
    if(worm)drawCollar(unit.boost);
    if(unit.rolling&&!reduced) {
      const progress=clamp01((unit.rollProgress-.16)/.70);
      const turn=progress*progress*(3-2*progress);
      const angle=turn*Math.PI*2;
      const pivot=size*.35;
      ctx.translate(0,-pivot-Math.abs(Math.sin(angle))*2.3);
      ctx.rotate(angle*facing*(unit.rollDirection??facing));
      ctx.translate(0,pivot);
    }
    if(power) {
      ctx.rotate(choreography[2]*power);
      ctx.scale(1+(choreography[3]-1)*power,1-(choreography[3]-1)*power);
    }
    if (unit.fall && !reduced && !customFall(unit)) ctx.rotate(-Math.min(.53,unit.fall*1.8));
    if(unit.shadow){ctx.globalAlpha*=.72;ctx.filter='sepia(.8) hue-rotate(93deg) saturate(2.5)'}
    if (drop && (unit.perched||held)) ctx.filter='saturate(.50) brightness(.88)';
    else if (rising && !reduced) ctx.filter=`saturate(${.5+unit.flightHeight*.5}) brightness(${.88+unit.flightHeight*.12})`;
    else if (unit.form===2) ctx.filter=unit.side===0?'brightness(1.16) saturate(1.28)':'brightness(1.15) sepia(.22) saturate(1.4)';

    if(unit.identity==='GYRO'){
      const bob=reduced?0:-2+Math.sin(time*8);
      ctx.translate(0,bob);
      magneticPorts.set(unit.id,[Math.round(drawX*2)/2,Math.round(drawY*2)/2+bob-8]);
    }
    // Capture the live pose before leaving its transform, only for nearer rocks.
    if (rock<cover.length && canShowSilhouette(unit,march)) {
      let transform;
      for (let i=rock;i<cover.length;i++) {
        const obstacle=cover[i];
        if (Math.abs(drawX-obstacle.x)>obstacle.radius+size ||
            floorY(obstacle.y)-drawY>obstacle.radius*2+6) continue;
        transform??=ctx.getTransform();
        coveredPoses.push({obstacle,art,side:unit.side,transform,
          left:-anchor*fit,top:-ANCHOR_Y*fit,size:CELL*fit});
      }
    }
    if(art.wake&&!reduced){ctx.save();const opacity=ctx.globalAlpha;for(const [i,prior] of art.wake.entries()){ctx.globalAlpha=opacity*(i?.22:.11);ctx.drawImage(prior,(prior.travel-art.travel-anchor)*fit,-ANCHOR_Y*fit,CELL*fit,CELL*fit)}ctx.restore()}if(art.paint)art.paint(ctx,fit,anchor);else ctx.drawImage(art,-anchor*fit,-ANCHOR_Y*fit,CELL*fit,CELL*fit);if(unit.hp>0&&!unit.hidden)edgeLight(ctx,art,anchor,fit,eclipsed);if(!reduced&&art.port)ports(unit,art,fit,anchor,drawX,drawY,facing,effects);if(!reduced&&art.crown)socket(unit,art,fit,anchor,drawX,drawY,facing,effects);if(featured&&!reduced)detail(ctx,unit,art,fit,time,action);
    if(lights.length && unit.hp>0 && !unit.hidden && !unit.phaseOut && !march){
      const light=strongestLight(lights,drawX,drawY);
      if(light) lightSurface(art,anchor,fit,facing,light);
    }
    const tint=hitTint(unit,reduced);
    if(tint) flashPose(art,anchor,fit,tint);
    if(aiming&&unit.mode==='AIM_RAY'){
      const charge=clamp01(1-unit.timer/.36);
      ctx.save();
      ctx.translate(13,-11.5);
      if(!reduced)for(let i=0;i<7;i++){
        const angle=i*2.4+charge*.65,r=2+((1-charge+i*.37)%1)*7;
        ctx.fillStyle=i%2?'#4ca1e3':'#a9edff';
        ctx.fillRect(Math.round(Math.cos(angle)*r),Math.round(Math.sin(angle)*r),1,.75);
      }
      const s=1+Math.floor(charge*4)*.5;
      ctx.fillStyle='#155298';ctx.fillRect(-s,-s,s*2,s*2);
      ctx.fillStyle='#53bbec';ctx.fillRect(-s-1,-.5,2*s+2,1);
      ctx.fillStyle='#dbf8ff';ctx.fillRect(-.5,-s,1,2*s);
      ctx.restore();
    }
    if(unit.cold>0&&unit.hp>0&&!unit.hidden)chill(ctx,art,anchor,fit,unit.cold);
    ctx.restore();
    if(unit.hp>0 && formation>.92) {
      if(unit.tauntedBy!=null&&!unit.hidden)challenge(ctx,drawX,drawY,size);
      if(unit.cold>0&&!unit.hidden)coldStatus(ctx,unit,drawX,drawY,size,time,reduced);
      if(unit.intent)for(let i=0;i<unit.intent;i++){
        const a=i*Math.PI/2+(reduced?0:time*3);
        fill(x+Math.cos(a)*14,drawY-17+Math.sin(a)*7,3,1,unit.drunk?'#ffca69':'#67ffbd');
      }
      if(unit.echoX!=null){
        ctx.save();ctx.translate(unit.echoX,floorY(unit.echoY));ctx.globalAlpha=.33;
        ctx.drawImage(pose.ready,-anchor*fit,-ANCHOR_Y*fit,CELL*fit,CELL*fit);ctx.restore();
      }
      if(unit.segment){
        meterRect(x-4,y+2,8,1.5,'#251830');
        meterRect(x-4,y+2,8*unit.hp,1,'#50dafa');
        return;
      }
      if(!march)packAttached(ctx,unit,drawX,drawY,(bounds.bottom-bounds.top+1)*fit,time,reduced);reinforcements.unitStatus(unit,x,y,drawY,size,effectTime);
      reserve.unitStatus(unit,x,drawY,size,effectTime);battleStatus(ctx,unit,drawX,drawY,size,effectTime,reduced,false,(bounds.bottom-bounds.top+1)*fit);
      if(unit.identity==='CAPACITOR'){
        const pulse=reduced?0:Math.sin(time*6);
        ctx.save();
        ctx.globalAlpha=.22+.09*pulse;
        ctx.fillStyle='#48fbff';
        ctx.beginPath();ctx.arc(drawX,drawY-orbHeight,4+pulse*.6,0,Math.PI*2);ctx.fill();
        ctx.restore();
      } else if(unit.identity==='GYRO'){
        const phase=reduced?0:time*7;
        fill(x+Math.sin(phase)*6-1,drawY-8+Math.cos(phase)*2,3,1,'#bdffff');
      }
      if(unit.sprinting&&walking) for(let i=0;i<3;i++) fill(x-facing*(10+i*2)-5,drawY-5-i*4,9,1,'#dbafffaa');
      if(unit.poisoned){
        for(let i=0;i<4;i++){
          const p=((reduced?0:time*1.4)+i*.25)%1;
          fill(x+5+Math.sin(i*4+p*4)*3,drawY-3-p*16,2,2,'#78ff8a');
        }
      }
    }
    if (shield) wards.drawShield(unit,shieldX,shieldY,shieldTop,wardWidth,size,false,effectTime);
    if (bound) {if(unit.vineLeft>0)vineWrap(ctx,x,y,size,unit.vineLeft,false);else wards.drawBinding(x,y,size,unit.rootLeft,false);}
    wards.drawBuds(unit,x,y,false);
    if (formation>.92 && unit.hp>0 && !takeoff) {
      if (unit.spotlit) {
        fill(x-4,y+1,8,1,'#ffe0a7');
        fill(x-3,y,1,2,'#fff1bc');
        fill(x+2,y,1,2,'#fff1bc');
      }
      if (unit.fogRevealedTo?.length) {
        const markY=drawY-size-3;
        fill(x-2,markY,4,1,'#ffb3a4');
        fill(x-1,markY+1,2,1,'#ffb3a4');
        fill(x,markY+2,1,1,'#ffb3a4');
      }
      const boss=unit.tier===2;
      const hasEnergy=unit.charge!=='NONE'||unit.coreTalent;
      const bar=meterPool[meters.length]??={};
      bar.unit=unit; bar.x=x; bar.y=y; bar.boss=boss;
      bar.hasEnergy=hasEnergy; bar.summoned=unit.summoned;
      bar.height=(unit.blockCharges>0?7:hasEnergy?5:3)+(boss?1:0);
      meters.push(bar);
      visuals.drawStatus(unit,x,y,size,effectTime);
    }
  }

  function drawHealthMeter({unit,x,y,offset,width,boss,hasEnergy}) {
    const [,,tint,white]=palette[unit.side];
    y+=offset;
    const healthHeight=boss?2.5:1.5;
    const extraHeight=boss?1:0;
    const origin=snap(x-width/2);
    meterRect(origin-.5,y+3,width+1,(hasEnergy?5:3)+extraHeight,'#211525');
    const bloodRage=unit.identity==='BLOODAXE'&&unit.enraged;
    if(bloodRage)for(const side of [-1,1]){
      const tip=x+side*(width*.5+1);
      meterRect(tip-1,y+3,2,5,'#961436');
      meterRect(tip-1,y+4,2,2,'#ff474b');
      meterRect(tip+side*1.5-.5,y+3,1,2,'#ffb075');
    }
    const healthTone=bloodRage?'#ff8469':unit.form===2?'#ffb377':unit.tier===2?white:tint;
    const hp=unit.hp*unit.maxHp;
    const row=snap(y+4);
    const layoutKey=unit.maxHp*32+width;
    if (!healthLayouts.has(layoutKey)) healthLayouts.set(layoutKey,healthSegments(unit.maxHp,boss,width));
    for (const cell of healthLayouts.get(layoutKey)) {
      const left=origin+cell.x;
      const proportion=clamp01((hp-cell.start)/cell.maxHp);
      if(proportion<1) meterRect(left,row,cell.width,healthHeight,'#573b51');
      if(proportion>0) meterRect(left,row,cell.width*proportion,healthHeight,healthTone);
    }
    if (unit.barrier>0) {
      const shieldWidth=Math.max(1,width*clamp01(unit.barrier/unit.maxHp));
      meterRect(origin,row,shieldWidth,1.25,'#ffffffa6');
    }
    for (let charge=0;charge<unit.blockCharges;charge++) {
      const scout=unit.identity==='PHASE_GUARD';
      meterRect(scout?x-1:x-5+charge*4,y+8+extraHeight,2,2,scout?'#9fedff':'#ffd398');
    }
    if (hasEnergy) {
      meterRect(origin,y+6+extraHeight,width,1,'#392f53');
      const progress=unit.coreTalent?unit.coreProgress:unit.energy;
      const energyTone=unit.silenced?'#de93cd':progress>=1?'#ffe1a3':
        unit.coreTalent?(unit.side===0?'#68d9ff':'#d097f6'):unit.charge==='FLOW'?'#ad96fd':'#78daff';
      if(unit.ammo>0) {
        for(let i=0;i<3;i++) meterRect(origin+i*width/3,y+6+extraHeight,width/3-1,1.6,i<unit.ammo?'#ffd677':'#544664');
      } else meterRect(origin,y+6+extraHeight,width*progress,unit.coreTalent?1.5:1,energyTone);
    }
  }

  // Ordinary depletion emits BLOCK only. Mines and prayer bursts have their own break cue.
  // Build the index only on frames with targeted effects or linked units.
  const unitsById=new Map();
  function unitById(units,id) {
    if (!unitsById.size) for (const unit of units) unitsById.set(unit.id,unit);
    return unitsById.get(id);
  }
  const magneticPorts=new Map();
  const depleted=new Set();
  function frontierEffect(fx,back,units) {
    const {kind,x,y,radius}=fx;
    if(!['BLADE_WAVE','CURRENT','FAN_ARROW','CORE_DROP','SLIME_POP','AXE_FLASH'].includes(kind)) return false;
    if(back) return true;
    // Current links use -1 for fixed nodes and -(id+2) for moving gyros.
    const moving=kind==='CURRENT' && fx.value<=-2;
    const peer=moving && unitById(units,-fx.value-2);
    if(moving && !peer?.hp) return true;
    const endpoint=peer&&magneticPorts.get(peer.id);
    const toX=endpoint?endpoint[0]:fx.toX, toY=endpoint?endpoint[1]+4:fx.toY;
    const p=clamp01(fx.age/fx.duration);
    ctx.save();
    ctx.globalAlpha=Math.min(1,(1-p)*3);
    if(kind==='CURRENT' && !radius) {
      const link=fx.value<0;
      const absorb=!link && fx.talent==='CAPACITOR' && fx.duration>.30 && fx.value===0;
      const startY=y-(link||absorb?4:orbHeight);
      const endY=toY-(link?4:absorb?orbHeight:10);
      const n=Math.max(3,Math.ceil(Math.hypot(toX-x,endY-startY)/7));
      ctx.beginPath();
      for(let i=0;i<=n;i++){
        const t=i/n, d=i===0||i===n?0:Math.sin(73*i+Math.floor((reducedMotion.matches?0:p)*6)+fx.seed);
        const px=x+(toX-x)*t+d*2, py=startY+(endY-startY)*t+d*3;
        if(i) ctx.lineTo(px,py); else ctx.moveTo(px,py);
      }
      ctx.lineWidth=fx.value===1?4:2; ctx.strokeStyle='#328effa8';ctx.stroke();
      ctx.lineWidth=fx.value===1?1.6:.8;ctx.strokeStyle='#ceffff';ctx.stroke();
    } else if(kind==='BLADE_WAVE') {
      const reach=Math.hypot(toX-x,toY-y);
      ctx.translate(x,y-9);
      ctx.rotate(Math.atan2(toY-y,toX-x));
      const travel=reach*(1-(1-p)**3);
      const half=radius*(.65+.5*Math.sin(p*Math.PI));
      for(let i=2;i>=0;i--){
        const tip=travel-i*5;
        if(tip<0) continue;
        ctx.beginPath();
        ctx.moveTo(tip-6,-half);
        ctx.quadraticCurveTo(tip+5,0,tip-6,half);
        ctx.strokeStyle=['#e5ffff','#39e9ff','#447eff88'][i];
        ctx.lineWidth=i===0?1.6:3;
        ctx.stroke();
      }
      for(const dy of [-5,0,5]) fill(travel*.3,dy,travel*.55,.7,'#73eaff99');
    } else if(kind==='CORE_DROP') {
      const t=p*(2-p);
      ctx.drawImage(sprites.magneticNode,x+(toX-x)*t-8,y+(toY-y)*t-8-(orbHeight-3)*(1-t)-54*p*(1-p),16,10);
    } else if(kind==='FAN_ARROW') {
      ctx.translate(x,y-8);ctx.rotate(Math.atan2(toY-y,toX-x));
      const span=Math.hypot(toY-y,toX-x);
      threats.fanArrow(span,p,fx.value);
    } else if(kind==='AXE_FLASH') {
      ctx.translate(x,y-5);ctx.scale(1,.62);
      ctx.beginPath();ctx.arc(0,0,radius,-2+p*4,1+p*4);
      ctx.lineWidth=4*(1-p);ctx.strokeStyle='#d186ff';ctx.stroke();
      ctx.lineWidth=1;ctx.strokeStyle='#fff2ff';ctx.stroke();
    } else {
      const slime=kind==='SLIME_POP', r=slime?14:radius;
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5, dx=Math.cos(a)*p*r,dy=Math.sin(a)*p*r;
        fill(x+dx-1,y+dy-3-(slime?38*p*(1-p):0),2,slime?3:2,slime?'#6cffd7':'#99ffff');
      }
      ctx.beginPath();ctx.arc(x,y-3,r*p,0,Math.PI*2);
      ctx.strokeStyle=slime?'#55ffbb':'#72cfff';ctx.stroke();
    }
    ctx.restore();
    return true;
  }
  // Capacitor arcs flicker at 30 Hz. Reuse the same geometry for all three
  // stroke widths and until either the endpoints or the flicker tick change.
  const arcs=new WeakMap();
  const arcLights=[];
  function arcGlow(index,x,y,radius,color,opacity) {
    if(!arcLights[index]){
      const light=ctx.createRadialGradient(0,0,0,0,0,radius);
      light.addColorStop(0,color);
      light.addColorStop(.37,color+'50');
      light.addColorStop(1,color+'00');
      arcLights[index]=light;
    }
    ctx.save();
    ctx.translate(x,y);
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha*=opacity;
    ctx.fillStyle=arcLights[index];
    ctx.fillRect(-radius,-radius,2*radius,2*radius);
    ctx.restore();
  }
  function paintCurrent(fx) {
    const link=fx.value<0,absorb=fx.duration>.30 && fx.value===0;
    const y=fx.y-(link||absorb?4:orbHeight);
    const dx=fx.toX-fx.x,dy=fx.toY-(link?4:absorb?orbHeight:10)-y;
    const length=Math.hypot(dx,dy),tick=Math.floor(fx.age*30);
    const n=Math.max(4,Math.ceil(length/4));
    let arc=arcs.get(fx);
    if(!arc || arc.tick!==tick || arc.length!==length) {
      const path=new Path2D(),branches=new Path2D(),tips=new Path2D();
      const heights=new Float64Array(n+1);
      for(let i=0;i<=n;i++) {
        const u=i*length/n;
        const v=(link?1.5:3)*(Math.sin(2.47*i+tick*7)+.53*Math.cos(i*4.2-tick))*Math.sin(Math.PI*i/n);
        heights[i]=v;
        path.lineTo(u,v);
        if(i<n && i%4===1){
          const jump=Math.sin(tick*23+i)*4;
          branches.moveTo(u,v);branches.lineTo(u+2,v+jump);
          tips.moveTo(u+2,v+jump);tips.lineTo(u+5,v+jump*.75);
        }
      }
      arc={tick,length,path,branches,tips,heights};
      arcs.set(fx,arc);
    }
    const p=clamp01(fx.age/fx.duration);
    ctx.save();
    ctx.translate(fx.x,y);
    ctx.rotate(Math.atan2(dy,dx));
    ctx.globalAlpha*=clamp01((1-p)*3)*(link?.68:1);
    ctx.strokeStyle='#3898ff';ctx.lineWidth=.5;ctx.stroke(arc.branches);
    ctx.strokeStyle='#5fe9ff';ctx.lineWidth=.35;ctx.stroke(arc.tips);
    ctx.lineJoin='round';
    ctx.strokeStyle='#2b56e952';ctx.lineWidth=fx.value===1?4:2.2;ctx.stroke(arc.path);
    ctx.strokeStyle='#368bff';ctx.lineWidth=fx.value===1?1.9:1.1;ctx.stroke(arc.path);
    ctx.strokeStyle='#b7fcff';ctx.lineWidth=fx.value===1?.81:.51;ctx.stroke(arc.path);
    const j=Math.floor(p*n);
    arcGlow(0,j*length/n,arc.heights[j],7,'#53aaff',.9);
    arcGlow(1,length,0,8,'#8cafff',.65);
    ctx.restore();
  }
  function paintEffect(fx,back,units) {
    if(bloodFx(ctx,fx,back,reducedMotion.matches))return;
    bossEffect(ctx,fx,back,units,reducedMotion.matches);
    if(sixCue(fx.kind,fx.talent))return sixEffect(ctx,fx,back,units,reducedMotion.matches);
    if(fx.kind==='CAST'&&(fx.talent==='CENTAUR'||fx.talent==='GRAPPLE'))return;
    if(fx.kind==='SIGNATURE'&&fx.talent==='GALE'&&!reducedMotion.matches){
      galeCut(ctx,fx,back);
      return;
    }
    if(!reducedMotion.matches && fx.kind==='CURRENT' && fx.talent==='CAPACITOR' && fx.value>=-1 && !fx.radius) {
      if(!back) paintCurrent(fx);
      return;
    }
    if(induction(ctx,fx,back,shine,ribbon,reducedMotion.matches))return;
    if(!reducedMotion.matches&&edge(ctx,fx,back,units))return;if(!reducedMotion.matches&&fx.kind==='CURRENT'&&fx.talent==='GYRO'&&fx.value<0&&!fx.radius){if(!back)nodeLink(ctx,fx,effects,units,magneticPorts);return}if(frontierEffect(fx,back,units)) return;
    if(!back && fx.kind==='BLOCK' && fx.depleted===undefined) {
      const holder=unitById(units,fx.actorId);
      const charged=fx.talent==='PHASE_GUARD'||fx.talent==='MISSILE_SALVO';
      fx.depleted=!!holder && !depleted.has(holder.id) && fx.talent!=='BLOOD_SWORD' && fx.talent!=='PRAYER' &&
        (charged?holder.blockCharges===0:holder.barrier===0);
      if(fx.depleted) depleted.add(holder.id);
    }
    if (fx.kind==='ARM') {
      if(back) return;
      const vehicle=unitById(units,fx.actorId);
      if(!vehicle?.fuse || vehicle.hp<=0) return;
      fx.x=vehicle.x;
      fx.y=floorY(vehicle.y);
    }
    if (fx.kind==='CAST' && reserveCue(fx.kind,fx.talent)) {
      if(back) return;
      const caster=unitById(units,fx.actorId);
      if(!caster?.recruitPose || caster.hp<=0) return;
      fx.x=caster.x;
      fx.y=floorY(caster.y);
    }
    if (fx.kind==='SUPPLY_OPEN') {
      if (back) paintSupplyBurst(ctx,fx,reducedMotion.matches);
      return;
    }
    if (fx.kind==='CHEST_OPEN'||fx.kind==='PIG_HIT') {
      if (!back) paintChestLoot(ctx,fx,reducedMotion.matches);
      return;
    }
    if (warden.effect(fx,back,reducedMotion.matches)) return;
    if (back && fx.kind==='BLOOD_STEP') {
      const unit=unitById(units,fx.actorId);
      const dx=fx.toX-fx.x, dy=fx.toY-fx.y;
      if (unit && fx.age<=fx.value/1000+.06) {
        const reached=((unit.x-fx.x)*dx+(floorY(unit.y)-fx.y)*dy)/(dx*dx+dy*dy);
        fx.traveled=Math.max(fx.traveled??0,clamp01(reached));
      }
      if (!reducedMotion.matches && fx.traveled>.05) {
        const pose=sprites.lookup(fx.side,fx.actor);
        const fit=characterHeights[fx.side][fx.actor]/(pose.bounds.bottom-pose.bounds.top+1);
        const facing=unit?.facing??(Math.sign(dx)||(fx.side===0?1:-1));
        const fade=1-clamp01(fx.age/fx.duration);
        for (const fraction of [0,.26,.52,.78]) {
          if (fraction+.08>fx.traveled) break;
          ctx.save();
          ctx.globalAlpha=(.38+fraction*.38)*fade;
          ctx.translate(Math.round(fx.x+dx*fraction),Math.round(fx.y+dy*fraction));
          ctx.scale(facing,1);
          ctx.drawImage(pose.ready,-ANCHOR_X*fit,-ANCHOR_Y*fit,CELL*fit,CELL*fit);
          ctx.restore();
        }
      }
    }
    if (!reserve.draw(fx,back) && !reinforcements.drawEffect(fx,back) && !solar.drawEffect(fx,back) && !threats.drawPerformance(fx,back)) visuals.drawEffect(fx,back);
  }

  function formationAt(unit) {
    if (!march) return 1;
    const delay=march.out?0:unit.y*.0006;
    const travel=clamp01((march.elapsed-delay)/(march.duration-delay));
    return march.out?1-travel**1.55:easeOut(travel);
  }

  // Rear socket belongs to the skull even when the first turret is destroyed.
  const collar=[
    '                11111111    ',
    '            11114587654311  ',
    '         111587542233335541 ',
    '       11476532211114564431 ',
    '     1145321146787642111231 ',
    '    14632114543222234651111 ',
    '   153211453111133211134421 ',
    '  143114431129aa92114521131 ',
    ' 14211452119abbba9145332111 ',
    ' 1311532119a99aa92134211451 ',
    ' 12114211999111211432114651 ',
    ' 19113211921132114321135541 ',
    ' 1a114211911465214211134321 ',
    ' 1b114311911354214311112211 ',
    ' 1a113211921121113321122341 ',
    ' 191122119a9112112321145421 ',
    ' 1211321119aaa9211232113211 ',
    '  131143211299a921123211141 ',
    '  1211244311122211123432111 ',
    '   13211254322211113454211  ',
    '    1221112355543343211121  ',
    '     112321112222111234211  ',
    '       11234432222344311    ',
    '         1111223332111      ',
    '             111111          ',
  ];
  const alloy=['','#100e1c','#252032','#473443','#6d4850','#966052','#c9895d','#ffb66a','#ffe3ae','#215188','#36caff','#ccffff'];
  const hotAlloy=[...alloy.slice(0,9),'#8a2030','#ff4627','#ffd69a'];
  function drawCollar(boost){
    const palette=boost?hotAlloy:alloy;
    for(let r=0;r<collar.length;r++)for(let c=0;c<collar[r].length;c++){
      const color=palette[parseInt(collar[r][c],12)];
      if(color){ctx.fillStyle=color;ctx.fillRect(-23+c*.55,-18+r*.55,.55,.55)}
    }
  }
  function drawSpine(units){
    for(const head of units){
      if(head.identity!=='WORM'||!head.hp)continue;
      const phase=reducedMotion.matches?0:head.distanceWalked*(head.boost ? .19 : .09);
      function join(prev,x,y,index){
        const h=floorY(prev.y)-(prev===head?11:9);
        const dx=x-prev.x,dy=y-h,len=Math.hypot(dx,dy);
        if(len<4||Math.max(prev.x,x)<-5||Math.min(prev.x,x)>325)return;
        ctx.save();
        ctx.translate(prev.x,h);
        ctx.rotate(Math.atan2(dy,dx));
        const hot=head.boost;
        ctx.fillStyle=hot?'#3d1120':'#101b38';ctx.fillRect(0,-1.5,len,3);
        for(let i=0;i<len;i++){
          const wave=Math.sin(phase+index+i*.48);
          const pulse=(i+index*7+phase*5)%16;
          const radius=Math.round(3+wave*2)*.5;
          for(const side of [-1,1]){
            const r=side*radius;
            ctx.fillStyle=hot?'#ff281c38':'#186bff38';ctx.fillRect(i,r-2,1.1,4);
            ctx.fillStyle=hot?'#dc1630':'#1856c2';ctx.fillRect(i,r-1,1.1,2);
            ctx.fillStyle=hot?'#ff6442':'#4ecbff';ctx.fillRect(i,r-.5,1.1,1);
            if(pulse<3){
              ctx.fillStyle=hot?'#ffda87':'#d7fbff';ctx.fillRect(i,r-.5,1,1);
              if(pulse<1)ctx.fillRect(i,r+side*1.5,1,.5);
            }
          }
        }
        ctx.restore();
      }
      let prev=head;
      for(const part of spinePath(head,units)){
        join(prev,part.x,floorY(part.y)-9,part.segment);
        prev=part;
      }
      if(head.tailX!=null){
        join(prev,head.tailX,floorY(head.tailY)-7,9);
        if(prev===head)paintTail(ctx,head,head,reducedMotion.matches);
      }
    }
  }
  function formationX(unit,formation=formationAt(unit)) {
    const gate=unit.side===0?-16:336;
    return gate+(unit.x-gate)*formation;
  }

  let warmJob=null;
  function* warmFrames(state) {
    const terrain=state.arena??'COURTYARD',dark=state.weather==='ECLIPSE';
    const models=new Map();
    for(const unit of state.units) {
      if(unit.side===2 || unit.pickup || unit.treasure || unit.segment || !(unit.art<32)) continue;
      models.set(sprites.lookup(unit.side,unit.art),unit);
    }
    for(const [pose] of models) {
      prepareGrounding(pose.impact,terrain,dark);
      yield;
      hitMask(pose.ready);
      yield;
    }
    if(!reducedMotion.matches) yield* warmPoses(models,terrain,dark);
    yield* visuals.warmEffects(state.units);
    if(reducedMotion.matches) return;
    for(const [pose,unit] of models) {
      if(unit.identity==='CAPACITOR'||(unit.side===0&&unit.art===1)) continue;
      // Some models composite their walking pose from the base sprite and the stride.
      for(let i=0;i<pose.walk.length;i++) {
        const pace=i*pose.gait/pose.walk.length;
        const frame=batchPose(unit,pose,pose.walk[i],[],i/16,true,pace,[]);
        prepareGrounding(frame,terrain,dark);
        yield;
      }
    }
  }

  function* warmPoses(models,terrain,dark) {
    // Populate the actual pose cache for the two most frequent cold-start misses.
    // Use a local event, never emit a combat cue or mutate battle state.
    for(const attack of [false,true]) for(const [pose,unit] of models) {
      const core=unit.identity==='CAPACITOR';
      if(!core && !(unit.side===0 && unit.art===1)) continue;
      const cast={actorId:unit.id,kind:core?'CURRENT':'ARROW',talent:unit.talent,
        age:core ? .1 : 0,duration:.2};
      const events=attack?[cast]:[];
      for(let i=0;i<16;i++) {
        const frame=batchPose(unit,pose,pose.ready,events,i/16,true,0,[]);
        prepareGrounding(frame,terrain,dark);
        yield;
      }
    }
  }

  function warmBattle(state) {
    if(warmJob!==null) return;
    const jobs=warmFrames(state);
    // Busy scout animations can leave Chrome without a single idle callback.
    function schedule() {
      warmJob=typeof requestIdleCallback==='function'
        ?requestIdleCallback(prepare,{timeout:32}) : setTimeout(prepare,32);
    }
    function prepare(deadline) {
      const timedOut=!deadline || deadline.didTimeout;
      if(march && timedOut) { schedule(); return; }
      const until=performance.now()+1.2;
      for(let i=0;i<5 && (timedOut || deadline.timeRemaining()>2) && performance.now()<until;i++) {
        if(jobs.next().done) { warmJob=null; return; }
      }
      schedule();
    }
    schedule();
  }
  return {
    warmBattle,
    emit,
    get casts() { return castQueues.flatMap(queue=>queue.visible); },
    marchIn(){ if (!reducedMotion.matches) march={out:false,elapsed:0,duration:.79}; },
    marchOut(){ march={out:true,elapsed:0,duration:.54}; },
    celebrate(net) {
      for (let i=effects.length-1;i>=0;i--) if(completedMotion.has(effects[i].kind)) effects.splice(i,1);
      stages.clear();
      actionStages.clear();
      emit('RESULT',160,78,0,0,.96,'CLASSIC',net);
    },
    get marching() { return march!==null; },
    get pauseLeft() { return reducedMotion.matches?0:stop; },
    get stopped() { return this.pauseLeft>0; },
    get active() { return march!==null || effects.length>0 || castQueues.some(queue=>queue.visible.length>0); },
    tickCombat(dt) { arrivals.length=0;ageEffects(dt,true); },
    tick(dt) {
      effectTime+=dt;
      trauma=Math.max(0,trauma-dt*4.6);
      stop=Math.max(0,stop-dt);
      impactCooldown=Math.max(0,impactCooldown-dt);
      if (march) {
        march.elapsed+=dt;
        if (march.elapsed>=march.duration || reducedMotion.matches) march=null;
      }
      ageEffects(dt,false);
      for (const {visible,waiting} of castQueues) {
        for (const cast of visible) {
          cast.life-=dt;
          if (cast.life<=castFade) cast.leaving=true;
        }
        while (visible[0]?.life<=0) visible.shift();
        while (visible.length<3 && waiting.length) visible.push(waiting.shift());
        if (visible.length===3 && waiting.length) fadeCast(visible[0]);
      }
    },
    clear(){
      if(warmJob!==null) {
        if(typeof requestIdleCallback==='function') cancelIdleCallback(warmJob);
        else clearTimeout(warmJob);
        warmJob=null;
      }
      meterPool.length=meters.length=channeling.length=0;
      lastDescent.clear();
      footprints.clear();
      ripples.length=0;
      effects.length=0;
        swordEchoes.clear();
        rollStops.clear();
      stages.clear();
      actionStages.clear();
      swallowed.clear();
      for (const {visible,waiting} of castQueues) { visible.length=0; waiting.length=0; }
      march=null; trauma=0; stop=0; impactCooldown=0;
    },
    draw(state, animationTime = state.time, hideUnits = false) {
      unitsById.clear();
      magneticPorts.clear();meters.length=0;prepareTerrain(state.arena??'COURTYARD',state.weather==='ECLIPSE');
      const amount=reducedMotion.matches?0:trauma**2;
      const dx=Math.round(Math.sin(effectTime*109)*amount*4);
      const dy=Math.round(Math.sin(effectTime*133)*amount*3);
      ctx.setTransform(1,0,0,1,0,0);
      if (amount) ctx.drawImage(terrain,dx-4,dy-3,canvas.width+8,canvas.height+6);
      else ctx.drawImage(terrain,0,0);
      if(terrainName!=='COURTYARD')air(ctx,terrainName,reducedMotion.matches?0:animationTime);if(terrainName==='COURTYARD') sky(ctx,reducedMotion.matches?0:animationTime);ctx.scale(canvas.width/320,canvas.height/156);
      ctx.save();
      ctx.translate(dx/2,dy/2);
      paintBattlefieldGround(ctx,state,animationTime,reducedMotion.matches);
      ctx.fillStyle=ambient;
      ctx.fillRect(-3,-3,326,162);
      const bolts=state.phase==='FIGHT'?state.weatherBolts??[]:[];
      if (state.fogSight) paintFogSight(state.fogSight,hideUnits?[]:state.units,formationX,state.supports,bolts);
      waterTime=null;
      if (terrainName==='FOG' && !hideUnits && !reducedMotion.matches && state.phase==='FIGHT') drawRipples(state.time);
      paintWeatherGround(ctx,bolts);
      for (const effect of state.supports) paintSupportGround(ctx,effect,reducedMotion.matches,state.units);
      warden.arrival(state.wardenArrival,false,reducedMotion.matches);
      let wardenCasting=false;
      if (state.phase==='FIGHT') {
        for (const repairer of state.units) {
          if (!repairer.nanoLinks?.length) continue;
          const startY=floorY(repairer.y)-13;const model=sprites.lookup(repairer.side,repairer.art);const linkedPose=reducedMotion.matches?null:machinePose(repairer,model,effects,animationTime,repairer.moving,repairer.distanceWalked);
          for (const id of repairer.nanoLinks) {
            const ally=unitById(state.units,id);
            if (!ally || ally.hp<=0) continue;
            const endY=floorY(ally.y)-10;if(!reducedMotion.matches){mend(ctx,repairer,ally,animationTime,floorY(repairer.y),endY,linkedPose,characterHeights[repairer.side][repairer.art]/(model.bounds.bottom-model.bounds.top+1));continue}
            ctx.beginPath();
            ctx.moveTo(repairer.x,startY);
            const bend=Math.min(14,Math.abs(ally.x-repairer.x)*.18);
            ctx.quadraticCurveTo((repairer.x+ally.x)/2,(startY+endY)/2-bend,ally.x,endY);
            ctx.strokeStyle='#4dedc26b';
            ctx.lineWidth=2.4;
            ctx.stroke();
            ctx.strokeStyle='#ccfff4b0';
            ctx.lineWidth=.7;
            ctx.stroke();
            if (!reducedMotion.matches) {
              const progress=(animationTime*1.55+id*.17)%1;
              const px=repairer.x+(ally.x-repairer.x)*progress;
              const py=startY+(endY-startY)*progress-2*bend*progress*(1-progress);
              fill(px-2,py,5,1,'#bcffdc');
              fill(px,py-2,1,5,'#e2fff6');
            }
          }
        }

        reinforcements.fields(state,effectTime);
        for (const zone of state.hazards) {
          if(zone.talent==='HAWK')fuelFire(ctx,zone,reducedMotion.matches);
          else if(zone.talent==='VENOM'&&!reducedMotion.matches)venomMist(ctx,zone,effectTime);
          else if(!solar.drawZone(zone,effectTime)) visuals.drawZone(zone,effectTime);
        }
        for (const [index,warning] of state.warnings.entries()) {
          const overlap=state.warnings.some((other,i)=>i<index&&other.shape===warning.shape&&
            (warning.shape==='CIRCLE'||other.talent===warning.talent)&&other.side===warning.side&&
            Math.hypot(other.toX-warning.toX,other.toY-warning.toY)<warning.radius*.64);
          if (warden.warning(warning,reducedMotion.matches,overlap)) {
            if(warning.talent==='ECLIPSE_WARDEN')wardenCasting=warning.progress;
            continue;
          }
          threats.drawWarning(warning,overlap);
        }
        for (const fx of effects) if (fx.kind==='MISSILE') {
          threats.drawWarning({shape:'CIRCLE',toX:fx.toX,toY:fx.worldToY,radius:19,side:fx.side,
            progress:clamp01(fx.age/fx.duration),quiet:true});
        }
        channeling.length=0;
        for(const unit of state.units) if(unit.praying&&unit.hp>0) channeling.push(unit);
        for (const [index,unit] of channeling.entries()) {
          const overlap=channeling.some((other,i)=>i<index && Math.hypot(unit.x-other.x,unit.y-other.y)<35);
          wards.drawPrayer(unit.x,floorY(unit.y),unit.prayerLeft,animationTime,overlap);
        }
      }
      if (march) visuals.drawGate(march.elapsed/march.duration,march.out);
      for (const fx of effects) if (fx.prominent) paintEffect(fx,true,state.units);
      if(!reducedMotion.matches)follow(effects,state.units,floorY);if(!reducedMotion.matches)for(const fx of effects){eventLight(ctx,fx,sprites);floorLight(ctx,fx,terrainName!=='MINES');spellLight(ctx,fx);}const cover=(state.cover??[]).slice().sort((a,b)=>a.y-b.y);
      if(!hideUnits) for(const [x,y] of state.nodes??[]) {
        if(reducedMotion.matches)ctx.drawImage(sprites.magneticNode,x-8,floorY(y)-8,16,10);else {
          const cy=drawNode(ctx,sprites.magneticNode,x,floorY(y),y,state.units,effects,animationTime,terrainName!=='MINES');
          magneticPorts.set(x+':'+floorY(y),cy);
        }
      }
      gatherLights(state.hazards);
      coveredPoses.length=0;
      let rock=0;
      if(!hideUnits&&!march)drawSpine(state.units);
      if (!hideUnits) for(const unit of packLayers(state.units,ctx,floorY,march,reducedMotion.matches).sort((a,b)=>a.y-b.y||(b.segment||0)-(a.segment||0))) {
        if(unit.segment){
          const head=unitById(state.units,unit.parentId);
          if(!unit.hp||!head?.hp||march||unit.x < -24||unit.x > 344)continue;
          if(unit.segment===head.lastSegment&&head.tailX!=null)paintTail(ctx,head,unit,reducedMotion.matches);
        }
        while(rock<cover.length && cover[rock].y<=unit.y) paintCover(ctx,cover[rock++],eclipsed,coveredPoses);
        if(unit.paintPack){unit.paintPack();continue}
        if (unit.pickup) {
          if (unit.pickup==='SUPPLY_DROP' && unit.arrival>0) lastDescent.set(unit.id,state.time);
          const landed=state.time-(lastDescent.get(unit.id)??-1);
          paintPickup(ctx,pickupSheets[unit.pickup],unit,state.time,reducedMotion.matches,landed);
        }
        else if (unit.treasure) paintChest(ctx,chestSheet,unit,state.time,reducedMotion.matches);
        else if (unit.side===2) warden.unit(unit,wardenCasting,reducedMotion.matches,animationTime);
        else paintUnit(unit.segment&&unit.phaseOut?{...unit,phaseOut:false}:unit,animationTime,state.warnings,cover,rock);
        if (unit.supplyBuff>0 && unit.hp>0) paintSupplyBoost(ctx,unit,reducedMotion.matches);
      }

      while(rock<cover.length) paintCover(ctx,cover[rock++],eclipsed,coveredPoses);
      if (eclipsed) {
        ctx.fillStyle=dusk;
        ctx.fillRect(-3,-3,326,162);
      }
      depleted.clear();
      for (const fx of effects) if (!fx.prominent) paintEffect(fx,false,state.units);
      let settlement;
      for (const fx of effects) {
        if (fx.kind==='RESULT') settlement=fx;
        else if (fx.prominent) paintEffect(fx,false,state.units);
      }
      if(terrainName!=='COURTYARD')foreground(ctx,terrainName,reducedMotion.matches?0:animationTime);
      if(state.phase==='FIGHT'&&state.time>=45) visuals.drawRing(state.ring,effectTime);
      if(!hideUnits&&!march)for(const head of state.units){
        if(head.identity!=='WORM'||!head.hp)continue;
        const locked=head.mode==='LOCK';
        ctx.save();
        if(locked){
          ctx.translate(head.x,floorY(head.y)-11);
          const dx=Math.cos(head.angle),dy=.73*Math.sin(head.angle);
          ctx.rotate(Math.atan2(dy,dx));
          const reach=head.beamLength*Math.hypot(dx,dy);
          ctx.fillStyle='#239bff30';ctx.fillRect(10,-5,reach-10,10);
          for(let i=12;i<reach;i+=6){
            ctx.fillStyle='#83ecff';ctx.fillRect(i,-5,4,.7);ctx.fillRect(i,4,4,.7);
          }
          ctx.fillStyle='#e8ffff';ctx.fillRect(10,-.5,Math.max(0,reach-10)*clamp01(1-head.timer/.42),1);
        }else if(head.markedId!=null){
          const target=unitById(state.units,head.markedId);
          if(target?.hp){
            ctx.translate(target.x,floorY(target.y)-17);
            for(let i=0;i<4;i++){
              ctx.rotate(Math.PI/2);
              ctx.fillStyle='#13244d';ctx.fillRect(-4,-14,8,3);
              ctx.fillStyle='#38dcff';ctx.fillRect(-3,-13,6,1);ctx.fillRect(-.5,-13,1,4);
            }
            ctx.fillStyle='#08204c';ctx.fillRect(-3,-22,6,5);
            ctx.fillStyle='#5aedff';ctx.fillRect(-2,-21,4,2);
          }
        }
        ctx.restore();
      }

      if(terrainName==='COURTYARD')frameCity(ctx,reducedMotion.matches?0:animationTime);for (const effect of state.supports) paintSupportSky(ctx,effect,reducedMotion.matches,cruiser);
      warden.arrival(state.wardenArrival,true,reducedMotion.matches);
      if (state.phase==='FIGHT') for (const warning of state.warnings) warden.falling(warning,reducedMotion.matches);
      if (!hideUnits && state.phase!=='SETTLED' && state.phase!=='FINAL') {
        paintWeatherSky(ctx,state,animationTime,reducedMotion.matches);
      }
      layoutMeters(meters);
      for (const meter of meters) drawHealthMeter(meter);
      ctx.restore();
      if (settlement) visuals.drawEffect(settlement,false);
    },
  };
}
