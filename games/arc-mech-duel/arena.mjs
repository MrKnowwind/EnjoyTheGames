const palette = [
  ['#26385d','#428ca1','#79f3fc','#e2fcff'], ['#342b58','#874fba','#e4a9ff','#fff0ca'],
];
const tech = new Set(['FROST','ASH_WHEEL','QUAKE','VOLLEY','MENDER','DUSK_SHOT','BULWARK','RAGE']);
const bosses = new Set(['QUAKE','VOLLEY','WILDFIRE','NIGHTFALL','BULWARK','RAGE','BLOODAXE','EXECUTE']);
const TAU = Math.PI * 2;
// Keep every unit's ground contact below the arena's rear wall.
const floorY = y => 38 + y * .73;

const CELL = 88;
const ANCHOR_X = 42;
const ANCHOR_Y = 78;
const makeCanvas = (width, height) => Object.assign(document.createElement('canvas'), {width,height});
const stride = [-3,0,3,0];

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
      if (i===1 || i===5) return compose(step,index%2?-3:-1,step);
      if (i===3 || i===14) return compose(step*.5,index%2?-1:0,0);
      const frame=makeCanvas(CELL,CELL);
      const ctx=frame.getContext('2d');
      const passing=index%2;
      const hip=64;
      const split=ANCHOR_X;
      ctx.drawImage(ready,0,0,CELL,hip,0,-passing,CELL,hip);
      ctx.drawImage(ready,0,hip,split,CELL-hip,-step,-passing+hip-Number(index===1)*2,split,CELL-hip);
      ctx.drawImage(ready,split,hip,CELL-split,CELL-hip,split+step,-passing+hip-Number(index===3)*2,CELL-split,CELL-hip);
      return frame;
    });
    return {ready,impact,idle:compose(0,-1,0),walk,windup:compose(-3,0,-5),
      charge:compose(-4,-2,-7),recover:compose(2,0,3)};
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
export function makeArena(canvas, background, sprites, reducedMotion) {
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
  const casts=[null,null];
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
  function emit(kind,x,y,toX,toY,life,talent,value) {
    const special = kind==='WINDUP'||kind==='SIGNATURE';
    if (special && talent!=='CLASSIC') {
      const side=tech.has(talent)?0:1;
      const current=casts[side];
      const charging=kind==='WINDUP';
      if (!current || !charging || current.charging) {
        casts[side]={talent,charging,life:charging?life:bosses.has(talent)?1.4:1};
      }
    }
    if (effects.length >= 180 || (reducedMotion.matches && !special && kind!=='HIT' && kind!=='CRIT')) return;
    const duration = life || (kind==='SIGNATURE'?(bosses.has(talent)?.82:.52):kind==='FALL'?.44:.28);
    effects.push({kind,x,y:floorY(y),toX,toY:floorY(toY),talent,value,duration,age:0,seed:Math.random()*100});
  }
  function effect(fx,back) {
    const {kind,x,y,toX,toY,age,duration,talent,value,seed}=fx;
    const t=Math.min(1,age/duration);
    const isTech=tech.has(talent);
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
      if (['FROST','QUAKE','BULWARK'].includes(talent)) {
        const r=(big?35:21)*t;
        ctx.strokeStyle='#a5f6ff';
        ctx.strokeRect(Math.round(x-r),Math.round(y-r*.34),Math.round(r*2),Math.round(r*.68));
        for(let i=0;i<5;i++) fill(x-r+i*r*.5,y-r*.34,2,3,'#ccfbff');
      } else if (talent==='ASH_WHEEL' || talent==='BLOODAXE') {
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
      } else if (talent==='RAGE' || talent==='DUSK_SHOT') {
        ctx.strokeStyle=talent==='RAGE'?'#d0f8ff':'#74eaff';
        ctx.beginPath();
        ctx.moveTo(toX,toY-13);
        for(let i=1;i<6;i++) {
          const part=i/6;
          const zig=talent==='RAGE'?(i%2?3:-3):0;
          ctx.lineTo(toX+(x-toX)*part,toY+(y-toY)*part-13+zig);
        }
        ctx.lineTo(x,y-13);
        ctx.stroke();
      } else if (talent==='MENDER') {
        for(let i=0;i<4;i++) {
          const dx=(i-1.5)*6;
          const dy=y-7-(i%2)*6-t*13;
          fill(x+dx-2,dy,5,1,tint); fill(x+dx,dy-2,1,5,tint);
        }
      }
      if (talent==='VOLLEY'||talent==='WILDFIRE') {
        for(let i=0;i<(big?5:3);i++) {
          const u=x+(i-2)*6;
          const height=(1-t)**2*(34+(i%3)*11);
          fill(u,y-height,2,height,isTech?'#b5f9ff':'#fa9c70');
          if(t<.42)fill(u-2,y-height,6,3,'#fff2cb');
        }
      }
      for(let i=0;i<count;i++) {
        const a=seed+i*2.399;
        const speed=(big?23:15)+(i%6)*3;
        const u=x+Math.cos(a)*speed*t;
        const v=y+Math.sin(a)*speed*t*.6-(isTech?3:10)*Math.sin(t*Math.PI);
        fill(u,v,isTech?3:2,2,i%3===0?'#fff3ba':tint);
      }
      if (talent==='NIGHTFALL' || talent==='EXECUTE') {
        ctx.strokeStyle=talent==='NIGHTFALL'?'#f4c9ff':'#ffe8a5';
        ctx.beginPath(); ctx.moveTo(x-11,y-27); ctx.lineTo(x+10,y-2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x+10,y-25); ctx.lineTo(x-10,y-3); ctx.stroke();
      }
    }
    if (!back && ['ARROW','RUNE','DASH'].includes(kind)) {
      const u=x+(toX-x)*t, v=y+(toY-y)*t-12;
      fill(u,v,kind==='RUNE'?4:6,2,kind==='RUNE'?'#e7b7ff':'#c9f3ff');
      fill(u-(toX>=x?4:-4),v+1,3,1,'#a2b3ef');
    }
    if (!back && ['HIT','CRIT','BLOCK','HEAL','SWING','FALL','FROST'].includes(kind)) {
      const tint=kind==='HEAL'?'#b0ffc5':kind==='CRIT'?'#ffda86':'#f9efff';
      for(let i=0;i<4;i++) {
        const a=seed+i*1.64;
        fill(x+Math.cos(a)*t*12,y-10+Math.sin(a)*t*8,2,kind==='FALL'?2:1,tint);
      }
      if (['CRIT','HEAL'].includes(kind)) {
        ctx.fillStyle=tint;
        ctx.font='bold 8px system-ui';
        ctx.fillText((kind==='HEAL'?'+':'')+value,x,y-19-t*10);
      }
    }
    ctx.restore();
  }
  function paintUnit(unit,time) {
    if (unit.fall>.38) return;
    const size=[24,32,45][unit.tier];
    const [,,tint,white]=palette[unit.side];
    const y=floorY(unit.y);
    const pose=sprites.lookup(unit.side,unit.art);
    const reduced=reducedMotion.matches;
    const art=unit.windup>0 ? (unit.signature?pose.charge:pose.windup)
      : unit.recover>.16 ? pose.impact
      : unit.recover>0 ? pose.recover
      : unit.moving && !reduced ? pose.walk[Math.floor(time*11+unit.x*.015)%4]
      : !reduced && Math.floor(time*3+unit.x*.16)%2 ? pose.idle : pose.ready;
    ctx.save();
    ctx.globalAlpha=unit.fall?1-unit.fall/.39:1;
    ctx.fillStyle='#201425bd';
    ctx.beginPath(); ctx.ellipse(unit.x,y,size*.3,Math.max(2,size*.09),0,0,TAU); ctx.fill();
    ctx.translate(Math.round(unit.x*2)/2,Math.round(y*2)/2);
    ctx.scale(unit.facing,1);
    if (unit.hit>0) ctx.filter='brightness(1.65)';
    const fit=size/60;
    ctx.drawImage(art,-ANCHOR_X*fit,-ANCHOR_Y*fit,CELL*fit,CELL*fit);
    ctx.restore();
    if (unit.hp>0 && unit.shield && unit.role!==0) {
      ctx.save();
      ctx.strokeStyle='#ffbfdfbb';
      circle(unit.x,y-1,size*.37,8,Math.PI/8);
      ctx.restore();
    }
    if(unit.hp>0 && (unit.hp<1 || unit.tier===2)) {
      fill(unit.x-size/2,y-size-2,size,2,'#07101e');
      fill(unit.x-size/2,y-size-2,size*unit.hp,1,unit.tier===2?white:tint);
    }
  }
  return {
    emit,
    casts,
    get active() { return effects.length>0 || casts.some(Boolean); },
    tick(dt) {
      for (let i=effects.length-1;i>=0;i--) {
        effects[i].age+=dt;
        if(effects[i].age>=effects[i].duration)effects.splice(i,1);
      }
      for (const [side,cast] of casts.entries()) {
        if (cast && (cast.life-=dt)<=0) casts[side]=null;
      }
    },
    clear(){ effects.length=0; casts.fill(null); },
    draw(state, animationTime = state.time) {
      ctx.setTransform(1,0,0,1,0,0);
      ctx.drawImage(terrain,0,0);
      ctx.scale(canvas.width/320,canvas.height/156);
      effects.forEach(fx=>effect(fx,true));
      state.units.slice().sort((a,b)=>a.y-b.y).forEach(unit=>paintUnit(unit,animationTime));
      effects.forEach(fx=>effect(fx,false));
    },
  };
}
