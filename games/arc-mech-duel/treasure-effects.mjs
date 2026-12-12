import {floorY} from './combat-effects.mjs?v=ground-fields';

export function paintChest(ctx,unit,time,reduced) {
  if (unit.hp<=0 && unit.fall>.65) return;
  const open=unit.hp<=0;
  const age=Math.min(1,Math.max(0,(time-10)/.38));
  ctx.save();
  ctx.translate(Math.round(unit.x),Math.round(floorY(unit.y)));
  ctx.globalAlpha=open?1-unit.fall/.65:reduced?1:.35+.65*age;
  const rect=(x,y,w,h,color)=>{ ctx.fillStyle=color;ctx.fillRect(x,y,w,h); };
  rect(-10,-3,21,5,'#19132180');
  ctx.translate(0,open||reduced?0:Math.round(-8*(1-age)**2));
  rect(-9,-9,19,10,'#472a22');
  rect(-7,-8,15,7,unit.flash?'#eac68c':'#9a5836');
  rect(-7,-3,15,2,'#ca8245');
  rect(-8,-5,17,1,'#e6a757');
  const lid=open?-8:0;
  rect(-9,-12+lid,19,5,'#694126');
  rect(-7,-13+lid,15,2,'#ffdd8b');
  rect(-8,-11+lid,17,2,'#ce8b48');
  rect(-2,-9,5,5,'#f9cd64');
  rect(0,-8,1,2,'#6b4026');
  if (!open) {
    rect(-9,4,19,4,'#211923');
    rect(-8,5,17,2,'#73563d');
    rect(-8,5,Math.round(17*unit.hp),2,'#ffcf70');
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
