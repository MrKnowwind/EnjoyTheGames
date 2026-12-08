import {floorY} from './combat-effects.mjs?v=battlefields';

const bomber=[
  [-22,-1,42,4,'#161b29'],[-16,-5,31,6,'#71899d'],[-11,-3,29,5,'#a6b7bd'],[5,-4,14,4,'#cbd1c6'],
  [13,-4,5,3,'#7ed1df'],[-10,0,17,4,'#526c81'],[-14,1,13,7,'#526878'],
  [-12,7,8,3,'#293747'],[-3,5,7,3,'#f6ad66'],[-21,-6,6,5,'#627a8a'],
  [-22,-2,4,2,'#ef915c'],[5,1,11,1,'#e8af75'],
];

export function paintSupportGround(ctx,effect,reduced) {
  if (!effect) return;
  const {item,time}=effect;
  if (item==='SPOTLIGHT') {
    const {x,y,radius}=effect;
    const ground=floorY(y);
    ctx.save();
    ctx.beginPath();ctx.rect(0,52,320,104);ctx.clip();
    ctx.translate(x,ground);ctx.scale(1,.73);
    const halo=ctx.createRadialGradient(0,0,0,0,0,radius);
    halo.addColorStop(0,'#fff0b454');
    halo.addColorStop(.76,'#ffdf8a38');
    halo.addColorStop(1,'#ffdf8a04');
    ctx.fillStyle=halo;ctx.fillRect(-radius,-radius,radius*2,radius*2);
    ctx.beginPath();ctx.arc(0,0,radius,0,2*Math.PI);
    ctx.strokeStyle='#ffe2a195';ctx.lineWidth=.8;ctx.stroke();
    ctx.restore();
    return;
  }
  if (item==='AIRSTRIKE') {
    for (const {x,y,radius,progress} of effect.bombs) {
      const ground=floorY(y);
      ctx.beginPath();ctx.ellipse(x,ground,radius,radius*.73,0,0,2*Math.PI);
      ctx.fillStyle='#e44e404d';ctx.fill();
      ctx.strokeStyle='#ff8a7e';ctx.lineWidth=1.4;ctx.stroke();
      ctx.fillStyle='#ffd0a4';
      ctx.fillRect(Math.round(x)-3,Math.round(ground-7),7,2);
      ctx.fillRect(Math.round(x)-1,Math.round(ground-9),3,6);
      const dropY=ground-(1-progress)**2*58;
      if (!reduced) {
        ctx.fillStyle='#ffd899a8';ctx.fillRect(Math.round(x)-1,Math.round(dropY)-13,2,13);
        ctx.fillStyle='#ffd494';ctx.fillRect(Math.round(x)-2,Math.round(dropY),4,6);
      }
    }
    return;
  }
  const drift=reduced?0:time;
  for(let i=0;i<6;i++) {
    const x=(i*66+drift*(9+i%2*3))%414-47;
    const y=63+i*16+Math.sin(i*2.2+drift)*4;
    ctx.save();ctx.translate(x,y);ctx.scale(1,.23);
    const mist=ctx.createRadialGradient(0,0,0,0,0,83);
    mist.addColorStop(0,'#91f4b771');mist.addColorStop(.53,'#64dba742');mist.addColorStop(1,'#64dba700');
    ctx.fillStyle=mist;ctx.fillRect(-83,-83,166,166);
    ctx.restore();
  }
  for(let i=0;i<25;i++) {
    const x=(i*53)%313;
    const y=61+(i*17-drift*(7+i%3)+1050)%86;
    ctx.fillStyle=i%3?'#b4f5b683':'#edffd7ad';
    ctx.fillRect(x,Math.round(y),i%3?1:2,i%3?1:2);
  }
}

export function paintSupportSky(ctx,effect,reduced) {
  if (reduced || effect?.item!=='AIRSTRIKE') return;
  for (let plane=0;plane<4;plane++) {
    const direction=plane%2===0?1:-1;
    const elapsed=(effect.time-.17-Math.floor(plane/2)*.54)/2.95;
    if (elapsed<0 || elapsed>1) continue;
    const x=direction===1?-38+396*elapsed:358-396*elapsed;
    const y=41+plane*10+Math.sin(elapsed*Math.PI)*5;
    ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(direction,1);
    ctx.fillStyle='#e0e3d036';ctx.fillRect(-42,-2,23,2);
    ctx.fillStyle='#eeb5798a';ctx.fillRect(-30,-1,11,1);
    for (const [left,top,w,h,color] of bomber) {
      ctx.fillStyle=color;ctx.fillRect(left,top,w,h);
    }
    ctx.restore();
  }
}
