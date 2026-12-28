import {seal, coin, shine} from './visuals.mjs?v=1.2.4';
import {floorY} from './combat-effects.mjs?v=1.2.4';

const clamp=t=>Math.max(0,Math.min(1,t));
const openTimes=[0,.035,.067,.093,.12,.15,.18,.214,.26,.315];

export function paintChest(ctx,sheet,unit,time,reduced) {
  const open=unit.hp<=0,fall=unit.fall||0;
  if(open&&fall>=.65)return;
  const age=Math.max(0,time-10);
  const t=reduced||open?1:clamp(age/.24);
  const lift=Math.round(14*(1-t*t)+(!reduced&&!open&&age>.24?2*Math.sin(Math.PI*clamp((age-.24)/.13)):0));
  const hit=!reduced&&!open?clamp((unit.hit||0)/.13):0;
  const frame=open?(reduced?9:openTimes.findLastIndex(v=>fall>=v)):0;
  ctx.save();
  ctx.translate(Math.round(unit.x*2)/2,Math.round(floorY(unit.y)*2)/2);
  ctx.globalAlpha=open?1-clamp((fall-.39)/.26):reduced?1:clamp(age/.12);
  ctx.imageSmoothingEnabled=false;
  // Ground stays fixed while the coffer drops and rebounds.
  ctx.fillStyle='#09091c66';
  for(let j=-4;j<=4;j++){
    const r=Math.round((23-lift*.45)*Math.sqrt(1-j*j/21));
    ctx.fillRect(-r/2,j*.5,r,.5);
  }
  if(!lift){
    ctx.fillStyle='#0b091d9c';
    ctx.fillRect(-9,-1,17,1.5);
    ctx.fillRect(-8,0,14,1);
  }
  ctx.translate(Math.round(Math.sin(hit*6)*hit*2)/2,-lift*.5);
  ctx.drawImage(sheet,frame*48,0,48,48,-12,-22.5,24,24);
  if(open){
    const flare=reduced?0:Math.sin(Math.PI*clamp((fall-.085)/.39));
    if(flare>0){
      shine(ctx,0,-10,15,'#ffb044',.52*flare);
      ctx.fillStyle='#fff5bf';
      ctx.fillRect(-6,-9,12,.5);
    }
  }else{
    if(hit)shine(ctx,-2,-8,10,'#ffad68',hit*.48);
    const glint=reduced?0:Math.max(0,Math.sin(time*3+unit.id*2))**12;
    if(glint>.1){
      shine(ctx,-2,-8,5,'#5adfd2',glint*.45);
      ctx.fillStyle='#f2ffff';
      const r=Math.ceil(glint*3)*.5;
      ctx.fillRect(-2-r,-8,r*2+.5,.5);
      ctx.fillRect(-2,-8-r,.5,r*2+.5);
    }
    ctx.translate(0,lift*.5);
    ctx.fillStyle='#181425';
    ctx.fillRect(-10,3.5,20,3);
    ctx.fillStyle='#59404a';
    ctx.fillRect(-9.5,4.5,19,1.5);
    ctx.fillStyle='#edbc70';
    ctx.fillRect(-9.5,4.5,Math.ceil(38*unit.hp)/2,1.5);
  }
  ctx.restore();
}

export function paintChestLoot(ctx,fx,reduced) {
  const chest=fx.kind==='CHEST_OPEN';
  if(chest&&!reduced&&fx.age<.11)return;
  const p=clamp(chest&&!reduced?(fx.age-.11)/(fx.duration-.11):fx.age/fx.duration);
  ctx.save();
  ctx.globalAlpha=Math.min(1,(1-p)*2.4);
  if (!reduced && !chest && p<.34) {
    ctx.save();
    ctx.translate(fx.x,fx.y-9);
    ctx.globalAlpha=1-p/.34;
    ctx.fillStyle='#fff3ac';
    for (let i=0;i<6;i++) {
      ctx.rotate(Math.PI/3);
      ctx.fillRect(4+17*p,-.5,6-12*p,1);
    }
    ctx.restore();
  }
  if (!reduced) for (let i=0;i<5;i++) {
    if(chest){
      const t=clamp((p-i*.038)/.8);
      if(!t||t===1)continue;
      const x=fx.x+(i-2)*(2+8*t);
      const y=fx.y-9+8*t-(9+(i*7)%6)*4*t*(1-t);
      ctx.save();
      ctx.globalAlpha*=clamp((1-t)*4);
      ctx.translate(Math.round(x*2)/2,Math.round(y*2)/2);
      const w=Math.round(1+2*Math.abs(Math.cos(t*10+i)));
      for(let j=-3;j<=3;j++){
        const span=Math.max(0,w-Math.max(0,Math.abs(j)-1));
        ctx.fillStyle=j>1?'#86402d':'#c47732';
        ctx.fillRect(-span/2,j/2,span+.5,.5);
        if(span>0){
          ctx.fillStyle=j<0?'#fff2aa':'#ffbf46';
          ctx.fillRect((1-span)/2,j/2,span-.5,.5);
        }
      }
      ctx.restore();
    }else{
      const angle=i*2.4+fx.seed;
      const x=fx.x+Math.cos(angle)*p*23;
      const y=fx.y-10+Math.sin(angle)*p*10-Math.sin(p*Math.PI)*(8+i%4*4);
      coin(ctx,x,y,p*11+i);
    }
  }
  if (fx.value>0) {
    const y=fx.y-(chest?25:19)-(reduced?0:p*10);
    ctx.font=chest?'bold 8px ui-monospace, monospace':'bold 10px ui-monospace, monospace';
    ctx.textAlign='center';
    ctx.strokeStyle='#291922';
    ctx.lineWidth=2;
    ctx.strokeText('+'+fx.value,fx.x,y);
    ctx.fillStyle='#ffe49a';
    ctx.fillText('+'+fx.value,fx.x,y);
  }
  ctx.restore();
}

function parachute(ctx) {
  ctx.strokeStyle='#ffe7ac';
  ctx.lineWidth=.7;
  for (const x of [-16,-6,6,16]) {
    ctx.beginPath();ctx.moveTo(x,-32);ctx.lineTo(Math.sign(x)*8,-15);ctx.stroke();
  }
  // Half-unit pixels match the 640-wide stage. Seams flare toward the hem.
  for(let x=-34;x<=34;x++){
    const a=Math.abs(x),top=-64-Math.round(Math.sqrt(1156-x*x)*.64)
    const hem=-62-Math.round(4*Math.cos(x*.28))
    for(let y=top;y<=hem;y++){
      const v=(y-top)/Math.max(1,hem-top)
      const u=a/(.63+.37*v)
      const band=u<=11?0:u<=23?1:2
      const fold=Math.abs(u-[0,17,29][band])
      const cloth=[['#8c432d','#ce7535','#ffa94d','#ffda7c','#fff4bc'],['#174758','#28787a','#49a499','#69c6ae','#c6f5c5'],['#172741','#243c58','#386381','#6392a4','#8bd9d0']][band]
      let shade=v<.16?4:v>.83?1:fold>4?1:x<0?3:2
      if(Math.abs(u-11)<1||Math.abs(u-23)<1)shade=0
      ctx.fillStyle=y===top||y===hem||a===34?'#1f162c':y===hem-1?'#ffde93':cloth[shade]
      ctx.fillRect(x*.5,y*.5,.5,.5)
    }
  }
  ctx.fillStyle='#8c492f';ctx.fillRect(-2,-44,4,1.5)
  ctx.fillStyle='#ffe198';ctx.fillRect(-1,-44,2,.5)
}

export function paintPickup(ctx,sheet,unit,time,reduced,landed=1) {
  if (unit.hp<=0) return;
  const pig=unit.pickup==='PIGGY_BANK', a=unit.arrival;
  const stride=reduced?0:Math.sin(time*24+unit.id);
  ctx.save();
  ctx.translate(Math.round(unit.x),Math.round(floorY(unit.y)));
  ctx.imageSmoothingEnabled=false;
  ctx.fillStyle='#1b152aa0';
  ctx.beginPath();ctx.ellipse(0,0,11,3,0,0,2*Math.PI);ctx.fill();
  ctx.save();
  if (!pig && !reduced && (a>0 || landed<.36)) {
    const t=clamp(landed/.36);
    ctx.save();
    ctx.globalAlpha=a>0 ? .82 : 1-t;
    ctx.strokeStyle=a>0?'#72f4ce':'#ffe09b';
    ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(0,0,a>0?14+10*a:14+18*t,4+5*t,0,0,Math.PI*2);ctx.stroke();
    if (!a) for (let i=0;i<10;i++) {
      const dx=(i%2?1:-1)*(10+t*(8+i));
      ctx.fillStyle=i%3?'#96f3cb':'#ffe19c';
      ctx.fillRect(Math.round(dx),Math.round(-Math.sin(t*Math.PI)*(3+i%4*2)),2,1);
    }
    ctx.restore();
    if (!a) {
      const recoil=Math.sin(t*Math.PI*2)*(1-t);
      ctx.scale(1+.14*recoil,1-.22*recoil);
    }
  }
  if (pig) {
    ctx.scale(unit.facing,1);
    if (!reduced && !unit.leaving && unit.hit>0) {
      const kick=Math.sin(Math.PI*clamp(unit.hit/.13));
      ctx.rotate(-.13*kick);
      ctx.scale(1+.08*kick,1-.12*kick);
    }
    if (a>0) {
      ctx.beginPath();ctx.rect(-14,-24,28,25);ctx.clip();
      ctx.translate(0,Math.round(a*19));
    } else {
      if (unit.leaving) {
        ctx.fillStyle='#ffdb75bb';
        for(let i=0;i<3;i++) ctx.fillRect(-20-i*3,-12+i*4,11+i*2,1);
      }
      ctx.translate(0,-Math.round((stride+1)*1.4));
    }
  } else if (a>0) {
    ctx.translate(reduced?0:Math.round(4*Math.sin(7*a)),-Math.round((unit.y*.73+40)*a));
    ctx.save();
    if (!reduced) {
      ctx.rotate(.09*Math.sin(a*9));
      const lift=clamp(a/.22);
      ctx.translate(0,-15*(1-lift));
      ctx.scale(1+.08*(1-lift),.5+.5*lift);
      ctx.globalAlpha*=lift;
    }
    parachute(ctx);ctx.restore();
  }
  shine(ctx,0,-8,17,pig?'#ffad45':'#32f8b1',.42);
  if(pig&&!a&&!reduced)coin(ctx,0,-22+stride,time*4)
  if (unit.hit>0 || unit.leaving) ctx.filter='brightness(1.45)';
  ctx.drawImage(sheet,-12,-(pig?18:21),24,pig?18:21);
  ctx.restore();
  if (a>0 && pig && !reduced) {
    for(let i=0;i<8;i++) {
      ctx.fillStyle=i%2?'#a87552':'#e8b476';
      ctx.fillRect(Math.round((i-3.5)*(4-2*a)),Math.round(-Math.sin(a*Math.PI)*(3+i%3*3)),2,2);
    }
  }
  if (!a && !unit.leaving) {
    ctx.fillStyle='#1b152b';ctx.fillRect(-11,3,22,4);
    ctx.fillStyle=pig?'#ffc461':'#7effd7';ctx.fillRect(-10,4,Math.round(20*unit.hp),2);
    if (pig) {
      ctx.fillStyle='#653948';ctx.fillRect(0,4,1,2);
    }
  }
  ctx.restore();
}

export function paintSupplyBurst(ctx,fx,reduced) {
  const p=fx.age/fx.duration, r=fx.radius*(reduced?1:1-(1-p)**3);
  ctx.save();
  ctx.translate(fx.x,fx.y);
  ctx.globalAlpha=1-p;seal(ctx,0,0,r,p,'#92ffcf');shine(ctx,0,0,r+1,'#37eb9b',.42);
  ctx.beginPath();ctx.ellipse(0,0,r,r*.73,0,0,Math.PI*2);
  ctx.fillStyle='#58ffbc50';ctx.fill();
  ctx.strokeStyle='#abffda';ctx.lineWidth=1.5;ctx.stroke();
  for(let i=0;i<12;i++) {
    const angle=i*2.4, distance=r*(.32+i%4*.2);
    const x=Math.round(Math.cos(angle)*distance), y=Math.round(Math.sin(angle)*distance*.73-14*p);
    ctx.fillStyle=i%3?'#abffcf':'#fff4a8';
    ctx.fillRect(x-2,y,5,1);ctx.fillRect(x,y-2,1,5);
  }
  ctx.restore();
}

export function paintSupplyBoost(ctx,unit,reduced) {
  ctx.save();
  ctx.translate(Math.round(unit.x),Math.round(floorY(unit.y))-9);
  ctx.globalAlpha=Math.min(1,unit.supplyBuff*2);shine(ctx,0,7,13,'#60e8ad',.36);
  for(const side of [-1,1]) {
    const x=side*11, y=reduced?0:Math.round((unit.supplyBuff*9)%7)-5;
    for(const dy of [0,4]) {
      ctx.fillStyle=dy?'#ffad40':'#fff7ae';
      for(let i=-2;i<=2;i++) ctx.fillRect(x+i,y+dy+Math.abs(i),1,2);
    }
  }
  ctx.restore();
}
