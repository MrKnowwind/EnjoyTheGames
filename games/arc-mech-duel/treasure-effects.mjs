import {floorY} from './combat-effects.mjs?v=ground-fields';

export function paintChest(ctx,sheet,unit,time,reduced) {
  if (unit.hp<=0 && unit.fall>.65) return;
  const open=unit.hp<=0;
  const age=Math.min(1,Math.max(0,(time-10)/.38));
  ctx.save();
  ctx.translate(Math.round(unit.x),Math.round(floorY(unit.y)));
  ctx.globalAlpha=open?1-unit.fall/.65:reduced?1:.35+.65*age;
  ctx.fillStyle='#19132180';
  ctx.fillRect(-11,-3,22,5);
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
    ctx.fillRect(Math.round(x),Math.round(y),i%2?2:3,3);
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
