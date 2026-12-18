import {seal, coin, shine} from './visuals.mjs?v=1.2.2';
import {floorY} from './combat-effects.mjs?v=1.2.2';

export function paintChest(ctx,sheet,unit,time,reduced) {
  if (unit.hp<=0 && unit.fall>.65) return;
  const open=unit.hp<=0;
  const age=Math.min(1,Math.max(0,(time-10)/.38));
  ctx.save();
  ctx.translate(Math.round(unit.x),Math.round(floorY(unit.y)));
  ctx.globalAlpha=open?1-unit.fall/.65:reduced?1:.35+.65*age;
  ctx.fillStyle='#19132180';
  ctx.beginPath();ctx.ellipse(0,0,12,3,0,0,2*Math.PI);ctx.fill();
  shine(ctx,0,-7,open?27:19,'#ff9622',open?.92:.37);
  if(!reduced)seal(ctx,0,0,14,age*1.5+time*.2,'#ffda87');
  ctx.translate(0,open||reduced?0:Math.round(-8*(1-age)**2));
  ctx.imageSmoothingEnabled=false;
  if (!open && unit.flash) ctx.filter='brightness(1.35)';
  ctx.drawImage(sheet,open?32:0,0,32,32,-12,-22,24,24);
  ctx.filter='none';
  if (!open) {
    ctx.fillStyle='#211923';
    ctx.fillRect(-9,4,19,4);
    ctx.fillStyle='#73563d';
    ctx.fillRect(-8,5,17,2);
    ctx.fillStyle='#ffcf70';
    ctx.fillRect(-8,5,Math.round(17*unit.hp),2);
  }
  ctx.restore();
}

export function paintChestLoot(ctx,fx,reduced) {
  const p=fx.age/fx.duration;
  ctx.save();
  ctx.globalAlpha=Math.min(1,(1-p)*2.4);
  if (!reduced) for (let i=0;i<8;i++) {
    const angle=i*2.4+fx.seed;
    const x=fx.x+Math.cos(angle)*p*23;
    const y=fx.y-10+Math.sin(angle)*p*10-Math.sin(p*Math.PI)*(8+i%4*4);
    ctx.fillStyle=fx.value>0 && i%2===0?'#ffce63':'#c38a5c';
    coin(ctx,x,y,p*11+i);
  }
  if (fx.value>0) {
    const y=fx.y-19-(reduced?0:p*10);
    ctx.font='bold 10px ui-monospace, monospace';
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

export function paintPickup(ctx,sheet,unit,time,reduced) {
  if (unit.hp<=0) return;
  const pig=unit.pickup==='PIGGY_BANK', a=unit.arrival;
  const stride=reduced?0:Math.sin(time*24+unit.id);
  ctx.save();
  ctx.translate(Math.round(unit.x),Math.round(floorY(unit.y)));
  ctx.imageSmoothingEnabled=false;
  ctx.fillStyle='#1b152aa0';
  ctx.beginPath();ctx.ellipse(0,0,11,3,0,0,2*Math.PI);ctx.fill();
  ctx.save();
  if (pig) {
    ctx.scale(unit.facing,1);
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
    ctx.save();if(!reduced)ctx.rotate(.09*Math.sin(a*9));parachute(ctx);ctx.restore();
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
