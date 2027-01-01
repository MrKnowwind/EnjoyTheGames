import {closeArena} from './stormfront.mjs?v=1.2.2';
import {wardImpact, guardHit} from './visuals.mjs?v=1.2.4';
import {paintBadges} from './status-icons.mjs?v=1.4.0-bonus';
import {makeStrikes} from './strikes.mjs?v=1.0.2';
import {discharge} from './discharge.mjs?v=arcs';
import {makePixelEffects} from './pixel-effects.mjs?v=pixel-atlas';

const TAU = Math.PI*2;
const clamp = n => Math.max(0,Math.min(1,n));
const out = n => 1-(1-clamp(n))**3;
const mix = (a,b,t) => a+(b-a)*t;
export const floorY = y => 38+y*.73;

const armor=new Set(['CLASSIC','FROST','ASH_WHEEL','QUAKE','VOLLEY','MENDER','DUSK_SHOT','BULWARK',
  'RAGE','FUSE','SAWBLADE','DRONE','BUCKSHOT','EXOSUIT','SPIDER','MORTAR','GYRO','CAPACITOR','HAWK','WORM','SHREDDER']);
export function impactMaterial(identity,side,kind) {
  if(side===0 && armor.has(identity)) return 'metal';
  if(identity==='GOLEM'||identity==='GARGOYLE') return 'stone';
  if(identity==='RIME_GUARD'||identity==='YETI') return 'ice';
  if(identity==='VOID_JELLY'||identity==='STORM') return 'spirit';
  if(identity && (kind==='HIT'||kind==='CRIT')){
    if(identity==='AQUA'||identity==='SLIME') return 'water';
    if(side===0||identity==='LANCE') return 'metal';
    if(side===1) return 'rune';
  }
  return null;
}

const hitInk={metal:'#ffac43',stone:'#efb574',ice:'#81eaff',spirit:'#c6a2ff',rune:'#eb9bff',water:'#72edff'};

export function impactFlash(kind,age,reduced) {
  const duration=kind==='HIT' ? .04 : kind==='CRIT' ? .09 : .14;
  return reduced ? 0 : clamp(1-age/duration);
}

const cyan='#56e6f3', teal='#147590', gold='#ffcd69', peach='#fff0bf', violet='#db9dff', crimson='#ff695b';
const skills = {
  FROST:     ['pulse','shard',cyan,39],
  ASH_WHEEL: ['slash','sweep','#ff9575',34],
  QUAKE:     ['quake','debris','#98ecf0',53],
  VOLLEY:    ['barrage','muzzle',cyan,37],
  ECLIPSE:   ['moon','eclipse','#cf9af7',40],
  ROSE_GUARD:['restore','bloom','#ffa2da',34],
  NIGHTFALL: ['rift','eclipse','#ac83ff',48],
  MENDER:    ['restore','reticle','#8dffe2',35],
  BULWARK:   ['ward','shieldHit',cyan,41],
  RAGE:      ['arc','arc',cyan,40],
  RIME_GUARD:['ward','ice','#a8e6ff',36],
  VENOM:     ['mark','venom','#d7ec7c',34],
  BLOODAXE:  ['slash','redSweep',crimson,53],
  WARD:      ['ward','shieldHit','#b9e2ff',31],
  RAM:       ['quake','debris',gold,32],
  PIERCE:    ['beam','muzzle','#a4ffe9',26],
  EMBER:     ['fire','ember','#ffb052',31],
  AID:       ['restore','bloom','#9dfcb7',30],
  JAM:       ['mark','reticle','#ff9abf',29],
  ANCHOR:    ['pulse','reticle','#8bf9fb',56],
  SCAN:      ['lock','reticle','#94c9ff',33],
  BULKHEAD:  ['deploy','shieldHit',cyan,29],
  OVERLOAD:  ['storm','shard',cyan,47],
  SHROUD:    ['rift','eclipse',violet,38],
  BLOOD_MOON:['vortex','redSweep','#ff837f',62],
  DAWN:      ['restore','holy',peach,46],
  CHAIN:     ['arc','holy','#e6bbff',35],
  METEOR:    ['meteor','debris','#ecaa6b',34],
};

const zones = {
  EMBER: ['seal','ember','#683718','#eaa254'], VOLLEY: ['reticle','muzzle','#193e56','#61cfee'],
  OVERLOAD: ['reticle','shard','#103c51','#7af5fb'], RAGE: ['reticle','arc','#223b59','#9baeff'],
  VENOM: ['venom','venom','#3a4322','#bbc960'], QUAKE: ['debris','shard','#433e39','#c8be9b'],
  NIGHTFALL: ['eclipse','eclipse','#321e47','#bd95ef'],
};

export function effectDuration(kind,talent,life,value) {
  if (kind==='SIGNATURE' && (talent==='RAGE'||talent==='CHAIN')) return .48+value*.065;
  if (life) return life;
  if (kind==='SIGNATURE') return ['FROST','QUAKE','BLOODAXE','ASH_WHEEL','VOLLEY','RAM'].includes(talent)?1.05:.88;
  return {DASH:.32,SWING:.24,CRIT:.53,HIT:.24,RING_HIT:.42,FALL:.64,HEAL:.63,FROST:.47,BLOCK:.38,FRENZY:1,RING:1.08,BUD_HIT:.38}[kind] ?? .38;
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
    pixels.draw(ctx,name,reduced()?.50:framePhase,-Math.floor(w/2),-Math.floor(h/2),w,h);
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
    const {x,y,toX,toY,age,value,seed,talent}=fx;
    const magic=talent==='CHAIN';
    const tone=magic?'#ce9cea':cyan;
    const elapsed=age-(reduced()?0:value*.065);
    if (elapsed<0 || elapsed>=.48) return;
    const t=elapsed/.48;
    ctx.globalAlpha=(1-t)**.55;
    discharge(ctx,toX,toY-15,x,y-14,seed,t,magic?'astral':'plasma',reduced(),magic?1:1.25);
    if(magic) {
      const r=4+out(t)*8;
      diamond(x,y-14,r,'#efadff',1.25);
      diamond(x,y-14,r*.54,'#fff2bd');
    } else {
      oval(x,y,4+12*out(t),2.8+6*out(t),'#a0e6ff',1);
      if(t<.52) burst('arc',x,y-14,23,tone);
    }
    motes(x,y-11,t,seed,tone,7,24);
  }

  function windup({x,y,talent,side,age,duration,seed},t) {
    const tech=side===0, r=19-8*out(t);
    const tone=skills[talent]?.[2] ?? (tech?cyan:violet);
    ctx.globalAlpha=.65+.32*t;
    const spin=reduced()?0:t*Math.PI;
    if(talent==='CHAIN'||talent==='RAGE'||talent==='FROST') {
      const magic=talent==='CHAIN';
      const cy=y-(magic?26:14);
      if(magic) diamond(x,cy,r*.57,tone);
      else bracket(x,cy,r,r*.63,tone);
      for(const d of [-1,1]) {
        const dx=d*r,dy=Math.sin(spin*2)*d*6;
        if(talent==='FROST') stamp('shard',x+dx,cy+dy,11);
        else discharge(ctx,x+dx,cy+dy,x,cy,seed+d,t*.55,magic?'astral':'plasma',reduced(),.65);
      }
    } else if(talent==='BIND') {
      for(const d of [-1,1]) {
        for(let i=0;i<4;i++) diamond(x+d*(r-i*2),y-2-i*5,2.6,'#d3a0ff');
      }
    } else if(talent==='VENOM'||talent==='AID'||talent==='ROSE_GUARD') {
      const art=talent==='VENOM'?'venom':talent==='AID'?'bloom':'petals';
      for(let i=0;i<3;i++) {
        const a=spin+i*TAU/3;
        stamp(art,x+Math.cos(a)*r,y-6-t*10+Math.sin(a)*r*.45,11);
      }
    } else if(talent==='EMBER'||talent==='SOLAR_FIREBALL') {
      stamp('flame',x,y-17-9*t,11+10*t,15+12*t);
      if(talent==='SOLAR_FIREBALL') oval(x,y-26,17-t*7,6,gold);
    } else if(talent==='GARGOYLE'||talent==='GRIFFIN') {
      for(const d of [-1,1]) for(let i=0;i<3;i++) {
        const px=x+d*(7+i*5);
        if(talent==='GRIFFIN') line(px,y-3,px+d*5,y-8-7*t,peach);
        else rect(px,y-3-(i+1)*t*3,3,3,'#c3a991');
      }
    } else if(talent==='VOLLEY'||talent==='PIERCE'||talent==='BUCKSHOT') {
      const count=talent==='VOLLEY'?3:talent==='PIERCE'?1:5;
      for(let i=0;i<count;i++) {
        const py=y-14+(i-(count-1)*.5)*4;
        line(x-r,py,x+r,py,tone+'74',1);
        rect(x-r+2*r*t,py-1,3,2,peach);
      }
    } else if(talent==='ASH_WHEEL'||talent==='BLOODAXE') {
      stamp(talent==='BLOODAXE'?'redSweep':'sweep',x,y-13,30,30,spin);
    } else if(talent==='ECLIPSE'||talent==='NIGHTFALL') {
      stamp('eclipse',x,y-24,13+13*t);
      if(talent==='NIGHTFALL') for(const d of [-1,1]) diamond(x+d*r,y-9,4,violet);
    } else if (tech) {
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
      if (style==='moon') {
        const edge=radius*(.78+.22*jump);
        ctx.beginPath(); ctx.ellipse(x,y,edge,edge*.73,0,0,TAU);
        ctx.fillStyle='#802dbb59'; ctx.fill();
        oval(x,y,edge,edge*.73,color,1.55);
        oval(x,y,edge*.85,edge*.62,'#ab79df',1.05);
        return;
      }
      if(radius>0 && ['pulse','quake','slash','fire','vortex','meteor'].includes(style)) {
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
      case 'meteor':
        if(t<.4) {
          line(x+17*(1-t),y-39*(1-t),x,y-2,'#ff915993',5*(1-t));
          line(x+10,y-24,x,y-2,'#fff4ac',1.6);
        }
        for(let i=0;i<5;i++) {
          const a=i*TAU/5+seed;
          diamond(x+Math.cos(a)*radius*jump,y+Math.sin(a)*radius*jump*.73-8*Math.sin(t*Math.PI),2,gold);
        }
        burst('debris',x,y-7,23+25*jump,color);
        ctx.globalAlpha*=.68;
        oval(x,y,radius*(.50+.48*jump),radius*(.50+.48*jump)*.73,color,1.5);
        break;
      case 'slash':
        if(talent==='ASH_WHEEL') {
          for(let i=0;i<9;i++) {
            const a=i*TAU/9+(reduced()?0:t*4);
            const r=width*.56;
            line(x+Math.cos(a)*r,impact+Math.sin(a)*r*.64,
              x+Math.cos(a+.32)*r*.76,impact+Math.sin(a+.32)*r*.49,color,2);
          }
        } else {
          for(const d of [-1,1]) line(x+d*width*.44,impact-15*jump,x-d*width*.28,impact+11*jump,'#ff7076',1.6);
        }
        burst(art,x,impact,23+width*.66,color,face?.34:-.34,face);
        break;
      case 'quake':
        if(talent==='RAM') {
          const d=Math.sign(x-toX)||1;
          for(let i=0;i<3;i++) {
            const px=x+d*(i*5+13*jump);
            line(px-d*5,y-19,px,y-12,gold,2);
            line(px-d*5,y-5,px,y-12,peach,1.3);
          }
          stamp('debris',x,y-4,22);
          break;
        }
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
        const strength=3.2*(1-t*.72);
        ctx.lineCap='round';
        if (t<.66) {
          line(toX,toY-15,x,impact,'#183245',strength+3);
          line(toX,toY-15,x,impact,color,strength);
          line(toX,toY-15,x,impact,peach,1);
          if(!reduced()) for(let i=0;i<3;i++) {
            const q=clamp(t*2-i*.12);
            if(q>0&&q<1) diamond(mix(toX,x,q),mix(toY-15,impact,q),2.7,cyan);
          }
        }
        burst(art,x,impact,24+width*.36,color,Math.atan2(y-toY,x-toX));
        break;
      }
      case 'barrage':
        for (let i=0;i<3;i++) {
          const phase=clamp((t-i*.10)*1.5);
          if (!phase || phase>=1) continue;
          const px=x+(i-1)*width*.38, py=y-[0,6,2][i];
          const height=45*(1-phase);
          if(phase<.55) {
            const edge=10*(1-phase);
            oval(px,py,edge,edge*.52,'#94edff');
            line(px-edge-3,py,px-edge+1,py,peach);
            line(px+edge-1,py,px+edge+3,py,peach);
          }
          line(px+8,py-height-4,px,py,'#2878ba85',4.6);
          line(px+8,py-height-4,px,py,'#88eaff',2);
          line(px+8,py-height-4,px,py,'#e0fbff',.8);
          oval(px,py,3+8*phase,2+4*phase,'#8edcfa',1);
          burst(art,px,py-3,14+9*(1-phase),color,-1.2);
        }
        break;
      case 'storm':
        for (let i=0;i<4;i++) {
          const a=i*TAU/4+seed*.15;
          const tx=x+Math.cos(a)*width*.64, ty=y+Math.sin(a)*width*.29;
          discharge(ctx,x,y-14,tx,ty,seed+i,t,'plasma',reduced(),.83);
          diamond(tx,ty,3+3*(1-t),'#c7fcff');
        }
        break;
      case 'fire':
        if (talent==='EMBER') {
          burst('ember',x,y-10-15*jump,17+width*.72,color);
          break;
        }
        for (const [i,offset] of (reduced()?[0]:[-1,0,1]).entries()) {
          const phase=clamp((t-i*.04)*1.11), lift=out(phase/.20)*(1-out((phase-.50)/.50)*.86);
          if (lift<.09) continue;
          const h=size*(offset===0?1:.60)*lift;
          framePhase=phase;
          stamp(art,x+offset*size*.32,y-h/2+2,size*.60,h,0,offset<0);
        }
        break;
      case 'ward':
        if(talent==='RIME_GUARD') {
          for(let i=-2;i<=2;i++) {
            const h=(22-Math.abs(i)*5)*rising;
            stamp('ice',x+i*7,y-h*.5,12,h,i*.28);
          }
          break;
        }
        if(talent==='WARD') {
          oval(x,impact,width*.49,width*.63,color,1.3);
          diamond(x,impact,width*.34,peach,1.4);
          break;
        }
        for (const d of [-1,1]) {
          const cx=x+d*(width*.35+(1-rising)*6);
          burst(art,cx,impact,width*.45,color,d*.26,d>0);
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
        if(talent==='ROSE_GUARD') break;
        if(talent==='AID') {
          for(const d of [-1,1]) {
            const px=x+d*(6+7*Math.sin(t*Math.PI));
            line(x,y-3,px,y-7-20*jump,color,1.3);
            stamp('bloom',px,y-7-20*jump,12);
          }
          break;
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
          for(let i=0;i<5;i++) {
            const u=i/4;
            const px=mix(toX,x,u),py=mix(toY-16,impact,u)-Math.sin(u*Math.PI)*6;
            diamond(px,py,2.4,'#efbcff');
          }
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
        if (talent==='JAM') {
          for(let i=0;i<6;i++) {
            const shift=(i%2?1:-1)*(2+6*(1-t));
            rect(x-9+shift,y-27+i*3,10+i,1,i%2?cyan:'#ff6b99');
          }
          line(x-width*.37,y-10,x+width*.34,y-28,peach,2.5);
        }
        break;
      case 'moon':
        for(let i=0;i<6;i++){
          const a=TAU*i/6;
          const px=x+Math.cos(a)*radius*.72,py=y+Math.sin(a)*radius*.53;
          stamp('ice',px,py-6*jump,10,6+14*jump,Math.cos(a)*.4);
        }
        burst(art,x,y-17,width*.74,color);
        for(let i=0;i<5;i++) {
          const a=i*TAU/5+.18;
          const px=x+Math.cos(a)*radius*(.34+.58*jump);
          const py=y+Math.sin(a)*radius*(.25+.42*jump);
          diamond(px,py-3,2.4,'#ead0ff',1);
          line(px-3,py+2,px+3,py+2,'#8963cb',1);
        }
        break;
    }
    motes(x,impact,t,seed,color,size>=42?10:6,size*.88,style==='vortex');
  }

  const strike=makeStrikes(ctx,{line,rect,oval,diamond,stamp,discharge,reduced});
  function attack(fx,t) {
    const {kind,x,y,toX,toY,side,talent,seed}=fx;
    const tech=side===0, tone=tech?cyan:gold;
    const dx=toX-x, dy=toY-y, angle=Math.atan2(dy,dx);
    if (talent!=='CLOAK' && (kind==='SWING'||kind==='ARROW'||kind==='RUNE') && strike(fx,t)) return;
    if (kind==='SWING') {
      const face=dx<0;
      ctx.globalAlpha=.86*(1-t)**.7;
      burst(tech?'muzzle':'sweep',x+Math.sign(dx||1)*(11+out(t)*5),y-12,20+out(t)*11,tone,tech?angle:0,face);
    } else if (kind==='DASH' && talent==='PHASE_GUARD') {
      for (const [px,py,side] of [[x,y,-1],[toX,toY,1]]) {
        const reach=4+out(t)*11;
        const center=py-11;
        line(px-side*reach,center-6,px+side*reach,center-6,'#85edff',1.1);
        line(px+side*3,center+2,px+side*reach*.87,center+2,'#378ec2',1.4);
        oval(px,py-3,reach,reach*.30,'#65dbf3c8',.85);
        if (!reduced()) motes(px,center,t,seed+side,'#81e5ff',6,18);
      }
    } else if (kind==='DASH' && !tech) {
      const venom=fx.actor===11||talent==='VENOM', blood=talent==='BLOODAXE';
      const color=venom?'#cce975':blood?'#ff725b':'#bb88ff';
      const q=out(t);
      if(venom) {
        for(let i=0;i<4;i++) {
          const u=clamp(q-i*.19);
          stamp('venom',x+dx*u,y+dy*u-7,16-i*2);
        }
      } else if(blood) {
        for(const d of [-1,1]) line(x,y-11,toX,toY-11+d*6*q,color,1.6);
        stamp('redSweep',toX,toY-14,26,26,angle);
      } else {
        for(const u of [0,1]) {
          const px=x+dx*u,py=y+dy*u-13;
          oval(px,py,2+5*(1-t),13,color);
          diamond(px,py,9*(1-t),peach);
        }
        line(x,y-12,x+dx*q,y-12+dy*q,'#9969da91',2);
      }
    } else if (kind==='DASH' || kind==='KNOCKBACK') {
      const dash=kind==='DASH';
      const color=dash?tone:gold;
      for (let i=0;i<(reduced()?1:3);i++) {
        const p=out(t)*.58+i*.14;
        const ux=mix(x,toX,p), uy=mix(y,toY,p)-4-i*3;
        line(ux,uy,ux+dx*.22,uy+dy*.22,color,2.3-i*.5);
      }
      if (dash && t<.61) burst('reticle',toX,toY-10,22,color,angle);
      if (!dash) burst('debris',toX,toY-4,18+out(t)*9,color,0,dx<0);
      motes(toX,toY-5,t,seed,color,5,17);
    } else if (talent==='CLOAK') {
      const direction=Math.sign(dx)||1;
      const mx=x+direction*12.6, my=y-17;
      const px=mix(mx,toX,t), py=mix(my,toY-13,t);
      const tail=Math.max(0,t-.58);
      ctx.globalAlpha=.84;
      line(mix(mx,toX,tail),mix(my,toY-13,tail),px,py,'#46ccd0',2);
      line(mix(mx,toX,Math.max(0,t-.23)),mix(my,toY-13,Math.max(0,t-.23)),px,py,'#e6fff4',1.15);
      if(t<.52) {
        line(mx,my,mx+direction*8*(1-t),my-1,'#ffdb9f',1.5);
        rect(mx-direction*7-direction*t*8,my-t*5,2,1,'#ffbd79');
        if(!reduced()) rect(mx+direction*2, my-2-t*4,1+t*3,1,'#c0eddf9c');
      }
    } else {
      const meteor=talent==='METEOR';
      const arc=meteor?29:kind==='RUNE'?9:0;
      const u=mix(x,toX,t), v=mix(y,toY,t)-13-Math.sin(Math.PI*t)*arc;
      const tail=Math.max(0,t-(kind==='RUNE'?.23:.40));
      const ty=mix(y,toY,tail)-13-Math.sin(Math.PI*tail)*arc;
      const tx=mix(x,toX,tail);
      line(tx,ty,u,v,tech?teal:'#634283',3);
      line(tx,ty,u,v,meteor?gold:kind==='RUNE'&&!tech?violet:tone,meteor?2.4:1.5);
      if (t<.96) {
        const art=meteor?'flame':kind==='RUNE'?(tech?'shard':'ember'):tech?'muzzle':'holy';
        burst(art,u,v,talent==='CLASSIC'?13:19,tone,angle);
      }
    }
  }

  const shieldInk={
    BUCKSHOT:'#ffb265', QUAKE:'#ffc168', BULWARK:'#76f4ff', BULKHEAD:'#92ccff',
    LASER_BLADE:'#52ffea', PHASE_GUARD:'#7bedff', MISSILE_SALVO:'#ffcb83',
    ROSE_GUARD:'#ffa4cb', RIME_GUARD:'#b8edff', GRIFFIN:'#dbbaff',
    DAWN:'#fff1ae', EXECUTE:'#ffc35b', PRAYER:'#ffe19a', WILDFIRE:'#ff8e56', NIGHTFALL:'#c694ff'
  };
  function shatter({x,y,seed},t,ink) {
    const rise=out(t), count=reduced()?4:9;
    for(let i=0;i<count;i++) {
      const a=seed+i*TAU/count,dx=Math.cos(a),dy=Math.sin(a);
      const r=9+rise*(reduced()?4:10+i%3*4);
      const px=x+dx*r,py=y-13+dy*r*.76+t*t*10;
      const len=(1-t)*(3+i%3);
      ctx.beginPath();
      ctx.moveTo(px+dx*len,py+dy*len);
      ctx.lineTo(px-dy*2,py+dx*2);
      ctx.lineTo(px-dx*len+dy,py-dy*len-dx);
      ctx.fillStyle=ink;ctx.fill();
      line(px,py,px+dx*len,py+dy*len,'#fff7df',.8);
    }
  }

  function fragments({x,y,seed,material,kind,toX,toY},t) {
    const fall=kind==='FALL', count=fall?8:kind==='CRIT'?7:5;
    const spread=out(t)*(fall?26:kind==='CRIT'?24:18);
    const incoming=Math.atan2(y-toY,x-toX);
    for(let i=0;i<count;i++){
      const a=fall?seed+2.4*i:incoming+(i%2?Math.PI:0)+Math.sin(seed+i*1.87)*1.12;
      const dx=Math.cos(a), dy=Math.sin(a);
      const px=x+dx*spread*(.62+.19*(i%3));
      const py=y-12+dy*spread*.55+(fall?22:10)*t*t-6*t;
      if(material==='rune'){
        if(!fall && i%2) rect(px,py,1,1,'#fff2ff');
        else diamond(px,py,(fall?1.1:.55)+(1-t)*1.25,i%2?'#fff2ff':'#dc8dff',fall?1.1:.7);
      }else if(material==='water'){
        rect(px,py,2,3,'#51cfe8');
        rect(px,py,1,1,'#ebffff');
      }else if(material==='spirit'){
        const h=y-9-(fall?29:14)*t-i%3*3;
        const u=x+dx*spread*.58+Math.sin(t*6+a)*2;
        line(u,h,u+dy*2,h+(fall?7:4)*(1-t),i%2?'#ad92ff':'#80defa',1.5);
        if(fall && i%2===0) diamond(u,h,2.5*(1-t),'#dabaff');
        rect(u,h,1,1,'#f5eeff');
      }else if(material==='ice'){
        const length=(fall?7:4)*(1-t);
        line(px,py,px+dx*length,py+dy*length,'#54b5e0',fall?2.4:1.5);
        line(px,py-1,px+dx*length,py+dy*length-1,'#e2ffff');
      }else if(material==='stone'){
        const w=fall?4+i%3:2+i%2;
        rect(px,py+1,w,w-2,'#694436');
        rect(px+1,py,w-2,w-1,'#b98551');
        rect(px+1,py,w-2,1,'#ffda99');
      }else if(fall&&i%2===0){
        ctx.save();
        ctx.translate(Math.round(px),Math.round(py));
        ctx.rotate(Math.round((a+5*t)*4/Math.PI)*Math.PI/4);
        rect(-4,-2,8,4,'#1a2239');
        rect(-3,-2,6,3,'#53789e');
        rect(-3,-2,5,1,'#c4f3ff');
        rect(1,0,1,1,'#172335');
        ctx.restore();
      }else{
        const length=(fall?5:2+i%4)*(1-t);
        line(px,py,px+dx*length,py+dy*length,'#ffac46',fall?1.5:.8);
        rect(px+dx*length,py+dy*length,1,1,'#fff1be');
      }
    }
  }

  function contactSpark(fx,critical) {
    const p=fx.age/(critical ? .15 : .105);
    if(p>=1) return;
    const {x,y,toX,toY,material,seed}=fx;
    const angle=Math.atan2(y-toY,x-toX);
    const reach=(critical?14:9)*(.7+.5*out(p));
    const ink=hitInk[material];
    const cx=Math.round(x-3*Math.cos(angle)), cy=Math.round(y-13-2*Math.sin(angle));
    ctx.save();
    ctx.globalAlpha*=1-p*p;
    // Half a world unit is one pixel on the arena backing canvas.
    const cut=angle+(seed%2<1?1:-1)*1.12;
    const rays=critical?6:4;
    for(let i=0;i<rays;i++){
      const a=i<2?cut+i*Math.PI:angle+Math.PI+(i%2?1:-1)*(.5+.18*Math.sin(seed+i)+(i>=4?.52:0));
      const len=reach*(i===0?1:i===1?.56:.58+.24*Math.cos(seed+i));
      const dx=Math.cos(a),dy=Math.sin(a);
      // Merge only adjacent one-pixel tips. The overlapping translucent core keeps its draw order.
      let k=Math.ceil(len*2);
      ctx.fillStyle=ink;
      while(k*.5/len>=.82) {
        const x0=Math.round(dx*k),y0=Math.round(dy*k);
        let x1=x0,y1=y0;
        k--;
        while(k*.5/len>=.82) {
          const x2=Math.round(dx*k),y2=Math.round(dy*k);
          if(Math.abs(x2-x1)+Math.abs(y2-y1)!==1 || (x2!==x0 && y2!==y0)) break;
          x1=x2; y1=y2; k--;
        }
        ctx.fillRect(cx+(Math.min(x0,x1)-1)*.5,cy+(Math.min(y0,y1)-1)*.5,
          (Math.abs(x1-x0)+1)*.5,(Math.abs(y1-y0)+1)*.5);
      }
      for(;k>=0;k--){
        const d=k*.5, u=d/len;
        const px=cx+Math.round(dx*k)*.5,py=cy+Math.round(dy*k)*.5;
        const w=u<.24?2:u<.56?1.5:1;
        ctx.fillStyle=ink;
        ctx.fillRect(px-.5,py-.5,w,w);
        if(u<.72){
          ctx.fillStyle='#fff9de';
          ctx.fillRect(px,py,w-.5,w-.5);
        }
      }
    }
    rect(cx-1,cy-1,2,2,'#fffde5');
    ctx.restore();
  }

  // The three columns of a block flash often stay on the same pixel for many rows.
  const columnBlocks=new Set(['CLASSIC','PRAYER','PHASE_GUARD','RIME_GUARD','BUCKSHOT','WARD']);
  const blockColors=[['#e5ffff','#68e7ee','#348fa7'],['#fff6ff','#e1bdff','#ac82e6']];
  const goldBlock=['#ffffd9','#ffdc89','#eb9f54'],iceBlock=['#ffffff','#bbf6ff','#6fc4ef'];
  function blockFlash(fx,t,dir) {
    const frost=fx.talent==='RIME_GUARD';
    const gold=fx.talent==='PRAYER'||fx.talent==='BUCKSHOT';
    const colors=frost?iceBlock:gold?goldBlock:blockColors[fx.side];
    const q=1-(1-t)**3;
    const x=fx.x+dir*13,y=fx.y-13,r=2*(3+8*q),limit=Math.round(r);
    ctx.save();
    ctx.globalAlpha*=Math.min(1,(1-t)*2);
    let start=-limit,last;
    for(let j=-limit;j<=limit+1;j++) {
      const u=j/r;
      const col=Math.round((x+dir*((fx.side&&!frost?-4*u*u:0)+2*q))*2);
      if(j>start && (col!==last || j>limit)) {
        for(let k=0;k<3;k++) {
          ctx.fillStyle=colors[k];
          ctx.fillRect((last+dir*k)*.5,Math.round(y*2+start)*.5,.5,(j-start)*.5);
        }
        start=j;
      }
      last=col;
    }
    for(let i=0;i<3;i++) {
      const z=(i/2-.5)*2.7,dist=q*(4+i*3),dx=Math.cos(z),dy=Math.sin(z);
      const px=x+dir*(dist*dx-t*t*3),py=y+(dist+4)*dy+t*t*7;
      for(let j=0;j<5;j++) {
        ctx.fillStyle=colors[j>>1];
        ctx.fillRect(Math.round((px-j*dir*dx*.55)*2)*.5,Math.round((py-j*dy*.55)*2)*.5,.5,.5);
      }
    }
    ctx.restore();
  }

  function contact(fx,t) {
    const {kind,x,y,toX,side,seed,value,talent}=fx;
    const direction=Math.sign(toX-x)||1, rise=out(t);
    switch (kind) {
      case 'RING_HIT': {
        oval(x,y,3+11*rise,1+4*rise,'#e7a2bfab',1.15);
        motes(x,y-5,t,seed,'#e3a7c5',5,12);
        break;
      }
      case 'HIT':
      case 'CRIT': {
        const critical=kind==='CRIT', color=side===0?cyan:gold;
        const detailed=fx.material&&!reduced();
        if(detailed) fragments(fx,t);
        else if (t<.84) burst(critical?'impact':side===0?'shieldHit':'impact',x,y-13,critical?24+14*rise:12+8*rise,color,direction*.24);
        const flash=detailed?0:impactFlash(kind,fx.age,reduced());
        if(flash>0){
          ctx.save();
          ctx.globalAlpha*=flash;
          const span=critical?9:4;
          line(x-span,y-13,x+span,y-13,'#fff6ce',critical?2:1);
          line(x,y-13-span*.65,x,y-13+span*.65,'#ffffff');
          ctx.restore();
        }
        if(detailed) contactSpark(fx,critical);
        else motes(x,y-13,t,seed,color,critical?9:4,critical?24:12);
        if(!reduced() && !fx.material && (critical || t<.52)) {
          const angle=Math.atan2(y-fx.toY,x-toX)+seed*.013;
          const reach=(critical?21:10)*rise;
          for(const d of [-1,1]) {
            const a=angle+d*.52;
            line(x+Math.cos(a)*reach*.3,y-13+Math.sin(a)*reach*.3,
              x+Math.cos(a)*reach,y-13+Math.sin(a)*reach,critical?peach:color,critical?1.8:1);
          }
        }
        if (critical) number(x,y-21-rise*17,value,peach,true);
        break;
      }
      case 'BLOCK': {if(!reduced()&&(talent==='ROSE_GUARD'||talent==='LASER_BLADE')){wardImpact(ctx,fx,t,direction);break}
        if(!reduced() && !fx.depleted && blockColors[side] && columnBlocks.has(talent)) {
          blockFlash(fx,t,direction);
          break;
        }
        if(!reduced()&&guardHit(ctx,fx,t,direction))break;
        const ink=shieldInk[talent]??(side===0?cyan:violet);
        if(fx.depleted) shatter(fx,t,ink);
        if(fx.depleted && t>.38) break;
        if (talent==='PHASE_GUARD') {
          const px=x+direction*7, py=y-13;
          const shard=2+rise*10;
          line(px-3,py-9-rise*3,px+direction*5,py-3,'#dcfbff',1.35);
          line(px+direction*5,py-3,px+direction*shard,py+4+rise*4,'#66d7fb',1.5);
          line(px-direction*4,py+8,px+direction*2,py+3,'#92e8ff',1);
          if (!reduced()) motes(px,py,t,seed,'#8ae7ff',9,19);
          break;
        }
        if (talent==='MISSILE_SALVO') {
          const px=x+direction*11;
          oval(px,y-16,6+rise*7,10+rise*5,'#ffe1a2',1.5);
          line(px-direction*4,y-22,px+direction*3,y-14,'#fff2cf',1.6);
          motes(px,y-14,t,seed,gold,5,16);
          break;
        }
        const px=x+direction*10,py=y-13;
        const reach=4+rise*6;
        ctx.save();
        ctx.translate(px,py);
        ctx.scale(direction,1);
        if(talent==='LASER_BLADE') {
          line(-5,reach,6,-reach,ink,3);
          line(-5,reach,6,-reach,'#f2ffff');
        } else if(talent==='BULWARK') {
          for(let i=-1;i<=1;i++) {
            const u=i===0?3:-1;
            ctx.beginPath();
            for(let j=0;j<6;j++) {
              const a=j*TAU/6;
              ctx.lineTo(u+Math.cos(a)*4,i*6+Math.sin(a)*4);
            }
            ctx.closePath();ctx.strokeStyle=ink;ctx.lineWidth=1.3;ctx.stroke();
          }
        } else if(talent==='ROSE_GUARD') {
          stamp('petals',0,0,21+rise*8);
          for(let i=0;i<3;i++) diamond(i*4,4-i*rise*6,2,ink);
        } else if(talent==='RIME_GUARD') {
          for(let i=-1;i<=1;i++) stamp('ice',rise*4,i*6,11,14,1.57+i*.4);
        } else if(talent==='GRIFFIN') {
          for(let i=0;i<3;i++) line(-4,i*4,reach-i*2,i*4-9,ink,1.6);
        } else if(talent==='DAWN'||talent==='PRAYER'||talent==='EXECUTE') {
          if(talent==='DAWN') oval(1,0,reach,reach,ink,1.5);
          if(talent==='PRAYER') diamond(0,0,reach,ink,1.2);
          line(0,-reach,0,reach,ink,2);
          line(-5,-3,5,-3,peach,1.6);
        } else if(side===0) {
          const n=talent==='QUAKE'?4:talent==='BULKHEAD'?3:2;
          for(let i=0;i<n;i++) {
            const h=reach*2/n, v=i*h-reach;
            line(0,v,2,v+h*.72,ink,2);
          }
          line(0,0,reach,0,peach,1.5);
        } else {
          const a=talent==='NIGHTFALL'?Math.PI:0;
          ctx.beginPath();ctx.arc(-4,0,reach,a-1.1,a+1.1);
          ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.stroke();
          diamond(2,0,reach*.5,peach);
        }
        ctx.restore();
        motes(px,py,t,seed,ink,4,14);
        break;
      }
      case 'HEAL':
        if (talent==='MENDER') {
          const sweep=(y-21)+16*rise;
          if(reduced()&&Math.hypot(x-toX,y-fx.toY)>5) line(toX,fx.toY-14,x,sweep,'#8bd9ce',1.2);
          bracket(x,y-13,8+rise*3,8,'#8bd9ce',1);
          line(x-8,sweep,x+8,sweep,'#cde7dc',1.3);
        } else if (talent==='BLOODAXE') {
          const travel=out(t/.67);
          for(let i=0;i<4;i++) {
            const p=clamp(travel-i*.12);
            rect(mix(toX,x,p),mix(fx.toY,y,p)-11-Math.sin(p*Math.PI)*(10+i*2),2,2,i%2?'#f0aa86':'#be5763');
          }
        } else if(talent==='ROSE_GUARD' || side===1 && fx.actor===3) {
          stamp('petals',x,y-8-rise*13,19);
        } else if(talent==='DAWN' || side===1 && fx.actor===17) {
          diamond(x,y-9-rise*12,5,peach);
          line(x,y-6,x,y-23-rise*7,gold,1.4);
        } else {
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
        if(fx.material&&!reduced()){
          if(fx.material==='metal'&&t<.34) stamp('impact',x,y-9,18+9*rise);
          if(fx.material==='spirit') stamp('eclipse',x,y-9-rise*12,25*(1-t));
          fragments(fx,t);
          break;
        }
        if(side===1) {
          stamp('eclipse',x,y-6-rise*9,22*(1-t));
          for(const d of [-1,1]) diamond(x+d*rise*8,y-6-rise*19,3*(1-t),violet);
        } else burst('debris',x,y-3,24+rise*13,'#d59e7d');
        motes(x,y-2,t,seed,side===1?violet:'#e3ac88',8,27);
        break;
    }
  }

  function specialist(fx,t) {
    const {kind,x,y,radius,value,seed,toX,toY,talent,side}=fx;
    const rise=out(t);
    if(kind==='ARM') {
      ctx.globalAlpha=.7+.3*t;
      for(const d of [-1,1]) {
        const px=x+d*10;
        for(let i=0;i<4;i++) {
          rect(px-1,y-5-i*3,3,2,t*4>=i?'#ff874e':'#783d3a');
        }
        if(!reduced()) {
          const q=(t*4+(d+1)*.25)%1;
          line(px,y-17,px+d*q*6,y-17-q*7,'#ffd991',1);
        }
      }
      return;
    }
    if(kind==='SHIELD_BREAK' && talent==='PRAYER') {
      const extent=radius*(.38+.62*out(t));
      oval(x,y,extent,extent*.73,'#ffc888',1.25);
      if (t<.70) oval(x,y,extent*.84,extent*.61,'#fff1be',.9);
      for (let i=0;i<(reduced()?4:9);i++) {
        const angle=seed+(i*TAU/9);
        const distance=extent*(.65+(i%3)*.13);
        const px=x+Math.cos(angle)*distance;
        const py=y+Math.sin(angle)*distance*.73-(4+i%3*2)*Math.sin(t*Math.PI);
        diamond(px,py,i%3===0?2.1:1.2,i%2?gold:peach,.8);
      }
      if (t<.27) burst('holy',x,y-10,15+rise*5,gold);
    } else if(kind==='SHIELD_BREAK') {
      shatter(fx,t,talent==='FUSE'?'#ffbb74':'#c5ecff');
    } else if(kind==='REVEAL') {
      for(let i=0;i<4;i++) {
        const h=6+i*5;
        line(x-13+rise*9,y-h,x+12-rise*7,y-h,'#8dcccd',1.35);
      }
    } else if(kind==='ROOT') {
      for(const d of [-1,1]) for(let i=0;i<5;i++) {
        const px=x+d*(i-2)*5;
        diamond(px,y-2-i*rise*3,3.4,i%2?violet:peach,1.1);
      }
      motes(x,y-2,t,seed,'#d3a0ff',7,18,true);
    } else if(kind==='PRAY') {
      const height=18+rise*18;
      for(const d of [-1,1]) {
        const px=x+d*(12+rise*3);
        line(px,y-4,px,y-height,'#f5c888',1.25);
        diamond(px,y-height,2.1,peach,1.1);
      }
      burst('holy',x,y-height,19+rise*8,gold);
    } else if(kind==='BARRIER') {
      if(Math.hypot(x-toX,y-toY)>5) {
        const p=out(t/.72);
        const px=mix(toX,x,p), py=mix(toY-17,y-13,p)-Math.sin(p*Math.PI)*7;
        diamond(px,py,1.7,peach,1.15);
        if(t>.24) oval(x,y-9,7+rise*5,2.4+rise*2,gold,1);
      } else if(value>0) burst('holy',x,y-18,20+rise*6,gold);
    } else if(kind==='BUD_HIT') {
      burst('petals',x,y-9,14+rise*9,'#ffb2d3');
      motes(x,y-6,t,seed,'#ffabd1',5,13);
    } else if(kind==='MISSILE') {
      const path = p => [
        mix(x,toX,p)+Math.sin(Math.PI*p)*(value-1)*9,
        mix(y-24,toY,p)-Math.sin(Math.PI*p)*(28+value*6),
      ];
      ctx.globalAlpha=1;
      const [px,py]=path(t);
      for(let i=4;i>0;i--) {
        const [sx,sy]=path(clamp(t-i*.057));
        rect(sx,sy,5-i,4-i*.6,i>2?'#a48785c0':'#e0bf9dc9');
      }
      const [vx,vy]=path(Math.max(0,t-.045));
      const [prevX,prevY]=path(Math.max(0,t-.115));
      line(prevX,prevY,vx,vy,'#713f3d',4);
      line(prevX,prevY,vx,vy,'#ed9d57',2.4);
      line(vx,vy,px,py,'#fff2bc',1.6);
      const angle=Math.atan2(py-vy,px-vx);
      ctx.save();ctx.translate(px,py);ctx.rotate(angle);
      ctx.fillStyle='#28334c';ctx.fillRect(-4,-2,7,4);
      ctx.fillStyle='#98c8d9';ctx.fillRect(-3,-1,5,2);
      ctx.fillStyle='#ffb574';ctx.fillRect(-5,-1,2,2);
      ctx.fillStyle='#e6fcff';ctx.fillRect(2,-1,2,2);
      ctx.restore();
      if(t<.14) burst('muzzle',x,y-23,15,gold,side===0?-.69:-2.45);
    } else if(kind==='MISSILE_IMPACT') {
      oval(x,y,radius*(.32+rise*.68),radius*(.25+rise*.46),'#e8a666',1.2);
      oval(x,y,radius*(.22+rise*.51),radius*(.16+rise*.37),'#72bfe8',.85);
      if(t<.63) burst('impact',x,y-4,15+rise*7,'#ffd093');
      if(!reduced()) for(let i=0;i<5;i++) {
        const a=i*TAU/5+seed, dx=Math.cos(a)*radius*rise,dy=Math.sin(a)*radius*rise*.73;
        line(x+dx*.42,y+dy*.42,x+dx,y+dy-7*(1-t),i%2?peach:gold,1.3);
      }
      motes(x,y-4,t,seed,'#e7b08a',6,19);
    } else if(talent==='MISSILE_SALVO') {
      const p=out(t);
      ctx.globalAlpha=(.3+.6*t)*(1-out((t-.88)/.12));
      line(x-17,y+1,x+17,y+1,'#712f2d',2.8);
      line(x-17,y+1,x-17+34*t,y+1,gold,1.35);
      for (const d of [-1,1]) {
        const px=x+d*(23-7*p);
        line(px,y-8,px+d*5,y-8,'#f2b57d',1.5);
        rect(x+d*(19-6*p),y-26-(d+1)*2,2,2,'#ffdfa8');
      }
    }
  }

  function blast({x,y,radius,seed},t,back) {
    const travel=out(t/.57), fade=1-t;
    const edge=radius*(.18+.82*travel);
    if(back) {
      ctx.save();
      ctx.translate(x,y);ctx.scale(1,.73);
      const heat=ctx.createRadialGradient(0,0,1,0,0,edge);
      heat.addColorStop(0,'#fff0b63e');heat.addColorStop(.62,'#e0684c42');heat.addColorStop(1,'#a43a4500');
      ctx.fillStyle=heat;ctx.fillRect(-edge,-edge,edge*2,edge*2);
      ctx.restore();
      ctx.globalAlpha=fade*.86;
      oval(x,y,edge,edge*.73,'#572b39',4.7*fade+1);
      oval(x,y,edge,edge*.73,'#ffbc77',2.1*fade+1);
      oval(x,y,edge*.78,edge*.57,'#f48d63',1.2);
      return;
    }
    if(t<.45) {
      const kick=out(t/.23);
      ctx.globalAlpha=(1-t/.45)*.94;
      burst('flame',x,y-13-kick*12,38+25*kick,'#ffb15f');
      burst('impact',x,y-10-kick*5,31+25*kick,'#ffeea7');
      if(t<.17) {
        diamond(x,y-12,6+kick*11,'#fff5c8',2.1);
        line(x-9-kick*14,y-12,x+9+kick*14,y-12,'#ffda97',1.8);
      }
    }
    ctx.globalAlpha=fade*.7;
    for(let i=0;i<5;i++) {
      const a=seed+i*TAU/5;
      const drift=radius*travel*(.44+i*.075);
      const px=x+Math.cos(a)*drift, py=y+Math.sin(a)*drift*.69-t*13;
      if(i%2) stamp('debris',px,py,17+8*t,12+9*t);
      else {
        const w=9+9*t;
        rect(px-w*.45,py-3,w*.90,5,'#55383a');
        rect(px-w*.31,py-5,w*.70,4,'#826051');
        rect(px-w*.18,py-6,w*.40,2,'#ac8166');
      }
    }
    ctx.globalAlpha=fade;
    motes(x,y-8,t,seed,'#efa36d',19,radius*.95);
  }

  function thunderbolt({x,y,seed},t) {
    const strikeY=y-12;
    ctx.globalAlpha=(1-t)**.64;
    const sx=x+Math.sin(seed)*9, sy=strikeY-48;
    diamond(sx,sy,4+out(t)*6,'#e795ff');
    oval(sx,sy,13,3,'#fff0c8');
    discharge(ctx,sx,sy,x,strikeY,seed,t/.76,'astral',reduced(),1.18);
    const r=6+9*out(t);
    oval(x,y-2,r,r*.47,'#d5a6f8',1.2);
    motes(x,strikeY,t,seed,'#f5c6e5',6,19);
  }

  function deployHound({x,y,seed},t,back) {
    const p=out(t);
    if(back) {
      const spread=10+8*p;
      ctx.fillStyle='#12384290';
      ctx.beginPath(); ctx.ellipse(x,y,spread,spread*.34,0,0,TAU); ctx.fill();
      for (const side of [-1,1]) {
        const end=x+side*spread;
        line(x+side*4,y+4,end,y+4,'#4fd4c3',1.35);
        line(end,y+4,end+side*3,y,'#aafbea',1.35);
      }
      if (t<.68) {
        const scanY=y-10+15*out(t/.68);
        line(x-spread*.75,scanY,x+spread*.75,scanY,'#9ef1d7',1);
      }
    } else {
      for (let i=0;i<7;i++) {
        const drift=(i-3)*(2+2.1*p);
        const dustY=y-1-4*p+Math.cos(seed+i)*3;
        rect(x+drift,dustY,i%3===0?3:2,1,i%3===0?'#9fe4d1':'#6c9d92');
      }
    }
  }

  function milestone(fx,t) {
    const {kind,x,y,talent,side,value,seed}=fx;
    const p=out(t);
    if (kind==='OPENING') {
      for (const d of [-1,1]) {
        const color=d<0?'#84deff':'#d5a7ff';
        const spread=reduced()?40:22+72*p;
        const px=x+d*spread;
        line(px+d*21,y,px,y,color,1.45+1.7*(1-t));
        line(px+d*18,y-8,px+d*8,y-8,color,1);
        diamond(px,y,3+3*p,color,1.25);
        motes(px,y,t,seed+d,color,7,21);
      }
      return;
    }
    if (kind==='RESULT') {
      const color=value>0?'#9af5cb':value<0?'#ff8f79':violet;
      const radius=52+(reduced()?.70:p)*32;
      for (const d of [-1,1]) {
        const px=x+radius*d;
        const rise=reduced()?8:8+14*p;
        line(px-d*15,y+rise,px,y+rise,color,1.25);
        line(px,y+rise,px+d*8,y+rise-8,color,1.25);
        line(px+d*8,y+rise-8,px+d*8,y-rise+8,color,1.25);
        diamond(px+d*8,y-rise,4+3*(1-t),color,1.4);
        motes(px,y,t,seed+d,color,value>0?8:4,16);
      }
      return;
    }
    if (kind==='FRENZY' || kind==='RING') {
      const color=crimson;
      const r=32+(reduced()?.65:p)*109;
      if (kind==='RING') {
        bracket(x,y,r,Math.min(51,r*.44),color,3);
        line(x-r,y-23,x+r,y-23,'#ff9a91',1.5);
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
    if(talent==='RAGE' && (kind==='DEATHRATTLE'||kind==='RAGE')) {
      const death=kind==='DEATHRATTLE';
      const r=death?fx.radius*p:18*p;
      for(let i=0;i<4;i++) {
        const a=i*TAU/4+seed;
        const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.73;
        discharge(ctx,x,y-14,px,py,seed+i,t,'plasma',reduced(),.76);
        diamond(px,py,3*(1-t),'#bdf9ff');
      }
      oval(x,y,r,r*.73,cyan);
      return;
    }
    if(kind==='RAGE' && (talent==='ASH_WHEEL'||talent==='SAWBLADE')) {
      for(const d of [-1,1]){
        const px=x+d*(7+4*p), py=y-4-14*p;
        line(px-3,py+4,px,py,'#ff942e',2);
        line(px,py,px+3,py+4,'#fff5ac',2);
      }
      motes(x,y-8,t,seed,'#ffbb42',8,20,true);
      return;
    }
    if(kind==='RAGE') {
      const color=talent==='EXECUTE'?gold:talent==='BLOODAXE'?crimson:'#ff9153';
      for(const d of [-1,1]) {
        const px=x+d*(10+p*4);
        if(talent==='BLOODAXE') stamp('redSweep',px,y-11-p*7,24,28,d*.45,d<0);
        else if(talent==='EXECUTE') diamond(px,y-8-p*18,5,color,1.6);
        else stamp('ember',px,y-8-p*14,23);
      }
      motes(x,y-12,t,seed,color,9,28,true);
      return;
    }
    if(kind==='REBIRTH') {
      const titan=talent==='QUAKE', ink=titan?cyan:violet;
      const lift=out(t/.43);
      if(titan) {
        // Armour plates lock from the feet up, then vent outward.
        for(const d of [-1,1]) for(let i=0;i<4;i++) {
          const q=out((t-i*.06)/.34);
          const px=x+d*(31-13*q),py=y-4-i*7-6*q;
          line(px,py,px+d*5,py-4,'#225176',4);
          line(px,py-1,px+d*5,py-5,ink,1.6);
          rect(px-1,py-2,2,2,peach);
        }
        bracket(x,y-17,22,19,'#99f3ff',1.4);
        line(x-19,y-38*lift,x+19,y-38*lift,'#bbfcff',1.3);
      } else {
        const cy=y-18-18*lift;
        stamp('eclipse',x,cy,17+17*lift);
        for(let i=0;i<6;i++) {
          const a=i*TAU/6+(reduced()?0:p*2);
          diamond(x+Math.cos(a)*23,cy+Math.sin(a)*10,3,ink);
        }
        for(const d of [-1,1]) {
          const px=x+d*(14+10*p);
          line(px,y,px+d*5,cy+5,'#7243ac',3);
          line(px,y,px+d*5,cy+5,'#e4c6ff',1);
        }
      }
      oval(x,y,9+26*p,4+11*p,ink,1.6);
      motes(x,y-13,t,seed,ink,13,36,!titan);
      return;
    }
    const color=talent==='VENOM'?'#ccf17e':side===0?cyan:gold;
    const r=12+38*p;
    oval(x,y,r,r*.44,color,2);
    burst(talent==='VENOM'?'venom':'arc',x,y-19,kind==='DEATHRATTLE'?43:36,color);
    motes(x,y-13,t,seed,color,11,43);
  }

  let blastLight;
  function airstrikeBlast({x,y,radius,seed},t,back) {
    if (back) {
      if (!blastLight) {
        blastLight=document.createElement('canvas');
        blastLight.width=blastLight.height=96;
        const g=blastLight.getContext('2d');
        const light=g.createRadialGradient(48,48,0,48,48,48);
        light.addColorStop(0,'#ffda8ad9');
        light.addColorStop(.52,'#ff782e64');
        light.addColorStop(1,'#ff502000');
        g.fillStyle=light;
        g.fillRect(0,0,96,96);
      }
      ctx.drawImage(blastLight,x-36,y-26,72,52);
      const r=radius*out(t/.54);
      if(t<.54) oval(x,y,r,r*.73,'#ffd69dbb',2-3*t);
      return;
    }
    if(t<.16) burst('impact',x,y-4,18+80*t,'#fff5bd');
    if(t<.65){
      const rise=out(t/.36);
      for(let i=-1;i<=1;i++){
        const h=(9+rise*(27-11*Math.abs(i)))*(1-t);
        stamp('flame',x+i*8*rise,y-h*.46,15,h,i*.34);
      }
    }
    motes(x,y-4,t,seed,'#ff993d',9,radius);
    if(t>.28){
      const drift=(t-.28)/.72;
      ctx.globalAlpha*=Math.sin(drift*Math.PI)*.62;
      for(let i=0;i<7;i++){
        const px=x+Math.sin(i*4+seed)*(5+12*drift);
        const py=y-5-i*1.6-14*drift;
        const w=5+drift*7+i%3;
        rect(px-w/2,py,w,w*.52,'#443644');
        rect(px-w/3,py-2,w*.62,3,'#907064');
      }
    }
  }
  function drawEffect(fx,back) {
    const {kind,talent,age,duration}=fx;
    const t=clamp(age/duration);
    framePhase=t;
    ctx.save();
    ctx.globalAlpha=1-t*.88;
    // Clash emits MINE_BLAST for both support bombs (27) and field mines (24).
    if (kind==='MINE_BLAST' && fx.radius===27 && !reduced()) {
      airstrikeBlast(fx,t,back);
    } else if (kind==='MINE_BLAST') {
      const r=fx.radius*(.52+.48*out(t));
      if (back) {
        oval(fx.x,fx.y,r,r*.73,'#ff535ea8',2);
        oval(fx.x,fx.y,r*.87,r*.63,'#ffd492a8',1);
      }
      else {
        const rise=out(t/.44);
        if(t<.52) burst('impact',fx.x,fx.y-7,24+15*rise,'#ff966f');
        if(!reduced()) for(let i=-1;i<=1;i++) {
          const px=fx.x+i*r*.35, h=r*(1.25-.45*Math.abs(i))*rise;
          stamp(t<.43?'flame':'debris',px,fx.y-h*.56,12+r*.36,7+h,i*.34);
        }
        motes(fx.x,fx.y,t,fx.seed,'#fd695d',11,fx.radius);
      }
    } else if (kind==='COVER_HIT') {
      if (!back) motes(fx.x,fx.y-9,t,fx.seed,'#e6cbbb',5,12);
    } else if (kind==='BLAST') blast(fx,t,back);
    else if (kind==='WINDUP') {
      if (back) windup(fx,t);
    } else if (kind==='SUMMON') deployHound(fx,t,back);
    else if ((kind==='SIGNATURE' || kind==='BOSS_SKILL') && skills[talent]) skill(fx,back,t);
    else if (!back) {
      if (['SWING','ARROW','RUNE','DASH','KNOCKBACK'].includes(kind)) attack(fx,t);
      else if (kind==='LIGHTNING') thunderbolt(fx,t);
      else if (['BLOCK','HIT','RING_HIT','CRIT','HEAL','FROST','SILENCE','FALL'].includes(kind)) contact(fx,t);
      else if (['ARM','SHIELD_BREAK','REVEAL','ROOT','PRAY','BARRIER','BUD_HIT','MISSILE','MISSILE_IMPACT'].includes(kind) ||
        (kind==='BOSS_SKILL' && talent==='MISSILE_SALVO')) specialist(fx,t);
      else milestone(fx,t);
    }
    ctx.restore();
  }

  const zoneLights=[];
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
    if (talent==='VOLLEY' || talent==='OVERLOAD' || talent==='RAGE') {
      const orbital=talent==='VOLLEY';
      const spin=reduced()?0:time*(orbital?.62:-.83);
      ctx.save();
      ctx.translate(x,y);ctx.scale(1,.73);
      const slot=orbital?0:1;
      if(zoneLights[slot]?.radius!==radius) {
        const light=ctx.createRadialGradient(0,0,0,0,0,radius);
        light.addColorStop(0,orbital?'#76ddff43':'#b1a7ff55');
        light.addColorStop(.65,orbital?'#3f8bcc29':'#6969dc33');
        light.addColorStop(1,'#5cb7ff00');
        zoneLights[slot]={radius,light};
      }
      ctx.fillStyle=zoneLights[slot].light;ctx.fillRect(-radius,-radius,radius*2,radius*2);
      const count=orbital?4:6;
      for (let i=0;i<count;i++) {
        const angle=i*TAU/count+spin;
        ctx.beginPath();ctx.arc(0,0,radius*(orbital?.78:.83),angle,angle+(orbital?.73:.43));
        ctx.strokeStyle=orbital?'#b7f4ff':'#b8bdff';ctx.lineWidth=1.65;ctx.stroke();
        const px=Math.cos(angle)*radius, py=Math.sin(angle)*radius;
        line(px*.88,py*.88,px*.98,py*.98,'#d5efff',1);
        if (!orbital) {
          diamond(px*.81,py*.81,2.3,'#b1dbff');
          if(i%3===0) {
            const phase=reduced()?.3:(time*1.6+i*.12)%1;
            discharge(ctx,px*.81,py*.81,-py*.26,px*.26,i,phase,'plasma',reduced(),.64);
          }
        }
      }
      oval(0,0,radius*.42,radius*.42,orbital?'#4698cc':'#7779d3',.8);
      ctx.restore();
      ctx.restore();
      return;
    }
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
    closeArena(ctx,ring,reduced()?0:time,floorY(17),floorY(17+65*ring),floorY(147-65*ring));
  }

  // The gate glow varies only horizontally. Rasterize each side once so the
  // first march doesn't compile new gradient shaders as width and alpha change.
  const gateLights=[];
  function gateLight(side,tone) {
    if (gateLights[side]) return gateLights[side];
    const strip=document.createElement('canvas');
    strip.width=512;
    strip.height=1;
    const brush=strip.getContext('2d',{willReadFrequently:true});
    const light=brush.createLinearGradient(side?strip.width:0,0,side?0:strip.width,0);
    light.addColorStop(0,tone+'ba');
    light.addColorStop(.22,tone+'65');
    light.addColorStop(1,tone+'00');
    brush.fillStyle=light;
    brush.fillRect(0,0,strip.width,1);
    gateLights[side]=strip;
    return strip;
  }
  function drawGate(progress,outgoing) {
    const strength=out(progress/.20)*(1-out((progress-.54)/.46));
    const width=outgoing?32+42*out(progress):26+57*out(progress/.64);
    for(const side of [0,1]) {
      const x=side===0?0:320;
      const tone=side===0?'#92dde8':'#ebacb7';
      ctx.save();
      ctx.globalAlpha=strength;
      ctx.drawImage(gateLight(side,tone),side===0?0:320-width,0,width,156);
      const direction=side===0?1:-1;
      for (let row=0;row<5;row++) {
        const y=57+row*19;
        const tip=x+direction*width*(.42+row%2*.18);
        line(x,y,tip,y,tone,row%2===0?1:.7);
      }
      ctx.restore();
    }
  }
  function drawStatus(unit,x,y,size,time) {
    if(unit.fuse>0) {
      const blink=reduced()?1:.72+.28*Math.cos(time*(unit.fuse>1.2?11:22));
      ctx.save(); ctx.globalAlpha=blink;
      oval(x,y,12,5,'#eaa269',1.3);
      number(x,y-size-4,String(Math.ceil(unit.fuse)),'#ffe1a2',true);
      ctx.restore();
    }
    paintBadges(ctx,unit,x,y-size-(unit.fuse>0?14:3));
  }
  function warmEffects(units) {
    const names=new Set(['impact','holy','eclipse']);
    for(const unit of units) {
      const art=(skills[unit.talent]??skills[unit.identity])?.[1];
      if(art) names.add(art);
    }
    names.add('flame');
    names.add('debris');
    return pixels.warm(names);
  }
  return {warmEffects,drawEffect,drawZone,drawRing,drawGate,drawStatus};
}
