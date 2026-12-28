import {seal, missile} from './visuals.mjs?v=1.2.4';
import {floorY} from './combat-effects.mjs?v=1.2.4';

function plating(ctx,color,points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}

export function paintSupportGround(ctx,effect,reduced,units=[]) {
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
    // Connect the moving pool to its emitter. Keep the bright core behind units.
    const sweep=reduced?0:Math.sin(time*3.1)*radius*.48;
    plating(ctx,'#fff2ac22',[[emitterX-3,48],[emitterX+3,48],[x+sweep+radius*.19,ground],[x+sweep-radius*.19,ground]]);
    for (const side of [-1,1]) {
      const end=x+side*radius*.79;
      plating(ctx,'#ffeab64d',[[emitterX,48],[end,ground],[end-side*2,ground]]);
    }
    if (!reduced) for (let i=0;i<12;i++) {
      const t=(time*.52+i*.37)%1;
      ctx.fillStyle=i%3?'#fff4b46e':'#fffce5ac';
      ctx.fillRect(Math.round(emitterX+(x-emitterX+Math.sin(i*17)*radius*.7)*t),Math.round(49+(ground-49)*t),1,1.5);
    }
    seal(ctx,x,ground,radius,reduced?0:time,"#ffe6a3");ctx.translate(x,ground);ctx.scale(1,.73);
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
      ctx.fillStyle='#e44e4033';ctx.fill();
      ctx.strokeStyle='#ff8a7e';ctx.lineWidth=1.4;ctx.stroke();
      ctx.beginPath();ctx.ellipse(x,ground,radius,radius*.73,0,-Math.PI/2,-Math.PI/2+progress*2*Math.PI);
      ctx.strokeStyle='#ffd2a5';ctx.lineWidth=2.2;ctx.stroke();
      // Inward brackets retain the true blast radius and clear the impact point.
      const d=Math.round(radius*(reduced ? .6 : .92-.64*progress));
      ctx.save();
      ctx.translate(Math.round(x),Math.round(ground));
      ctx.scale(1,.73);
      for (let i=0;i<4;i++) {
        ctx.rotate(Math.PI/2);
        plating(ctx,'#692030',[[d-4,0],[d+2,-4],[d+2,4]]);
        plating(ctx,progress>.78?'#fff5bb':'#ff8858',[[d-3,0],[d+1,-3],[d+1,3]]);
      }
      ctx.restore();
      const dropY=ground-(1-progress)**2*58;
      if (!reduced) {
        for(let trail=0;trail<4;trail++) {
          ctx.fillStyle=['#ffd695ad','#e0ad856e','#c57d6556','#9b6c7940'][trail];
          ctx.fillRect(Math.round(x)-1-trail%2,Math.round(dropY)-3-trail*4,2+trail,3);
        }
        missile(ctx,x,dropY);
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
  floor.addColorStop(.32,`rgba(123,225,170,${.06*coverage})`);
  floor.addColorStop(1,`rgba(80,191,145,${.11*coverage})`);
  ctx.fillStyle=floor;ctx.fillRect(0,49,320,107);
  ctx.beginPath();ctx.rect(0,49,320,107);ctx.clip();
  for (let i=0;i<12;i++) {
    const col=i%4,row=Math.floor(i/4);
    const growth=Math.min(1,Math.max(0,(time-(i*7%11)*.062)/1.55));
    if (!growth) continue;
    const spread=1-(1-growth)**2;
    const x=12+col*97+Math.sin(drift*.58+i*2.1)*9;
    const y=69+row*35+Math.sin(i*1.7+drift*.65)*6;
    for(let j=0;j<3;j++){
      let u=(drift*.37+i*.17+j*.33)%1;
      ctx.globalAlpha=spread*fade*Math.sin(u*Math.PI)*.7;
      let px=Math.round(x+j*11+Math.sin(u*7)*4),py=Math.round(y-21*u);
      ctx.fillStyle='#caffce';ctx.fillRect(px,py,1,4);ctx.fillRect(px-1,py+1,3,1)
    }
    ctx.globalAlpha=1;
    const radius=14+45*spread;
    ctx.save();ctx.translate(x,y);ctx.scale(1,.23);
    ctx.scale(1,1.35+row*.20);
    ctx.globalAlpha=spread*fade;
    const mist=ctx.createRadialGradient(0,0,0,0,0,radius);
    mist.addColorStop(0,row===2?'#8cf5b458':'#a8f8d358');
    mist.addColorStop(.55,'#6adcaa2b');
    mist.addColorStop(1,'#64dba700');
    ctx.fillStyle=mist;ctx.fillRect(-radius,-radius,radius*2,radius*2);
    ctx.restore();
  }
  // Alternate between fighters instead of covering all health bars at once.
  for (const unit of units) {
    if (unit.side>1 || unit.hp<=0 || unit.segment) continue;
    const t=reduced ? .24 : (time*.86+unit.id*.618)%1;
    if (t>.48) continue;
    const u=t/.48;
    const x=Math.round(unit.x+(unit.side===0?-9:9)),y=Math.round(floorY(unit.y)-5-u*14);
    ctx.globalAlpha=fade*Math.sin(Math.PI*u)*.88;
    ctx.fillStyle='#156359';ctx.fillRect(x-1,y-3,3,7);ctx.fillRect(x-3,y-1,7,3);
    ctx.fillStyle='#abffcb';ctx.fillRect(x,y-2,1,5);ctx.fillRect(x-2,y,5,1);
  }
  for(let i=0;i<20;i++) {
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

export function paintSupportSky(ctx,effect,reduced,cruiser) {
  if (reduced || effect?.item!=='AIRSTRIKE') return;
  for (let flyby=0;flyby<effect.waves*4;flyby++) {
    const wave=Math.floor(flyby/4), plane=flyby%4;
    const direction=plane%2===0?1:-1;
    const elapsed=(effect.time-wave*effect.waveInterval-.17-Math.floor(plane/2)*.54)/2.95;
    if (elapsed<0 || elapsed>1) continue;
    const x=direction===1?-38+396*elapsed:358-396*elapsed;
    const y=41+(plane%2)*26+Math.floor(plane/2)*5+(wave%2)*3+Math.sin(elapsed*Math.PI)*5;
    ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(direction,1);
    const pulse=Math.round(2*Math.sin(elapsed*96+plane));
    for (const offset of [-2,2.5]) {
      for(let j=0;j<7;j++){
        ctx.fillStyle=j%3?'#589cff77':'#befaff9a';
        const distance=(j*7+Math.floor(elapsed*144))%30;
        ctx.fillRect(-25-distance,offset+Math.round(Math.sin(distance*.31+j)*1.5),3+j%4,.5);
      }
      ctx.fillStyle='#9662ef50';
      ctx.fillRect(-43-pulse,offset-1,23+pulse,2);
      ctx.fillStyle='#56dfffbe';
      ctx.fillRect(-35-pulse,offset-.75,14+pulse,1.5);
      ctx.fillStyle='#daffff';
      ctx.fillRect(-29-pulse,offset-.5,8+pulse,1);
    }
    ctx.drawImage(cruiser,-26,-13.5,52,27);
    ctx.restore();
  }
}
