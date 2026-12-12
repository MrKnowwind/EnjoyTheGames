import {floorY} from './combat-effects.mjs?v=battlefields';

function plating(ctx,color,points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}

function bomber(ctx) {
  plating(ctx,'#1b172e',[[-27,-3],[-25,-9],[-17,-10],[-10,-4],[-3,-7],[12,-7],[26,-3],[27,1],[18,5],[5,6],[-7,15],[-20,13],[-17,5],[-26,2]]);
  plating(ctx,'#83639a',[[4,1],[-4,11],[-12,14],[-18,12],[-10,2]]);
  plating(ctx,'#b284d1',[[1,1],[-6,8],[-16,11],[-12,6],[-8,1]]);
  plating(ctx,'#648698',[[-24,-4],[-22,-8],[-17,-8],[-10,-3],[-4,-5],[12,-5],[24,-2],[25,0],[16,3],[-21,3]]);
  plating(ctx,'#adc3ca',[[-19,-4],[-8,-3],[0,-5],[12,-5],[19,-3],[16,-1],[-18,0]]);
  ctx.fillStyle='#303a59';ctx.fillRect(9,-5,8,3);ctx.fillRect(-18,0,10,4);
  ctx.fillStyle='#77eff1';ctx.fillRect(10,-5,5,1);ctx.fillRect(-24,-1,5,2);
  ctx.fillStyle='#f2ce91';ctx.fillRect(-12,2,22,1);ctx.fillRect(-18,4,7,1);
  ctx.fillStyle='#efc0ff';ctx.fillRect(-10,7,5,1);ctx.fillRect(-8,5,1,5);
}

export function paintSupportGround(ctx,effect,reduced) {
  if (!effect) return;
  const {item,time}=effect;
  if (item==='SPOTLIGHT') {
    const {x,y,radius}=effect;
    const ground=floorY(y);
    ctx.save();
    ctx.beginPath();ctx.rect(0,52,320,104);ctx.clip();
    const emitterX=x*.60+64;
    const beam=ctx.createLinearGradient(0,47,0,ground);
    beam.addColorStop(0,'#fff8ce04');beam.addColorStop(.62,'#ffe4a43b');beam.addColorStop(1,'#ffde9314');
    plating(ctx,beam,[[emitterX-7,47],[emitterX+7,47],[x+radius*.79,ground],[x-radius*.79,ground]]);
    ctx.translate(x,ground);ctx.scale(1,.73);
    const halo=ctx.createRadialGradient(0,0,0,0,0,radius);
    halo.addColorStop(0,'#fff0b454');
    halo.addColorStop(.76,'#ffdf8a38');
    halo.addColorStop(1,'#ffdf8a04');
    ctx.fillStyle=halo;ctx.fillRect(-radius,-radius,radius*2,radius*2);
    ctx.beginPath();ctx.arc(0,0,radius,0,2*Math.PI);
    ctx.strokeStyle='#ffe2a195';ctx.lineWidth=.8;ctx.stroke();
    ctx.rotate(reduced?0:time*1.7);
    ctx.strokeStyle='#fff4cc7a';ctx.lineWidth=1.6;
    for(let i=0;i<4;i++) {
      const angle=i*Math.PI/2;
      ctx.beginPath();ctx.arc(0,0,radius-3,angle,angle+.31);ctx.stroke();
    }
    ctx.restore();
    return;
  }
  if (item==='AIRSTRIKE') {
    for (const {x,y,radius,progress} of effect.bombs) {
      const ground=floorY(y);
      ctx.beginPath();ctx.ellipse(x,ground,radius,radius*.73,0,0,2*Math.PI);
      ctx.fillStyle='#e44e404d';ctx.fill();
      ctx.strokeStyle='#ff8a7e';ctx.lineWidth=1.4;ctx.stroke();
      ctx.beginPath();ctx.ellipse(x,ground,radius,radius*.73,0,-Math.PI/2,-Math.PI/2+progress*2*Math.PI);
      ctx.strokeStyle='#ffd2a5';ctx.lineWidth=2.2;ctx.stroke();
      ctx.fillStyle='#ffd0a4';
      ctx.fillRect(Math.round(x)-3,Math.round(ground-7),7,2);
      ctx.fillRect(Math.round(x)-1,Math.round(ground-9),3,6);
      const dropY=ground-(1-progress)**2*58;
      if (!reduced) {
        for(let trail=0;trail<4;trail++) {
          ctx.fillStyle=['#ffd695ad','#e0ad856e','#c57d6556','#9b6c7940'][trail];
          ctx.fillRect(Math.round(x)-1-trail%2,Math.round(dropY)-3-trail*4,2+trail,3);
        }
        ctx.fillStyle='#20192d';ctx.fillRect(Math.round(x)-3,Math.round(dropY),6,7);
        ctx.fillStyle='#f5b780';ctx.fillRect(Math.round(x)-2,Math.round(dropY)+1,4,4);
        ctx.fillStyle='#ffe8b7';ctx.fillRect(Math.round(x)-1,Math.round(dropY)+4,2,2);
      }
    }
    return;
  }
  if (item!=='LIFE_MIST') return;
  const drift=reduced?0:time;
  const fade=Math.min(1,Math.max(0,(7-time)/1.15));
  ctx.save();
  // Let the haze fall away above the floor without tinting the sky or HUD.
  const floor=ctx.createLinearGradient(0,49,0,155);
  const coverage=Math.min(1,Math.max(0,(time-.45)/1.45))*fade;
  floor.addColorStop(0,'#81dcb400');
  floor.addColorStop(.32,`rgba(123,225,170,${.16*coverage})`);
  floor.addColorStop(1,`rgba(80,191,145,${.23*coverage})`);
  ctx.fillStyle=floor;ctx.fillRect(0,49,320,107);
  ctx.beginPath();ctx.rect(0,49,320,107);ctx.clip();
  for (let i=0;i<12;i++) {
    const col=i%4,row=Math.floor(i/4);
    const growth=Math.min(1,Math.max(0,(time-(i*7%11)*.062)/1.55));
    if (!growth) continue;
    const spread=1-(1-growth)**2;
    const x=12+col*97+Math.sin(drift*.58+i*2.1)*9;
    const y=69+row*35+Math.sin(i*1.7+drift*.65)*6;
    const radius=16+62*spread;
    ctx.save();ctx.translate(x,y);ctx.scale(1,.23);
    ctx.scale(1,1.65+row*.30);
    ctx.globalAlpha=spread*fade;
    const mist=ctx.createRadialGradient(0,0,0,0,0,radius);
    mist.addColorStop(0,row===2?'#8cf5b458':'#a8f8d358');
    mist.addColorStop(.55,'#6adcaa2b');
    mist.addColorStop(1,'#64dba700');
    ctx.fillStyle=mist;ctx.fillRect(-radius,-radius,radius*2,radius*2);
    ctx.restore();
  }
  for(let i=0;i<31;i++) {
    const appear=Math.min(1,Math.max(0,(time-.22-(i%7)*.12)*2));
    if (!appear) continue;
    const x=(i*53)%313;
    const y=61+(i*17-drift*(7+i%3)+1050)%86;
    ctx.globalAlpha=appear*fade*(.55+.45*Math.sin(drift*2+i)**2);
    ctx.fillStyle=i%3?'#b4f5b683':'#edffd7ad';
    ctx.fillRect(x,Math.round(y),i%3?1:2,i%3?1:2);
    if (i%7===0) {
      ctx.fillStyle='#ceffdca8';ctx.fillRect(x-2,Math.round(y),5,1);ctx.fillRect(x,Math.round(y)-2,1,5);
    }
  }
  ctx.restore();
}

export function paintSupportSky(ctx,effect,reduced) {
  if (reduced || effect?.item!=='AIRSTRIKE') return;
  for (let flyby=0;flyby<effect.waves*4;flyby++) {
    const wave=Math.floor(flyby/4), plane=flyby%4;
    const direction=plane%2===0?1:-1;
    const elapsed=(effect.time-wave*effect.waveInterval-.17-Math.floor(plane/2)*.54)/2.95;
    if (elapsed<0 || elapsed>1) continue;
    const x=direction===1?-38+396*elapsed:358-396*elapsed;
    const y=41+(plane+(wave%2)*.45)*10+Math.sin(elapsed*Math.PI)*5;
    ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(direction,1);
    for(let i=0;i<6;i++) {
      const color=i%2?'#c18dfa66':'#80e8ed73';
      ctx.fillStyle=color;ctx.fillRect(-29-i*4,-2+i%2*2,4,1);
    }
    bomber(ctx);
    ctx.restore();
  }
}
