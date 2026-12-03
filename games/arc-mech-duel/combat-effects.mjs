import {makePixelEffects} from './pixel-effects.mjs?v=pixel-motion';

const TAU = Math.PI*2;
const clamp = n => Math.max(0,Math.min(1,n));
const out = n => 1-(1-clamp(n))**3;
const mix = (a,b,t) => a+(b-a)*t;
export const floorY = y => 38+y*.73;

const cyan='#56e6f3', teal='#147590', gold='#ffcd69', peach='#fff0bf', violet='#db9dff', crimson='#ff695b';
const skills = {
  FROST:     ['pulse','shard',cyan,39],
  ASH_WHEEL: ['slash','sweep','#ff9575',34],
  QUAKE:     ['quake','debris','#98ecf0',53],
  VOLLEY:    ['barrage','muzzle',cyan,37],
  ECLIPSE:   ['mark','eclipse',violet,36],
  ROSE_GUARD:['restore','bloom','#ffa2da',34],
  WILDFIRE:  ['fire','flame','#ff9454',48],
  NIGHTFALL: ['rift','eclipse','#ac83ff',48],
  MENDER:    ['restore','reticle','#8dffe2',35],
  DUSK_SHOT: ['beam','shard','#c1fbff',37],
  BULWARK:   ['ward','panel',cyan,41],
  RAGE:      ['arc','arc',cyan,40],
  RIME_GUARD:['ward','ice','#a8e6ff',36],
  VENOM:     ['mark','venom','#d7ec7c',34],
  BLOODAXE:  ['slash','redSweep',crimson,53],
  EXECUTE:   ['slash','holy',gold,47],
  WARD:      ['ward','panel','#b9e2ff',31],
  RAM:       ['quake','debris',gold,32],
  PIERCE:    ['beam','muzzle','#a4ffe9',26],
  EMBER:     ['fire','ember','#ffb052',31],
  AID:       ['restore','bloom','#9dfcb7',30],
  JAM:       ['mark','reticle','#ff9abf',29],
  ANCHOR:    ['pulse','reticle','#8bf9fb',56],
  SCAN:      ['lock','reticle','#94c9ff',33],
  BULKHEAD:  ['deploy','shieldHit',cyan,29],
  OVERLOAD:  ['storm','shard',cyan,47],
  PYRE:      ['fire','flame','#ff9a55',58],
  SHROUD:    ['rift','eclipse',violet,38],
  BLOOD_MOON:['vortex','redSweep','#ff837f',62],
  DAWN:      ['restore','holy',peach,46],
};

const zones = {
  PYRE: ['seal','ember','#773424','#ffc26c'], WILDFIRE: ['seal','flame','#562036','#eb8b78'],
  EMBER: ['seal','ember','#683718','#eaa254'], VOLLEY: ['reticle','muzzle','#193e56','#61cfee'],
  OVERLOAD: ['reticle','shard','#103c51','#7af5fb'], RAGE: ['reticle','arc','#223b59','#9baeff'],
  VENOM: ['venom','venom','#3a4322','#bbc960'], QUAKE: ['debris','shard','#433e39','#c8be9b'],
  NIGHTFALL: ['eclipse','eclipse','#321e47','#bd95ef'],
};

export function effectDuration(kind,talent,life,value) {
  if (kind==='SIGNATURE' && talent==='RAGE') return .48+value*.065;
  if (life) return life;
  if (kind==='SIGNATURE') return ['FROST','QUAKE','WILDFIRE','BLOODAXE','ASH_WHEEL','VOLLEY','RAM'].includes(talent)?1.05:.88;
  return {DASH:.32,SWING:.24,CRIT:.53,HIT:.24,FALL:.64,HEAL:.63,FROST:.47,BLOCK:.38,FRENZY:1,RING:1.08}[kind] ?? .38;
}

export function makeCombatEffects(ctx,motion) {
  const pixels=makePixelEffects();
  const reduced=()=>motion.matches;
  let framePhase=.38;
  const rect=(x,y,w,h,color)=>{
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
  };
  const line=(x,y,tx,ty,color,width=1)=>{
    ctx.strokeStyle=color; ctx.lineWidth=width;
    ctx.beginPath(); ctx.moveTo(Math.round(x)+.5,Math.round(y)+.5);
    ctx.lineTo(Math.round(tx)+.5,Math.round(ty)+.5); ctx.stroke();
  };
  function oval(x,y,rx,ry,color,width=1) {
    ctx.strokeStyle=color; ctx.lineWidth=width;
    ctx.beginPath(); ctx.ellipse(x,y,Math.max(.5,rx),Math.max(.5,ry),0,0,TAU); ctx.stroke();
  }
  function diamond(x,y,r,color,width=1) {
    ctx.strokeStyle=color; ctx.lineWidth=width;
    ctx.beginPath(); ctx.moveTo(x,y-r); ctx.lineTo(x+r,y);
    ctx.lineTo(x,y+r); ctx.lineTo(x-r,y); ctx.closePath(); ctx.stroke();
  }
  function stamp(name,x,y,w,h=w,angle=0,flip=false) {
    w=Math.max(1,Math.round(w)); h=Math.max(1,Math.round(h));
    ctx.save(); ctx.translate(Math.round(x),Math.round(y));
    if (angle) ctx.rotate(Math.round(angle*8/Math.PI)*Math.PI/8);
    if (flip) ctx.scale(-1,1);
    ctx.drawImage(pixels.frame(name,reduced()?.50:framePhase),-Math.floor(w/2),-Math.floor(h/2),w,h);
    ctx.restore();
  }
  function burst(name,x,y,size,color,angle=0,flip=false) {
    if(framePhase<.19 && size>=26) {
      ctx.save(); ctx.globalAlpha*=.52;
      diamond(x,y,size*.28,color);
      ctx.restore();
    }
    stamp(name,x,y,size,size,angle,flip);
  }
  function motes(x,y,t,seed,color,count,range,pull=false) {
    if (reduced()) return;
    const radius=range*(pull?1-t:out(t));
    for (let i=0;i<count;i++) {
      const a=seed+i*2.39996;
      const distance=radius*(.52+.46*Math.abs(Math.sin(seed+i*33.71)));
      const px=x+Math.cos(a)*distance;
      const py=y+Math.sin(a)*distance*.67+(pull?0:t*t*9);
      const size=i%3===0 && t<.62?2:1;
      rect(px,py,size+i%2,size,i%3===0?peach:color);
    }
  }
  function number(x,y,label,color,large) {
    ctx.font=large?'900 11px monospace':'bold 8px monospace';
    ctx.textAlign='center'; ctx.strokeStyle='#260f24'; ctx.lineWidth=2;
    ctx.strokeText(label,x,y); ctx.fillStyle=color; ctx.fillText(label,x,y);
  }
  function bracket(x,y,w,h,color,thickness=1) {
    const length=Math.max(2,Math.min(6,w*.35));
    for (const side of [-1,1]) for (const v of [-1,1]) {
      const cx=x+side*w, cy=y+v*h;
      line(cx,cy,cx-side*length,cy,color,thickness);
      line(cx,cy,cx,cy-v*length,color,thickness);
    }
  }

  function arc(fx) {
    const {x,y,toX,toY,age,value,seed}=fx;
    const elapsed=age-(reduced()?0:value*.065);
    if (elapsed<0 || elapsed>=.48) return;
    const t=elapsed/.48;
    const dx=x-toX, dy=y-toY, length=Math.hypot(dx,dy)||1;
    const n=Math.min(10,Math.max(3,Math.ceil(length/9)));
    const phase=reduced()?0:Math.floor(elapsed*14);
    ctx.globalAlpha=(1-t)**.66;
    ctx.lineJoin='bevel';
    ctx.beginPath(); ctx.moveTo(toX,toY-15);
    for (let i=1;i<n;i++) {
      const part=i/n;
      const zig=(Math.sin(seed+i*14.77+phase*9.1)*3.2+(i%2?3.1:-3.1))*Math.sin(Math.PI*part);
      ctx.lineTo(Math.round(toX+dx*part-dy/length*zig),Math.round(toY-15+dy*part+dx/length*zig));
    }
    ctx.lineTo(x,y-14);
    ctx.lineWidth=6; ctx.strokeStyle='#143551'; ctx.stroke();
    ctx.lineWidth=3; ctx.strokeStyle=cyan; ctx.stroke();
    ctx.lineWidth=1; ctx.strokeStyle='#f0ffff'; ctx.stroke();
    burst('arc',x,y-14,23+10*out(t),cyan,0,value%2===1);
    motes(x,y-11,t,seed,cyan,9,25);
  }

  function windup({x,y,talent,side,age,duration},t) {
    const tech=side===0, r=19-8*out(t);
    const tone=skills[talent]?.[2] ?? (tech?cyan:violet);
    ctx.globalAlpha=.65+.32*t;
    if (tech) {
      bracket(x,y-12,r,r*.64,tone,1.6);
      line(x-r,y+1,x+r,y+1,'#174352',3);
      line(x-r,y+1,x-r+2*r*t,y+1,tone,1.5);
    } else {
      oval(x,y,r,r*.40,tone,1.5);
      for (let i=0;i<4;i++) {
        const a=i*TAU/4+(reduced()?0:t*.84);
        diamond(x+Math.cos(a)*r,y+Math.sin(a)*r*.40,2+i%2,peach);
      }
    }
    if (age>duration*.48) rect(x-2,y-16,4,2,peach);
  }

  function skill(fx,back,t) {
    const {x,y,toX,toY,talent,seed,radius}=fx;
    const [style,art,color,size]=skills[talent];
    const jump=out(t), rising=out(t/.19), face=x<toX;
    const width=size*(.55+.45*rising), impact=y-14;
    if (back) {
      ctx.globalAlpha=.61*(1-t);
      if(radius>0 && ['pulse','quake','slash','fire','vortex'].includes(style)) {
        const edge=radius*(.88+.12*jump);
        oval(x,y,edge,edge*.73,color,1.45);
        for(let i=0;i<6;i++) {
          const a=i*TAU/6;
          const sx=x+Math.cos(a)*edge, sy=y+Math.sin(a)*edge*.73;
          diamond(sx,sy,2.15,color);
        }
        return;
      }
      if (['fire','barrage','pulse','quake','storm','vortex','rift'].includes(style)) {
        if (style==='pulse' || style==='storm') bracket(x,y,size*(.23+.62*jump),size*.42*jump,color,1.9);
        else oval(x,y,size*(.20+.68*jump),size*(.09+.30*jump),color,2.4);
      } else if (style==='restore' || style==='ward') {
        oval(x,y,width*.53,width*.22,color,1.8);
        diamond(x,y,width*.19,peach);
      }
      return;
    }
    ctx.globalAlpha=(.58+.42*out(t/.15))*(1-t)**.72;
    switch (style) {
      case 'arc': arc(fx); return;
      case 'slash':
        burst(art,x,impact,23+width*.66,color,face?.34:-.34,face);
        if (talent==='EXECUTE') line(x,y-43,x,y-5,peach,3*(1-t)+1);
        break;
      case 'quake':
        for (let i=-2;i<=2;i++) {
          const radius=size*jump*(.51+Math.abs(i)*.07);
          const tx=x+Math.sin(i*1.86)*radius, ty=y+Math.cos(i*1.86)*radius*.48;
          line(x,y,tx,ty,'#392430',3.5);
          line(x,y,tx,ty,color,1.9);
          burst(art,tx,ty-6-size*.22*Math.sin(Math.PI*t),16+size*.20,color);
        }
        break;
      case 'pulse':
        bracket(x,y-7,width*.67,width*.34,color,2.2);
        for (let i=0;i<4;i++) {
          const a=i*TAU/4+Math.PI/4;
          burst(art,x+Math.cos(a)*width*.60,y-7+Math.sin(a)*width*.31,width*.44,color,a);
        }
        break;
      case 'beam': {
        const strength=talent==='DUSK_SHOT'?6:3.2;
        if (t<.66) {
          line(toX,toY-15,x,impact,'#183245',strength+3);
          line(toX,toY-15,x,impact,color,strength);
          line(toX,toY-15,x,impact,peach,1);
        }
        burst(art,x,impact,24+width*.36,color,Math.atan2(y-toY,x-toX));
        break;
      }
      case 'barrage':
        for (let i=0;i<3;i++) {
          const phase=clamp((t-i*.10)*1.5);
          if (!phase || phase>=1) continue;
          const px=x+(i-1)*width*.38, py=y-[0,6,2][i];
          line(px+3,py-31*(1-phase),px,py,color,3);
          burst(art,px,py-3,26*(1-phase)+16,color,-1.2);
        }
        break;
      case 'storm':
        for (let i=0;i<4;i++) {
          const a=i*TAU/4+seed*.15;
          const tx=x+Math.cos(a)*width*.64, ty=y+Math.sin(a)*width*.29;
          const mx=mix(x,tx,.49)+Math.sin(a)*6, my=mix(y,ty,.49)-13;
          line(x,y-2,mx,my,cyan,3.6);
          line(mx,my,tx,ty,peach,1.6);
          burst('shard',tx,ty,19,color,a);
        }
        break;
      case 'fire':
        if (talent==='WILDFIRE') oval(x,y,width*.59,width*.29,'#ed86c4',2.5);
        if (talent==='EMBER') {
          burst('ember',x,y-10-15*jump,17+width*.72,color);
          break;
        }
        for (const [i,offset] of (reduced()||talent==='WILDFIRE'?[0]:[-1,0,1]).entries()) {
          const phase=clamp((t-i*.04)*1.11), lift=out(phase/.20)*(1-out((phase-.50)/.50)*.86);
          if (lift<.09) continue;
          const h=size*(talent==='WILDFIRE'?1.36:offset===0?1:.60)*lift;
          framePhase=phase;
          stamp(art,x+offset*size*.32,y-h/2+2,size*(talent==='WILDFIRE'?.89:.60),h,0,offset<0);
        }
        break;
      case 'ward':
        for (const d of [-1,1]) {
          const cx=x+d*(width*.46+(1-rising)*11);
          stamp(talent==='RIME_GUARD'?'icePanel':'panel',cx,impact,width*.53,width*.96,0,d>0);
        }
        break;
      case 'deploy':
        burst(art,toX,toY-24,width+8,color);
        bracket(toX,toY-11,width*.67,width*.40,color,1.7);
        break;
      case 'restore':
        if (talent==='MENDER') {
          line(toX,toY-14,x,impact,color,2.5*(1-t)+1);
          bracket(x,impact,width*.46,width*.36,color,1.6);
        }
        if (talent!=='MENDER') burst(talent==='ROSE_GUARD'?'petals':art,x,impact-8*jump,width+10,color);
        if (talent==='ROSE_GUARD') for (let i=0;i<5;i++) {
          const a=i*TAU/5;
          diamond(x+Math.cos(a)*width*.57,impact+Math.sin(a)*width*.38-7*jump,3,color,2);
        }
        for (let i=-1;i<=1;i++) {
          const py=y-6-22*jump-(i*i)*7;
          line(x+i*width*.33,py+5,x+i*width*.33,py-1,color,2);
          line(x+i*width*.33-2,py+2,x+i*width*.33+2,py+2,color);
        }
        break;
      case 'lock':
        bracket(x,impact,width*.57,width*.45,color,2);
        line(toX,toY-14,x,impact,color,2);
        line(x-width*.54,y-width*.54+width*t,x+width*.54,y-width*.54+width*t,peach,1);
        burst(art,x,impact,width*.81,color);
        break;
      case 'rift':
        burst(art,x,impact,width+12,color);
        if (talent==='SHROUD') {
          line(toX,toY-16,x,impact,color,1.6);
          diamond(x,impact,width*.62,color,2.4);
        } else {
          line(x-width*.49,y-34,x+width*.56,y-3,color,3.2);
          line(x-width*.40,y-4,x+width*.42,y-30,peach,1.1);
        }
        break;
      case 'vortex':
        oval(x,y,width*(1.03-t*.67),width*(.45-t*.28),color,2.5);
        for (let i=0;i<3;i++) {
          const a=i*TAU/3+(reduced()?0:t*1.7);
          const r=width*(.80-.63*t);
          burst(art,x+Math.cos(a)*r,y-7+Math.sin(a)*r*.52,32,color,a+1.3);
        }
        break;
      case 'mark':
        burst(art,x,impact-6*jump,width+8,color);
        if (talent==='VENOM') for (let i=-1;i<=1;i++) burst('venom',x+i*11,y-6+i*i*4,13,color,0,i<0);
        if (talent==='JAM') line(x-width*.37,y-10,x+width*.34,y-28,peach,2.5);
        break;
    }
    motes(x,impact,t,seed,color,size>=42?10:6,size*.88,style==='vortex');
  }

  function attack(fx,t) {
    const {kind,x,y,toX,toY,side,talent,seed}=fx;
    const tech=side===0, tone=tech?cyan:gold;
    const dx=toX-x, dy=toY-y, angle=Math.atan2(dy,dx);
    if (kind==='SWING') {
      const face=dx<0;
      ctx.globalAlpha=.86*(1-t)**.7;
      burst(tech?'muzzle':'sweep',x+Math.sign(dx||1)*(11+out(t)*5),y-12,20+out(t)*11,tone,tech?angle:0,face);
    } else if (kind==='DASH' || kind==='KNOCKBACK') {
      const dash=kind==='DASH', magic=dash&&!tech;
      const color=magic?violet:dash?tone:gold;
      for (let i=0;i<(reduced()?1:3);i++) {
        const p=out(t)*.58+i*.14;
        const ux=mix(x,toX,p), uy=mix(y,toY,p)-4-i*3;
        line(ux,uy,ux+dx*.22,uy+dy*.22,color,2.3-i*.5);
      }
      if (dash && t<.61) burst(magic?'eclipse':'reticle',toX,toY-10,magic?28:22,color,angle);
      if (!dash) burst('debris',toX,toY-4,18+out(t)*9,color,0,dx<0);
      motes(toX,toY-5,t,seed,color,5,17);
    } else {
      const u=mix(x,toX,t), v=mix(y,toY,t)-13-(kind==='RUNE'?Math.sin(Math.PI*t)*9:0);
      const tail=Math.max(0,t-(kind==='RUNE'?.23:.40));
      const ty=mix(y,toY,tail)-13-(kind==='RUNE'?Math.sin(Math.PI*tail)*9:0);
      const tx=mix(x,toX,tail);
      line(tx,ty,u,v,tech?teal:'#634283',3);
      line(tx,ty,u,v,kind==='RUNE'&&!tech?violet:tone,1.5);
      if (t<.96) {
        const art=kind==='RUNE'?(tech?'shard':'ember'):tech?'muzzle':'holy';
        burst(art,u,v,talent==='CLASSIC'?13:19,tone,angle);
      }
    }
  }

  function contact(fx,t) {
    const {kind,x,y,toX,side,seed,value,talent}=fx;
    const direction=Math.sign(toX-x)||1, rise=out(t);
    switch (kind) {
      case 'HIT':
      case 'CRIT': {
        const critical=kind==='CRIT', color=side===0?cyan:gold;
        if (t<.84) burst(critical?'impact':side===0?'shieldHit':'impact',x,y-13,critical?24+14*rise:12+8*rise,color,direction*.24);
        motes(x,y-13,t,seed,color,critical?11:4,critical?31:12);
        if (critical) number(x,y-21-rise*17,value,peach,true);
        break;
      }
      case 'BLOCK': {
        const px=x+direction*(talent==='BULKHEAD'?10:6);
        const tech=side===0, holy=talent==='DAWN'||talent==='EXECUTE';
        const tone=tech?cyan:holy?gold:talent==='RIME_GUARD'?'#b2d4d9':violet;
        const art=tech?'shieldHit':holy?'holy':talent==='RIME_GUARD'?'ice':'petals';
        burst(art,px,y-13,19+13*rise,tone,0,direction<0);
        if(tech) bracket(px,y-12,9+rise*5,11+rise*4,tone,1.5);
        else diamond(px,y-13,8+rise*7,tone,1.25);
        motes(px,y-13,t,seed,tone,6,21);
        break;
      }
      case 'HEAL':
        if (talent==='MENDER') {
          const sweep=(y-21)+16*rise;
          if(Math.hypot(x-toX,y-fx.toY)>5) line(toX,fx.toY-14,x,sweep,'#8bd9ce',1.2);
          bracket(x,y-13,8+rise*3,8,'#8bd9ce',1);
          line(x-8,sweep,x+8,sweep,'#cde7dc',1.3);
        } else if (talent==='BLOODAXE') {
          const travel=out(t/.67);
          for(let i=0;i<4;i++) {
            const p=clamp(travel-i*.12);
            rect(mix(toX,x,p),mix(fx.toY,y,p)-11-Math.sin(p*Math.PI)*(10+i*2),2,2,i%2?'#f0aa86':'#be5763');
          }
        } else if (talent!=='DAWN' && talent!=='ROSE_GUARD') {
          burst('bloom',x,y-9-12*rise,talent==='AID'?17+rise*8:13+rise*6,'#a9ffbb');
        }
        if(t>.17) number(x,y-19-out((t-.17)/.83)*14,'+'+value,talent==='BLOODAXE'?'#ffc1a2':'#b7ffd1',false);
        break;
      case 'FROST':
        for (const d of [-1,1]) burst('ice',x+d*(9+rise*4),y-5,17+rise*4,'#aeeeff',d*.28,d<0);
        break;
      case 'SILENCE':
        if (t>.35) return;
        burst('eclipse',x,y-29,24+rise*7,violet);
        line(x-8,y-21,x+8,y-35,'#fff0e4',2.5);
        break;
      case 'FALL':
        burst('debris',x,y-3,24+rise*13,'#d59e7d');
        motes(x,y-2,t,seed,'#e3ac88',8,27);
        break;
    }
  }

  function milestone(fx,t) {
    const {kind,x,y,talent,side,value,seed}=fx;
    const p=out(t);
    if (kind==='RESULT') {
      const color=value>0?'#9af5cb':value<0?'#ff8f79':violet;
      const radius=52+(reduced()?.70:p)*32;
      for (const d of [-1,1]) {
        const px=x+radius*d;
        line(px-d*18,y,px+d*5,y,color,2.4);
        burst('holy',px,y,18+7*(1-t),color);
        motes(px,y,t,seed+d,color,5,14);
      }
      return;
    }
    if (kind==='FRENZY' || kind==='RING') {
      const color=kind==='RING'?gold:crimson;
      const r=32+(reduced()?.65:p)*109;
      if (kind==='RING') {
        bracket(x,y,r,Math.min(51,r*.44),color,3);
        line(x-r,y-23,x+r,y-23,gold,1.5);
      } else {
        for (const d of [-1,1]) {
          const px=x+r*d;
          line(px-d*29,y,px+d*8,y,color,3);
          burst('impact',px,y-7,19+9*(1-t),color);
          if (!reduced()) motes(px,y-7,t,seed+d,color,7,29);
        }
      }
      return;
    }
    const color=kind==='RAGE'?crimson:talent==='VENOM'?'#ccf17e':side===0?cyan:gold;
    const art=kind==='REBIRTH'?(side===0?'shard':'holy'):
      kind==='RAGE'?'redSweep':talent==='VENOM'?'venom':'arc';
    const r=12+38*p;
    oval(x,y,r,r*.44,color,2.8);
    if (kind==='REBIRTH') {
      for (let i=-1;i<=1;i++) {
        const px=x+i*15;
        line(px,y-51*(1-t),px,y,color,3.5);
        burst(art,px,y-14-25*(1-t),21+15*p,color,i*.18);
      }
    } else {
      burst(art,x,y-19,kind==='DEATHRATTLE'?43:36,color);
    }
    motes(x,y-13,t,seed,color,kind==='REBIRTH'?16:11,43);
  }

  function drawEffect(fx,back) {
    const {kind,talent,age,duration}=fx;
    const t=clamp(age/duration);
    framePhase=t;
    ctx.save();
    ctx.globalAlpha=1-t*.88;
    if (kind==='WINDUP') {
      if (back) windup(fx,t);
    } else if ((kind==='SIGNATURE' || kind==='BOSS_SKILL') && skills[talent]) skill(fx,back,t);
    else if (!back) {
      if (['SWING','ARROW','RUNE','DASH','KNOCKBACK'].includes(kind)) attack(fx,t);
      else if (['BLOCK','HIT','CRIT','HEAL','FROST','SILENCE','FALL'].includes(kind)) contact(fx,t);
      else milestone(fx,t);
    }
    ctx.restore();
  }

  function drawZone({x,y,radius,life,duration,talent,side},time) {
    const [base,particle,dark,bright]=zones[talent] ?? (side===0?zones.OVERLOAD:zones.EMBER);
    y=floorY(y);
    const depth=radius*.73;
    const warmup=.35+.65*out((duration-life)/.42);
    const fade=warmup*clamp(life/.68);
    ctx.save();
    ctx.globalAlpha=.43*fade; ctx.fillStyle=dark;
    ctx.beginPath(); ctx.ellipse(x,y,radius,depth,0,0,TAU); ctx.fill();
    ctx.globalAlpha=.68*fade;
    oval(x,y,radius,depth,bright,1.30);
    framePhase=(time*.34)%1;
    if(talent==='VENOM') {
      ctx.globalAlpha=.48*fade;
      for(let i=0;i<6;i++) {
        const p=(time*.25+i*.18)%1;
        const a=i*2.39996+x*.12+p*.28;
        const r=radius*(.18+.085*i);
        framePhase=p;
        stamp('mist',x+Math.cos(a)*r,y+Math.sin(a)*r*.73-3-p*7,radius*(.65+.18*p),depth*.82);
      }
    } else stamp(base,x,y,radius*1.85,depth*1.63);
    if (!reduced()) for (let i=0;i<5;i++) {
      const p=(time*.71+i*.233)%1;
      const a=x*.12+i*2.39996;
      const r=radius*(.27+.13*i);
      ctx.globalAlpha=fade*Math.sin(Math.PI*p)*.76;
      framePhase=p;
      stamp(particle,x+Math.cos(a)*r,y+Math.sin(a)*r*.73-p*16,12+i%2*3,16,0,i%2===1);
    }
    ctx.restore();
  }

  function drawRing(ring,time) {
    const x=160*ring, top=floorY(17+65*ring), bottom=floorY(147-65*ring), wall=floorY(17);
    const h=Math.max(0,bottom-top), w=Math.max(0,320-2*x);
    ctx.save();
    ctx.globalAlpha=.54;
    ctx.fillStyle='#482638';
    ctx.fillRect(0,wall,320,top-wall); ctx.fillRect(0,bottom,320,156-bottom);
    ctx.fillRect(0,top,x,h); ctx.fillRect(320-x,top,x,h);
    const phase=reduced()?0:Math.floor(time*14)%12;
    if (w>2 && h>2) {
      ctx.globalAlpha=.82;
      ctx.strokeStyle='#a04645'; ctx.lineWidth=4;
      ctx.strokeRect(x,top,w,h);
      ctx.strokeStyle='#ffce83'; ctx.lineWidth=1;
      ctx.setLineDash([8,4]); ctx.lineDashOffset=-phase;
      ctx.strokeRect(x,top,w,h); ctx.setLineDash([]);
    }
    if (!reduced()) for (let i=0;i<22;i++) {
      const px=(i*47+7)%320, py=wall+((i*23+phase*2)%(156-wall));
      if (px<x || px>320-x || py<top || py>bottom) rect(px,py,2,1,'#f3a685');
    }
    ctx.restore();
  }

  function drawShield(unit,x,y,size,back,time) {
    const bulkhead=unit.shieldArt==='BULKHEAD';
    const tech=unit.side===0;
    const art=tech?'panel':unit.shieldArt==='RIME_GUARD'?'icePanel':unit.shieldArt==='DAWN'||unit.shieldArt==='EXECUTE'?'brightPanel':'wardPanel';
    const tone=tech?'#87c3c9':art==='icePanel'?'#b2d4d9':art==='brightPanel'?'#ebc58e':'#cc90b4';
    const direction=back?-unit.facing:unit.facing;
    const latch=reduced()?1:Math.max(.22,out((1-(unit.shieldDeploy??0)-(back?0:.12))/.82));
    const px=x+direction*size*((bulkhead?.91:.69)-(bulkhead?.37:.23)*latch);
    const h=size*(bulkhead?back?.82:1:back?.65:.91);
    if(back&&!bulkhead) return;
    ctx.save();
    ctx.globalAlpha=latch*(back?.62:.86);
    framePhase=latch<.95?latch:(time*.49+x*.037)%1;
    stamp(art,px,y-h*.50-2,size*(bulkhead?.72:.63),h,0,direction<0);
    if(!back && latch<.94) {
      if(tech) line(px,y-h*.86,px,y-3,tone,1.5);
      else for(let i=0;i<3;i++) diamond(px+direction*i*3,y-h*.69-i*3,2,tone);
    }
    ctx.restore();
  }

  function drawGate(progress,outgoing) {
    const power=out(progress/.23)*(1-out((progress-.67)/.33));
    const close=outgoing?1-out(progress):out(progress/.40);
    const floor=106;
    for (const side of [0,1]) {
      const tech=side===0, direction=tech?1:-1, x=tech?23:302;
      const tone=tech?'#90c9cc':'#ecc086', dark=tech?'#243d50':'#523746';
      ctx.save();
      ctx.globalAlpha=power*.68;
      oval(x+direction*12,floor+17,22+close*10,13,tone,1.3);
      framePhase=progress;
      if (side===0) {
        const top=floor-48, bottom=floor+14;
        ctx.fillStyle='#344d6268';
        ctx.fillRect(x-11,top+6,22,bottom-top-6);
        line(x-10,top,x+9,top,dark,5);
        line(x+9,top,x+15,top+7,dark,5);
        line(x+15,top+7,x+15,bottom,dark,5);
        line(x+15,bottom,x+5,bottom+6,tone,2);
        line(x-11,top+9,x-11,bottom,dark,5);
        line(x-11,top+9,x-6,top+3,tone,1.5);
        line(x+14,top+9,x+14,bottom-2,tone,1.5);
        rect(x-13,bottom,7,4,tone);
        rect(x+9,bottom,8,4,tone);
        for(let i=0;i<8;i++) {
          const yy=top+6+i*7;
          const gap=Math.round(close*(8+i%3));
          rect(x-gap-5,yy,5,4,i%2?tone:dark);
          rect(x+gap,yy,5,4,i%2?dark:tone);
        }
        for(let i=0;i<4;i++) {
          const p=clamp((progress-i*.05)*1.3);
          const xx=x+direction*(outgoing?1-p:p)*28;
          line(xx,floor-28+i*14,xx+10,floor-28+i*14,tone,1.5);
          rect(xx-4,floor-29+i*14,2,2,'#cedfda');
        }
      } else {
        const h=31+12*close;
        const w=6+12*close;
        for(let i=0;i<10;i++) {
          const a=i*TAU/10+progress*.70;
          const xx=x+Math.cos(a)*w, yy=floor-19+Math.sin(a)*h;
          diamond(xx,yy,i%3===0?3.5:2.1,i%3===0?tone:'#9e7692',1.4);
        }
        oval(x,floor-19,w,h,dark,4);
        oval(x,floor-19,w*.88,h*.92,tone,1.15);
        stamp('seal',x-10,floor+12,53,26);
        for(let i=0;i<7;i++) {
          const p=(progress+i*.143)%1;
          const xx=x+direction*(6+(i*7)%23);
          rect(xx,floor+9-p*64,i%3===0?2:1,2,i%2?tone:'#d8b8ca');
        }
      }
      ctx.restore();
    }
  }
  function drawStatus(unit,x,y,size) {
    if (!unit.silenced && !unit.slowed && !unit.poisoned && !unit.enraged) return;
    framePhase=.4;
    const icons=[];
    if (unit.silenced) icons.push(['eclipse',violet]);
    if (unit.slowed) icons.push(['ice','#b9e7ff']);
    if (unit.poisoned) icons.push(['venom','#c9e576']);
    if (unit.enraged) icons.push(['redSweep',crimson]);
    for (const [i,[art,tone]] of icons.entries()) {
      const px=x+10*(i-(icons.length-1)/2), py=y-size-2;
      rect(px-5,py-4,10,8,'#26182be8');
      burst(art,px,py,11,tone);
    }
  }
  return {drawEffect,drawZone,drawRing,drawShield,drawGate,drawStatus};
}
