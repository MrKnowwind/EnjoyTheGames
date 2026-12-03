const palette = [
  ['#26385d','#428ca1','#79f3fc','#e2fcff'], ['#342b58','#874fba','#e4a9ff','#fff0ca'],
];
const tech = new Set(['FROST','ASH_WHEEL','QUAKE','VOLLEY','MENDER','DUSK_SHOT','BULWARK','RAGE']);
const bosses = new Set(['QUAKE','VOLLEY','WILDFIRE','NIGHTFALL','BULWARK','RAGE','BLOODAXE','EXECUTE']);
const castLabels = {REBIRTH:'二阶段',DEATHRATTLE:'亡语',RAGE:'狂暴',BOSS_SKILL:'首领技'};
const stampFrames = {
  arc:[0,0,38,38], panel:[64,0,28,44], flame:[128,0,38,56],
  seal:[0,64,60,34], ember:[64,64,24,24], shieldHit:[128,64,28,32],
};
const TAU = Math.PI * 2;
const clamp01 = value => Math.min(1,Math.max(0,value));
const easeOut = value => 1-(1-value)**3;
// Keep every unit's ground contact below the arena's rear wall.
const floorY = y => 38 + y * .73;

const CELL = 88;
const ANCHOR_X = 42;
const ANCHOR_Y = 78;
const makeCanvas = (width, height) => Object.assign(document.createElement('canvas'), {width,height});
const stride = [-3,0,3,0];
const flying = new Set([1,5]);
const tracked = new Set([3,14]);
const legged = new Set([0,2,4,12,15,16,17,18,19,20,23,26,27]);

function footing(frame) {
  const data=frame.getContext('2d').getImageData(0,0,CELL,CELL).data;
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

export function loadSprites(atlas) {
  const fighters = Array.from({length:28},(_,i) => {
    const keys = [0,1].map(index => {
      const key = makeCanvas(CELL,CELL);
      const ctx = key.getContext('2d');
      ctx.drawImage(atlas, ((i*2+index)%8)*CELL, Math.floor((i*2+index)/8)*CELL, CELL,CELL,0,0,CELL,CELL);
      return key;
    });
    const [ready,impact] = keys;
    const compose = (x,y,angle) => {
      const frame = makeCanvas(CELL,CELL);
      const ctx = frame.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.translate(ANCHOR_X+x,ANCHOR_Y-4+y);
      ctx.rotate(angle*Math.PI/180);
      ctx.drawImage(ready,-ANCHOR_X,-ANCHOR_Y+4);
      return frame;
    };
    const walk = stride.map((step,index) => {
      if (flying.has(i)) return compose(step,index%2?-3:-1,step);
      if (tracked.has(i)) return compose(0,index%2?-1:0,step*.3);
      if (!legged.has(i)) return compose(step*.28,index%2?-2:0,step*.9);
      const frame=makeCanvas(CELL,CELL);
      const ctx=frame.getContext('2d');
      const passing=index%2;
      const hip=i===20?59:65;
      const split=ANCHOR_X;
      ctx.drawImage(ready,0,0,CELL,hip+2,0,-passing,CELL,hip+2);
      ctx.drawImage(ready,0,hip,split,CELL-hip,-step,-passing+hip-Number(index===1)*2,split,CELL-hip);
      ctx.drawImage(ready,split,hip,CELL-split,CELL-hip,split+step,-passing+hip-Number(index===3)*2,CELL-split,CELL-hip);
      return frame;
    });
    const registration=flying.has(i)?0:Math.max(-8,Math.min(8,footing(ready)-footing(impact)));
    return {ready,impact,registration,idle:compose(0,-1,0),walk,windup:compose(-2,1,-4),
      charge:compose(-5,2,-8),recover:compose(1,0,3)};
  });
  const lookup = (side, art) => {
    if (art<6) return fighters[side*6+art];
    if (art===6) return fighters[12+side];
    return fighters[14+side*7+art-7];
  };
  const portrait = (side, art, mirrored=false) => {
    const icon = makeCanvas(CELL,CELL);
    icon.setAttribute('aria-hidden','true');
    const ctx=icon.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    if(mirrored){ctx.translate(CELL,0);ctx.scale(-1,1);}
    ctx.drawImage(lookup(side,art).ready,0,0);
    return icon;
  };
  return {lookup, portrait};
}
export function makeArena(canvas, background, sprites, reducedMotion, effectsAtlas) {
  const ctx = canvas.getContext('2d',{alpha:false});
  ctx.imageSmoothingEnabled = false;
  const terrain = document.createElement('canvas');
  terrain.width = canvas.width;
  terrain.height = canvas.height;
  const flat = terrain.getContext('2d');
  flat.imageSmoothingEnabled=false;
  const scale = Math.max(canvas.width/background.width, canvas.height/background.height);
  const w = background.width*scale, h = background.height*scale;
  flat.drawImage(background,(canvas.width-w)/2,(canvas.height-h)/2,w,h);
  flat.fillStyle='#24182b32';
  flat.fillRect(0,0,canvas.width,canvas.height);
  const effects=[];
  const castQueues=Array.from({length:2},()=>({visible:[],waiting:[]}));
  const castFade=.18;
  let march=null;
  let trauma=0;
  let stop=0;
  let impactCooldown=0;
  let effectTime=0;
  const hasEffectsAtlas=()=>effectsAtlas?.complete && effectsAtlas.naturalWidth>0;
  const fill = (x,y,w,h,tint) => {
    ctx.fillStyle=tint;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  };
  function circle(x,y,r,n,rotation=0) {
    ctx.beginPath();
    for (let i=0;i<=n;i++) {
      const angle=i*TAU/n+rotation;
      const a=Math.round(x+Math.cos(angle)*r);
      const b=Math.round(y+Math.sin(angle)*r*.52);
      if(i===0)ctx.moveTo(a,b); else ctx.lineTo(a,b);
    }
    ctx.stroke();
  }
  function emit(kind,x,y,toX,toY,life,talent,value,side=-1,actor=-1) {
    const special = kind==='WINDUP'||kind==='SIGNATURE'||kind==='BOSS_SKILL';
    const notice = castLabels[kind];
    if ((kind==='CAST' || notice) && talent!=='CLASSIC') {
      const cast={talent,actor,side:side<0?(tech.has(talent)?0:1):side,label:notice,life:1.8,leaving:false};
      const {visible,waiting}=castQueues[cast.side];
      if (visible.length<3) visible.push(cast);
      else {
        fadeCast(visible[0]);
        waiting.push(cast);
        if (waiting.length>3) waiting.shift();
      }
    }
    if (kind==='CAST') return;
    if (!reducedMotion.matches && (kind==='CRIT'||kind==='REBIRTH'||(kind==='SIGNATURE'&&bosses.has(talent))) && impactCooldown===0) {
      trauma=Math.max(trauma,kind==='CRIT'?.52:.88);
      stop=kind==='CRIT'?.038:.06;
      impactCooldown=.23;
    }
    if (effects.length >= 160 || (reducedMotion.matches && !special && !['CRIT','HIT','BLOCK','HEAL','REBIRTH','SILENCE','RAGE','DEATHRATTLE','RING','FRENZY'].includes(kind))) return;
    const duration = life || (kind==='SIGNATURE'?(talent==='RAGE'?.36+value*.045:bosses.has(talent)?.86:.58):
      ['FALL','CRIT','HEAL'].includes(kind)?.54:kind==='SWING'?.17:.28);
    effects.push({kind,x,y:floorY(y),toX,toY:floorY(toY),talent,value,side,duration,age:0,seed:Math.random()*100});
  }
  function fadeCast(cast) {
    cast.life=Math.min(cast.life,castFade);
    cast.leaving=true;
  }
  function stroke(x,y,toX,toY,color,width) {
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.beginPath(); ctx.moveTo(Math.round(x),Math.round(y)); ctx.lineTo(Math.round(toX),Math.round(toY)); ctx.stroke();
  }

  function stamp(name,x,y,width,height,flip=false) {
    if (!hasEffectsAtlas()) return;
    const w=Math.max(1,Math.round(width)), h=Math.max(1,Math.round(height));
    const left=Math.round(x-w/2), top=Math.round(y);
    if (flip) {
      ctx.save();
      ctx.translate(left+w,top);
      ctx.scale(-1,1);
      ctx.drawImage(effectsAtlas,...stampFrames[name],0,0,w,h);
      ctx.restore();
    } else ctx.drawImage(effectsAtlas,...stampFrames[name],left,top,w,h);
  }

  function sparks(x,y,t,seed,count,range,tint) {
    const distance=easeOut(t);
    for(let i=0;i<count;i++) {
      const a=seed+i*2.39996;
      const velocity=range*(.38+(i*7%11)*.062);
      const u=x+Math.cos(a)*velocity*distance;
      const v=y+Math.sin(a)*velocity*.72*distance+t*t*8;
      const size=i%4===0&&t<.44?2:1;
      fill(u,v,size+Number(i%3===1),size,i%4===1?'#fff4cd':tint);
    }
  }

  function chainArc({x,y,toX,toY,age,value,seed}) {
    const reduced=reducedMotion.matches;
    const elapsed=age-(reduced?0:value*.045);
    if (elapsed<0 || elapsed>=.36) return;
    const t=elapsed/.36;
    const dx=x-toX, dy=y-toY;
    const length=Math.hypot(dx,dy)||1;
    const segments=Math.min(10,Math.max(3,Math.ceil(length/8)));
    const flicker=reduced?0:Math.floor(elapsed*18);
    ctx.save();
    ctx.globalAlpha=(1-t)**.7;
    ctx.lineJoin='bevel';
    ctx.beginPath();
    ctx.moveTo(Math.round(toX)+.5,Math.round(toY-12)+.5);
    for (let i=1;i<segments;i++) {
      const part=i/segments;
      const zig=(Math.sin(seed+i*15.17+flicker*8.56)*2.5+(i%2?2.4:-2.4))*Math.sin(Math.PI*part);
      ctx.lineTo(Math.round(toX+dx*part-dy/length*zig)+.5, Math.round(toY-12+dy*part+dx/length*zig)+.5);
    }
    ctx.lineTo(Math.round(x)+.5,Math.round(y-12)+.5);
    ctx.strokeStyle='#153e54'; ctx.lineWidth=4; ctx.stroke();
    ctx.strokeStyle='#49dff0'; ctx.lineWidth=2.3; ctx.stroke();
    ctx.strokeStyle='#e9fff9'; ctx.lineWidth=1; ctx.stroke();
    const burst=reduced?16:12+11*easeOut(t);
    stamp('arc',x,y-12-burst/2,burst,burst,value%2===1);
    if (!reduced) sparks(x,y-12,t,seed,5,15,'#80dbf0');
    ctx.restore();
  }

  function pyreFlash({x,y,age,seed}) {
    const reduced=reducedMotion.matches;
    const t=(age-.07)/.64;
    if (t<0 || t>=1) return;
    const rise=easeOut(clamp01(t/.18));
    const fall=1-easeOut(clamp01((t-.42)/.58))*.87;
    const height=reduced?32:44*rise*fall;
    const width=reduced?21:24+9*rise;
    ctx.save();
    ctx.globalAlpha=(reduced?.74:1)*rise*(1-t**2);
    stamp('flame',x,y-height+2,width,height);
    if (!reduced) {
      stamp('flame',x-16,y-height*.62-2,width*.56,height*.62,true);
      stamp('flame',x+15,y-height*.51+4,width*.51,height*.51);
      sparks(x,y-14,t,seed,10,31,'#ffae56');
    }
    ctx.restore();
  }
  function effect(fx,back) {
    const {kind,x,y,toX,toY,age,duration,talent,value,side,seed}=fx;
    const t=Math.min(1,age/duration);
    if (kind==='SIGNATURE' && talent==='RAGE') {
      if (!back) chainArc(fx);
      return;
    }
    if (kind==='BOSS_SKILL' && (talent==='PYRE' || talent==='BULKHEAD') && hasEffectsAtlas()) {
      if (!back && talent==='PYRE') pyreFlash(fx);
      if (!back && talent==='BULKHEAD' && t<.32) {
        ctx.save();
        ctx.globalAlpha=.7*(1-t/.32);
        stamp('shieldHit',toX,toY-26,13,15);
        ctx.restore();
      }
      return;
    }
    if (kind==='BLOCK' && talent==='BULKHEAD' && hasEffectsAtlas()) {
      if (back) return;
      const direction=Math.sign(toX-x)||1;
      const impactX=x+direction*9;
      const size=15+6*easeOut(t);
      ctx.save();
      ctx.globalAlpha=1-t;
      stamp('shieldHit',impactX,y-11-size/2,size,size*1.14,direction<0);
      if (!reducedMotion.matches) sparks(impactX,y-11,t,seed,6,17,'#77edfa');
      ctx.restore();
      return;
    }
    const isTech=side<0?tech.has(talent):side===0;
    const big=bosses.has(talent);
    const tint=talent==='MENDER'?'#95ffd5':talent==='VENOM'?'#b0ed79':talent==='BLOODAXE'?'#ff846e':
      talent==='EXECUTE'?'#ffdc8d':talent==='RIME_GUARD'?'#bdf6ff':isTech?'#72edff':'#e8a7ff';
    ctx.save();
    ctx.globalAlpha=1-t*.85;
    ctx.strokeStyle=tint;
    ctx.lineWidth=1;
    if (back && (kind==='WINDUP'||kind==='SIGNATURE')) {
      const r=(big?29:18)*(kind==='WINDUP'?.98-t*.64:.4+t);
      if(isTech) {
        circle(x,y,r,4,0); circle(x,y,r*.76,4,0);
        for(let i=0;i<4;i++) {
          const a=i*TAU/4;
          fill(x+Math.cos(a)*r-1,y+Math.sin(a)*r*.52-1,3,3,'#b8faff');
        }
      } else {
        circle(x,y,r,12,t*.6); circle(x,y,r*.7,6,-t);
        for(let i=0;i<6;i++) {
          const a=i*TAU/6+t;
          const u=x+Math.cos(a)*r, v=y+Math.sin(a)*r*.52;
          fill(u,v,2,2,'#ffdb8a'); fill(u+2,v-3,1,2,tint);
        }
      }
    }
    if (!back && kind==='SIGNATURE') {
      const count=big?22:12;
      if (['FROST','QUAKE','BULWARK','WARD'].includes(talent)) {
        const r=(big?35:21)*t;
        ctx.strokeStyle='#a5f6ff';
        ctx.strokeRect(Math.round(x-r),Math.round(y-r*.34),Math.round(r*2),Math.round(r*.68));
        for(let i=0;i<5;i++) fill(x-r+i*r*.5,y-r*.34,2,3,'#ccfbff');
      } else if (['ASH_WHEEL','BLOODAXE','RAM'].includes(talent)) {
        const direction=x>=toX?1:-1;
        ctx.beginPath();
        ctx.ellipse(x-direction*4,y-10,8+t*12,7+t*4,0,-1.1+direction*.4,1.4+direction*.4);
        ctx.stroke();
        fill(x+direction*(5+t*12),y-13,3,2,'#fff2c1');
      } else if (['ROSE_GUARD','ECLIPSE','RIME_GUARD','VENOM'].includes(talent)) {
        const petal=talent==='ROSE_GUARD';
        ctx.strokeStyle=petal?'#ffacd6':tint;
        for(let i=0;i<(petal?5:3);i++) {
          const angle=i*TAU/(petal?5:3)+t*2;
          circle(x+Math.cos(angle)*7,y-12+Math.sin(angle)*6,3+t*4,4,angle);
        }
      } else if (talent==='DUSK_SHOT' || talent==='PIERCE') {
        stroke(toX,toY-13,x,y-13,'#74eaff',1);
      } else if (talent==='MENDER' || talent==='AID') {
        for(let i=0;i<4;i++) {
          const dx=(i-1.5)*6;
          const dy=y-7-(i%2)*6-t*13;
          fill(x+dx-2,dy,5,1,tint); fill(x+dx,dy-2,1,5,tint);
        }
      }
      if (['VOLLEY','WILDFIRE','EMBER'].includes(talent)) {
        for(let i=0;i<(big?5:3);i++) {
          const u=x+(i-2)*6;
          const height=(1-t)**2*(34+(i%3)*11);
          fill(u,y-height,2,height,isTech?'#b5f9ff':'#fa9c70');
          if(t<.42)fill(u-2,y-height,6,3,'#fff2cb');
        }
      }
      sparks(x,y-7,t,seed,reducedMotion.matches?5:count,big?43:30,tint);
      if (big && t<.40) {
        ctx.strokeStyle='#fff1bc';
        circle(x,y,18+31*easeOut(t/.4),isTech?6:10);
      }
      if (!reducedMotion.matches && t<.17) {
        fill(x-2,y-13,4,4,'#fff9e2');
        fill(x-6,y-12,12,2,tint);
      }
      if (talent==='NIGHTFALL' || talent==='EXECUTE') {
        ctx.strokeStyle=talent==='NIGHTFALL'?'#f4c9ff':'#ffe8a5';
        ctx.beginPath(); ctx.moveTo(x-11,y-27); ctx.lineTo(x+10,y-2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x+10,y-25); ctx.lineTo(x-10,y-3); ctx.stroke();
      }
    }
    if (!back && ['ARROW','RUNE','DASH'].includes(kind)) {
      const u=x+(toX-x)*t, v=y+(toY-y)*t-12;
      const tail=kind==='DASH'?.47:kind==='RUNE'?.21:.34;
      const end=Math.max(0,t-tail);
      const trailX=x+(toX-x)*end, trailY=y+(toY-y)*end-12;
      const bolt=side===0?'#80dbf0':kind==='RUNE'?'#e1abff':'#ffc782';
      stroke(trailX,trailY,u,v,bolt,kind==='DASH'?2:1.4);
      fill(u-1,v-1,kind==='RUNE'?4:3,3,'#fff2c7');
      if (kind==='RUNE') fill(u-2,v,5,1,bolt);
    }
    if (!back && kind==='KNOCKBACK') {
      stroke(x,y-4,toX,toY-4,'#f6dfb1',2*(1-t));
      sparks(toX,toY-3,t,seed,7,20,'#e0b187');
    }
    if (!back && kind==='SILENCE' && t<.37) {
      ctx.strokeStyle='#f2a4e6';
      circle(x,y-14,8+7*t,6);
      stroke(x-6,y-18,x+6,y-10,'#ffd5ed',2);
    }
    if (!back && ['REBIRTH','RAGE','DEATHRATTLE'].includes(kind)) {
      const color=kind==='RAGE'?'#ff906a':kind==='DEATHRATTLE'?(talent==='VENOM'?'#badf61':'#83f2fc'):
        isTech?'#a0f6ff':'#ffe2a2';
      const sweep=easeOut(t);
      ctx.strokeStyle=color;
      ctx.lineWidth=kind==='REBIRTH'?2:1;
      circle(x,y,10+sweep*(kind==='REBIRTH'?38:26),isTech?6:12,sweep*.33);
      sparks(x,y-8,t,seed,reducedMotion.matches?6:kind==='REBIRTH'?28:15,kind==='REBIRTH'?53:29,color);
      if (kind==='REBIRTH' && t<.55) {
        const height=(1-t/.55)*37;
        fill(x-2,y-height,4,height,color);
        fill(x-5,y-height,10,2,'#fff4cf');
      }
    }
    if (kind==='BOSS_SKILL') {
      const energy=isTech?'#a3f8ff':'#ffd396';
      const r=13+26*easeOut(t);
      ctx.strokeStyle=energy;
      ctx.lineWidth=back?1.5:2;
      if (back) {
        circle(x,y,r,isTech?6:12,t*.66);
        circle(x,y,r*.72,4,-t*.55);
      } else {
        if (t<.38 && Math.hypot(x-toX,y-toY)>9) stroke(toX,toY-15,x,y-6,energy,2.5*(1-t));
        for(let i=0;i<6;i++) {
          const a=TAU*i/6+t*.6;
          const u=x+Math.cos(a)*r;
          const v=y+Math.sin(a)*r*.48;
          fill(u-1,v-2,3,5,energy);
          if (i%2===0) fill(u-2,v,5,1,'#fff3c9');
        }
        sparks(x,y-7,t,seed,reducedMotion.matches?5:23,40,energy);
      }
    }
    if (!back && (kind==='RING'||kind==='FRENZY')) {
      ctx.strokeStyle=kind==='RING'?'#f1c171':'#ff936e';
      ctx.lineWidth=2;
      circle(x,y,14+100*easeOut(t),kind==='RING'?4:12);
    }
    if (!back && kind==='SWING') {
      const direction=toX>=x?1:-1;
      const origin=x+direction*9;
      const up=-1.38+t*.8;
      const down=up+.84;
      ctx.save();
      ctx.translate(origin,y-11);
      ctx.scale(direction,1);
      for (const [width,radius,color] of [[3,14,'#f09b61'],[1.6,15,'#ffe8ae']]) {
        ctx.strokeStyle=color;
        ctx.lineWidth=width;
        ctx.beginPath();
        ctx.ellipse(0,0,radius,radius*.93,0,up,down);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (!back && ['HIT','CRIT','BLOCK','HEAL','FALL','FROST'].includes(kind)) {
      const tint=kind==='HEAL'?'#b0ffc5':kind==='CRIT'?'#ffda86':kind==='BLOCK'?'#9fe8ff':kind==='FALL'?'#d3ad96':'#f9efff';
      const count=kind==='CRIT'?15:kind==='FALL'?10:kind==='HIT'?4:7;
      sparks(x,y-(kind==='FALL'?3:11),t,seed,reducedMotion.matches?3:count,kind==='CRIT'?35:kind==='FALL'?25:16,tint);
      if (!reducedMotion.matches && kind==='CRIT' && t<.30) {
        const length=4+7*easeOut(t/.30);
        fill(x-length,y-13,length*2,2,tint);
        fill(x-1,y-13-length,2,length*2,'#fff7d4');
      }
      if (kind==='BLOCK' || kind==='FALL') {
        ctx.strokeStyle=tint;
        circle(x,y-(kind==='BLOCK'?9:0),6+16*easeOut(t),kind==='BLOCK'?6:12,
          kind==='BLOCK'?Math.PI/6:0);
      }
      if (['CRIT','HEAL'].includes(kind)) {
        const label=(kind==='HEAL'?'+':'')+value;
        ctx.fillStyle=tint;
        ctx.font=kind==='CRIT'?'bold 10px monospace':'bold 8px monospace';
        ctx.textAlign='center';
        ctx.strokeStyle='#281929';
        ctx.lineWidth=2;
        ctx.strokeText(label,x,y-19-easeOut(t)*10);
        ctx.fillText(label,x,y-19-easeOut(t)*10);
      }
    }
    if (!back && kind==='RESULT') {
      const tint=value>0?'#ffe69c':'#bea6dc';
      ctx.strokeStyle=tint;
      circle(x,y,13+44*easeOut(t),10);
      sparks(x,y-17,t,seed,value>0?34:15,value>0?86:62,tint);
    }
    ctx.restore();
  }
  function bulkheadPanel(unit,x,y,size,back) {
    const direction=back?-unit.facing:unit.facing;
    const deployment=1-unit.bulkheadDeploy;
    const latch=reducedMotion.matches?1:easeOut(clamp01((deployment-(back?0:.16))/.68));
    const height=size*(back?.72:.82);
    ctx.save();
    ctx.globalAlpha=latch*(back?.52:.83);
    stamp('panel',x+direction*size*(.82-.36*latch),y-height+1,size*.52,height,direction>0);
    ctx.restore();
  }

  function paintUnit(unit,time) {
    if (unit.fall>.38 || (march?.out && unit.hp<=0)) return;
    const size=[24,32,45][unit.tier];
    const [,,tint,white]=palette[unit.side];
    const y=floorY(unit.y);
    const pose=sprites.lookup(unit.side,unit.art);
    const reduced=reducedMotion.matches;
    const travel=march?clamp01((march.elapsed-(march.out?0:unit.y*.0006))/(march.duration-(march.out?0:unit.y*.0006))):1;
    const formation=march?.out?1-travel**1.55:easeOut(travel);
    const gate=unit.side===0?-16:336;
    const x=gate+(unit.x-gate)*formation;
    const walking=(march||unit.moving)&&!reduced;
    const attack=unit.recover>(unit.signature?.17:.10);
    const art=walking&&march?pose.walk[Math.floor(time*12+unit.x*.018)%4]
      : unit.windup>0 ? (unit.windup>(unit.signature?.23:.12)?pose.ready:unit.signature?pose.charge:pose.windup)
      : attack ? pose.impact : unit.recover>0 ? pose.recover
      : walking ? pose.walk[Math.floor(time*11+unit.x*.015)%4]
      : !reduced && Math.floor(time*3+unit.x*.16)%2 ? pose.idle : pose.ready;
    const facing=march?.out?(unit.side===0?-1:1):unit.facing;
    const hit=unit.hit/.13;
    const bump=reduced?0:-facing*hit*3;
    const lunge=attack&&!reduced?(unit.role<2||unit.role===5?facing:-facing)*
      (unit.signature?4:2)*unit.recover/.34:0;
    const bulkhead=formation>.92 && unit.hp>0 && unit.bulkheadShield && hasEffectsAtlas();
    if (bulkhead) bulkheadPanel(unit,x,y,size,true);
    ctx.save();
    ctx.globalAlpha=(unit.fall?1-unit.fall/.39:1)*clamp01(formation*3);
    ctx.fillStyle='#201425bd';
    ctx.beginPath(); ctx.ellipse(x,y,size*.3,Math.max(2,size*.09),0,0,TAU); ctx.fill();
    ctx.translate(Math.round((x+bump+lunge)*2)/2,Math.round((y+(reduced?0:unit.fall*15))*2)/2);
    ctx.scale(facing,1);
    if (unit.fall && !reduced) ctx.rotate(-Math.min(.53,unit.fall*1.8));
    if (unit.hit>.065 && !reduced) ctx.filter='brightness(1.6)';
    else if (unit.form===2) ctx.filter=unit.side===0?'brightness(1.16) saturate(1.28)':'brightness(1.15) sepia(.22) saturate(1.4)';
    const fit=size/60;
    const anchor=ANCHOR_X-(art===pose.impact?pose.registration:0);
    ctx.drawImage(art,-anchor*fit,-ANCHOR_Y*fit,CELL*fit,CELL*fit);
    ctx.restore();
    if (bulkhead) bulkheadPanel(unit,x,y,size,false);
    else if (formation>.92 && unit.hp>0 && unit.shield && unit.role!==0) {
      ctx.save();
      ctx.strokeStyle='#ffbfdfbb';
      circle(x,y-1,size*.37,8,Math.PI/8);
      ctx.restore();
    }
    if (formation>.92 && unit.hp>0) {
      const width=unit.tier===2?28:unit.tier===1?20:15;
      const origin=x-width/2;
      const hasEnergy=unit.charge!=='NONE';
      fill(origin-1,y+3,width+2,hasEnergy?5:3,'#241728');
      fill(origin,y+4,width,1,'#543649');
      fill(origin,y+4,width*unit.hp,1,unit.form===2?'#ffb377':unit.tier===2?white:tint);
      if (hasEnergy) {
        fill(origin,y+6,width,1,'#392f53');
        const energyTone=unit.silenced?'#de93cd':unit.energy>=1?'#ffe1a3':unit.charge==='FLOW'?'#ad96fd':'#78daff';
        fill(origin,y+6,width*unit.energy,1,energyTone);
      }
      if (hasEnergy && unit.silenced) stroke(x-3,y-size+1,x+3,y-size-4,'#f0aadd',1.5);
      else if (unit.enraged) fill(x-1,y-size,3,3,'#ff9e6e');
      if (unit.form===2) {
        fill(x-4,y-size-5,2,4,'#ffbd70');
        fill(x+2,y-size-5,2,4,'#ffbd70');
      }
    }
  }

  function pyreGround(x,y,radius,life) {
    const fade=clamp01(life/.45);
    const depth=radius*.73;
    ctx.save();
    ctx.globalAlpha=fade*.75;
    ctx.beginPath();
    ctx.ellipse(x,y,radius,depth,0,0,TAU);
    ctx.fillStyle='#642b23a8'; ctx.fill();
    ctx.strokeStyle='#d37843'; ctx.lineWidth=1; ctx.stroke();
    ctx.globalAlpha=fade*.64;
    const sealHeight=depth*1.55;
    stamp('seal',x,y-sealHeight/2,radius*1.85,sealHeight);
    if (!reducedMotion.matches) {
      for (let i=0;i<4;i++) {
        const phase=(effectTime*.62+i*.27)%1;
        const angle=i*2.39+x*.13;
        const distance=radius*(.32+i*.12);
        ctx.globalAlpha=fade*Math.sin(Math.PI*phase)*.63;
        stamp('ember',x+Math.cos(angle)*distance,y+Math.sin(angle)*distance*.73-phase*13-5,10,10,i%2===1);
      }
    }
    ctx.restore();
  }

  function drawGround(state) {
    if (state.phase!=='FIGHT' && state.phase!=='SCOUT') return;
    if (state.time>=45) {
      const inset=160*state.ring;
      const top=floorY(17+65*state.ring);
      const bottom=floorY(147-65*state.ring);
      const edge=floorY(17);
      ctx.fillStyle='#64551eb8';
      ctx.fillRect(0,edge,320,Math.max(0,top-edge));
      ctx.fillRect(0,bottom,320,156-bottom);
      ctx.fillRect(0,top,inset,bottom-top);
      ctx.fillRect(320-inset,top,inset,bottom-top);
      ctx.strokeStyle='#f3c468';
      ctx.lineWidth=1;
      ctx.strokeRect(Math.round(inset)+.5,Math.round(top)+.5,Math.max(0,319-Math.round(inset)*2),Math.max(0,Math.round(bottom-top)));
      if (!reducedMotion.matches) {
        for (let x=4;x<320;x+=8) {
          const y=edge+((x*13+Math.floor(effectTime*14))%(156-Math.floor(edge)));
          if (x<inset||x>320-inset||y<top||y>bottom) fill(x,y,2,1,'#c3ab537d');
        }
      }
    }
    for (const zone of state.hazards) {
      const x=zone.x, y=floorY(zone.y), radius=zone.radius;
      if (zone.talent==='PYRE' && hasEffectsAtlas()) {
        pyreGround(x,y,radius,zone.life);
        continue;
      }
      const techZone=zone.side===0;
      const color=zone.talent==='VENOM'?'#b6de65':techZone?'#7ce8eb':'#ffa973';
      ctx.save();
      ctx.globalAlpha=Math.min(.9,zone.life+.15);
      ctx.fillStyle=zone.talent==='VENOM'?'#53612586':techZone?'#1c667c72':'#923d4a84';
      ctx.beginPath(); ctx.ellipse(x,y,radius,radius*.67,0,0,TAU); ctx.fill();
      ctx.strokeStyle=color;
      ctx.lineWidth=1;
      ctx.setLineDash([3,3]);
      circle(x,y,radius,techZone?8:14,reducedMotion.matches?0:Math.floor(effectTime*8)*.12);
      ctx.setLineDash([]);
      for(let i=0;i<5;i++) {
        const angle=i*2.399+Math.floor(effectTime*5)*.12;
        const d=radius*(.3+i*.11);
        fill(x+Math.cos(angle)*d,y+Math.sin(angle)*d*.64-1,2,2,color);
      }
      ctx.restore();
    }
  }
  return {
    emit,
    get casts() { return castQueues.flatMap(queue=>queue.visible); },
    marchIn(){ if (!reducedMotion.matches) march={out:false,elapsed:0,duration:.59}; },
    marchOut(){ march={out:true,elapsed:0,duration:.39}; },
    celebrate(winner, net) {
      if (!reducedMotion.matches) emit('RESULT',winner<0?160:winner===0?98:222,99,0,0,.74,'CLASSIC',net);
    },
    get marching() { return march!==null; },
    get stopped() { return !reducedMotion.matches && stop>0; },
    get active() { return march!==null || effects.length>0 || castQueues.some(queue=>queue.visible.length>0); },
    tick(dt) {
      effectTime+=dt;
      trauma=Math.max(0,trauma-dt*4.6);
      stop=Math.max(0,stop-dt);
      impactCooldown=Math.max(0,impactCooldown-dt);
      if (march) {
        march.elapsed+=dt;
        if (march.elapsed>=march.duration || reducedMotion.matches) march=null;
      }
      for (let i=effects.length-1;i>=0;i--) {
        effects[i].age+=dt;
        if(effects[i].age>=effects[i].duration)effects.splice(i,1);
      }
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
      effects.length=0;
      for (const {visible,waiting} of castQueues) { visible.length=0; waiting.length=0; }
      march=null; trauma=0; stop=0; impactCooldown=0;
    },
    draw(state, animationTime = state.time) {
      const amount=reducedMotion.matches?0:trauma**2;
      const dx=Math.round(Math.sin(effectTime*109)*amount*4);
      const dy=Math.round(Math.sin(effectTime*133)*amount*3);
      ctx.setTransform(1,0,0,1,0,0);
      if (amount) ctx.drawImage(terrain,dx-4,dy-3,canvas.width+8,canvas.height+6);
      else ctx.drawImage(terrain,0,0);
      ctx.scale(canvas.width/320,canvas.height/156);
      ctx.translate(dx/2,dy/2);
      drawGround(state);
      if (march) {
        const pulse=Math.sin(clamp01(march.elapsed/march.duration)*Math.PI);
        for (const [side, color] of ['#79f3fc','#ffcda5'].entries()) {
          const x=side===0?0:320;
          ctx.globalAlpha=pulse*.34;
          fill(x+(side===0?1:-11),57,10,91,color);
          ctx.globalAlpha=pulse*.72;
          for(let y=64;y<145;y+=9)fill(x+(side===0?3:-6),y,3,5,color);
        }
        ctx.globalAlpha=1;
      }
      effects.forEach(fx=>effect(fx,true));
      state.units.slice().sort((a,b)=>a.y-b.y).forEach(unit=>paintUnit(unit,animationTime));
      effects.forEach(fx=>effect(fx,false));
    },
  };
}
