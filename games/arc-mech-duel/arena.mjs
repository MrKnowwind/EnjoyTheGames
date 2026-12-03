const palette = [
  ['#26385d','#428ca1','#79f3fc','#e2fcff'], ['#342b58','#874fba','#e4a9ff','#fff0ca'],
];
const tech = new Set(['FROST','ASH_WHEEL','QUAKE','VOLLEY']);
const bosses = new Set(['QUAKE','VOLLEY','WILDFIRE','NIGHTFALL']);
const TAU = Math.PI * 2;

function sprite(side, kind) {
  const canvas = document.createElement('canvas');
  canvas.width = 28;
  canvas.height = 30;
  const c = canvas.getContext('2d');
  const [navy, mid, light, white] = palette[side];
  const box = (x,y,w,h,tint) => { c.fillStyle=tint; c.fillRect(x,y,w,h); };
  const shape = (points,tint) => {
    c.fillStyle=tint;
    c.beginPath();
    c.moveTo(...points[0]);
    for (const point of points.slice(1)) c.lineTo(...point);
    c.closePath();
    c.fill();
  };
  if (!side && kind === 1) {
    shape([[2,11],[6,8],[10,9],[14,5],[17,5],[21,9],[26,10],[26,16],[19,19],[16,23],[11,23],[9,19],[2,17]],'#071023');
    box(4,11,20,5,mid); box(10,9,10,8,navy); box(14,11,8,3,light);
    box(7,17,12,2,white); box(11,21,3,4,light); box(20,17,3,5,light);
    return canvas;
  }
  if (!side && kind !== 6) {
    const heavy = kind >= 3;
    box(7,21,5,7,'#0b1326'); box(16,21,6,7,'#0b1326');
    box(7,23,4,3,mid); box(17,23,4,3,mid); box(6,27,7,2,navy); box(16,27,8,2,navy);
    shape([[3,13],[7,9],[9,9],[9,3],[19,3],[19,8],[23,9],[26,14],[24,22],[6,22]],'#0a1226');
    box(heavy?4:7,11,heavy?20:15,9,mid); box(10,5,8,6,mid);
    box(13,7,6,2,white); box(12,14,5,4,navy); box(13,14,3,2,light);
    box(heavy?2:5,12,5,6,navy); box(20,12,5,7,navy);
    if (kind===0 || kind===4) {
      shape([[20,11],[27,12],[27,20],[23,25],[19,21],[19,14]],navy);
      box(22,13,4,7,light); box(23,14,2,3,white);
    }
    if (kind===2 || kind===5) {
      box(19,13,9,5,'#0a1325'); box(20,14,8,2,light);
      box(7,4,2,8,mid); box(7,2,2,2,light);
      if (kind===5) { box(2,6,7,6,navy); box(2,7,8,2,light); box(16,1,6,3,white); }
    }
    if (kind===3) { box(23,2,2,21,mid); box(24,2,3,10,light); box(22,4,2,5,white); }
    if (kind===4) { box(2,6,6,5,mid); box(3,5,5,2,light); box(11,1,7,2,light); }
    return canvas;
  }
  const arcane = ['#a45bd1','#e2a75d','#927ae8','#de79b7','#d5aa62','#8486da','#8493ab'][kind];
  const dark = kind===6 ? '#26354e' : '#221532';
  shape([[7,25],[9,11],[10,7],[13,3],[17,3],[21,7],[21,12],[24,25],[24,28],[5,28]],dark);
  shape([[9,25],[11,11],[17,10],[21,16],[22,25],[18,27],[6,26]],arcane);
  box(11,8,8,5,navy); box(15,9,5,2,white); box(9,27,5,2,dark); box(17,27,5,2,dark);
  box(11,14,7,2,light); box(13,17,4,2,dark);
  if ([0,6].includes(kind)) {
    shape([[20,14],[27,15],[26,22],[23,26],[19,22]],dark);
    box(21,16,5,5,arcane); box(23,16,1,7,white); box(21,18,5,1,white);
    box(5,8,2,15,white); box(3,20,6,2,arcane);
  } else if (kind===1) {
    shape([[24,7],[27,11],[27,17],[23,23],[21,22],[25,17],[25,11],[22,8]],arcane);
    box(22,8,1,14,white); box(17,14,10,1,light);
  } else if (kind===5) {
    box(5,13,4,10,arcane); box(24,10,3,13,light);
    shape([[8,7],[11,1],[13,5],[18,5],[20,1],[23,9]],arcane);
    box(14,9,5,1,light);
  } else {
    box(24,8,2,19,arcane);
    shape([[24,1],[28,5],[25,9],[21,5]],light); box(24,4,2,2,white);
    if (kind===3) { box(9,3,11,3,arcane); box(13,1,3,4,white); }
    if (kind===4) { box(9,1,13,5,arcane); box(10,1,2,2,white); box(15,0,2,4,white); box(19,1,2,2,white); }
  }
  return canvas;
}
const sprites = palette.map((_,side)=>Array.from({length:7},(_,i)=>sprite(side,i)));
sprites[1][6] = sprites[0][6];

export function portrait(unit, side) {
  const icon = document.createElement('canvas');
  icon.width = 28;
  icon.height = 30;
  icon.setAttribute('aria-hidden','true');
  icon.getContext('2d').drawImage(sprites[side][unit.art],0,0);
  return icon;
}

export function makeArena(canvas, background, reducedMotion) {
  const ctx = canvas.getContext('2d',{alpha:false});
  ctx.imageSmoothingEnabled = false;
  const terrain = document.createElement('canvas');
  terrain.width = canvas.width;
  terrain.height = canvas.height;
  const flat = terrain.getContext('2d');
  const scale = Math.max(canvas.width/background.width, canvas.height/background.height);
  const w = background.width*scale, h = background.height*scale;
  flat.drawImage(background,(canvas.width-w)/2,(canvas.height-h)/2,w,h);
  flat.fillStyle='#0b11294a';
  flat.fillRect(0,0,canvas.width,canvas.height);
  const effects=[];
  let banner=null;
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
    if (effects.length >= 180 || (reducedMotion.matches && !special && kind!=='HIT' && kind!=='CRIT')) return;
    const duration = life || (kind==='SIGNATURE'?(bosses.has(talent)?.82:.52):kind==='FALL'?.44:.28);
    effects.push({kind,x,y,toX,toY,talent,value,duration,age:0,seed:Math.random()*100});
    if (kind==='SIGNATURE' && bosses.has(talent)) banner={talent,life:.85};
  }
  function effect(fx,back) {
    const {kind,x,y,toX,toY,age,duration,talent,value,seed}=fx;
    const t=Math.min(1,age/duration);
    const isTech=tech.has(talent);
    const big=bosses.has(talent);
    const tint=isTech?'#72edff':'#e8a7ff';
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
      if (talent==='FROST' || talent==='QUAKE') {
        const r=(big?35:21)*t;
        ctx.strokeStyle='#a5f6ff';
        ctx.strokeRect(Math.round(x-r),Math.round(y-r*.34),Math.round(r*2),Math.round(r*.68));
        for(let i=0;i<5;i++) fill(x-r+i*r*.5,y-r*.34,2,3,'#ccfbff');
      } else if (talent==='ASH_WHEEL') {
        const direction=x>=toX?1:-1;
        ctx.beginPath();
        ctx.ellipse(x-direction*4,y-10,8+t*12,7+t*4,0,-1.1+direction*.4,1.4+direction*.4);
        ctx.stroke();
        fill(x+direction*(5+t*12),y-13,3,2,'#fff2c1');
      } else if (talent==='ROSE_GUARD' || talent==='ECLIPSE') {
        const petal=talent==='ROSE_GUARD';
        ctx.strokeStyle=petal?'#ffacd6':'#ab91ff';
        for(let i=0;i<(petal?5:3);i++) {
          const angle=i*TAU/(petal?5:3)+t*2;
          circle(x+Math.cos(angle)*7,y-12+Math.sin(angle)*6,3+t*4,4,angle);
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
      if (talent==='NIGHTFALL') {
        ctx.strokeStyle='#f4c9ff';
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
    const size=[16,22,32][unit.tier];
    const [,,tint,white]=palette[unit.side];
    ctx.save();
    ctx.globalAlpha=unit.fall?1-unit.fall/.39:1;
    const y=unit.y+(unit.moving?Math.floor(Math.sin(time*23)*1.5):0);
    fill(unit.x-size*.42,unit.y-1,Math.round(size*.84),3,'#080f20b5');
    const lean=(unit.windup>0?-1:unit.recover>0?2:0)*unit.facing;
    ctx.translate(Math.round(unit.x+lean),Math.round(y));
    ctx.scale(unit.facing,1);
    if (unit.hit>0) ctx.filter='brightness(1.55)';
    ctx.drawImage(sprites[unit.side][unit.art],-size/2,-size,size,size);
    ctx.filter='none';
    ctx.restore();
    if(unit.hp>0 && (unit.hp<1 || unit.tier===2)) {
      fill(unit.x-size/2,y-size-2,size,2,'#07101e');
      fill(unit.x-size/2,y-size-2,size*unit.hp,1,unit.tier===2?white:tint);
    }
  }
  const skillName={QUAKE:'重力震荡',VOLLEY:'轨道火力',WILDFIRE:'日蚀炎柱',NIGHTFALL:'影界穿行'};
  return {
    emit,
    get active() { return effects.length>0 || banner?.life>0; },
    tick(dt) {
      for (let i=effects.length-1;i>=0;i--) {
        effects[i].age+=dt;
        if(effects[i].age>=effects[i].duration)effects.splice(i,1);
      }
      if(banner)banner.life-=dt;
    },
    clear(){ effects.length=0; banner=null; },
    draw(state) {
      ctx.drawImage(terrain,0,0);
      effects.forEach(fx=>effect(fx,true));
      const units=state.units.length?state.units:state.teams.flatMap((team,side)=> {
        const visible=team.roster.flatMap(unit=>Array.from({length:unit.count},()=>unit));
        const rows=Math.min(5,visible.length);
        return visible.map((unit,index)=>({
          ...unit, side, hp:1, x:side?263-Math.floor(index/5)*19:57+Math.floor(index/5)*19,
          y:94+(index%5-(rows-1)/2)*17, facing:side?-1:1,
        }));
      });
      units.slice().sort((a,b)=>a.y-b.y).forEach(unit=>paintUnit(unit,state.time));
      effects.forEach(fx=>effect(fx,false));
      if (banner?.life>0) {
        fill(123,19,74,14,'#121d36e8');
        ctx.fillStyle=tech.has(banner.talent)?'#aef6ff':'#ffe3a0';
        ctx.font='bold 9px system-ui';
        ctx.textAlign='center';
        ctx.fillText(skillName[banner.talent],160,29);
        ctx.textAlign='start';
      }
    },
  };
}
