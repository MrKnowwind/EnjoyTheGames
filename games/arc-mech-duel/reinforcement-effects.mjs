import {floorY} from './combat-effects.mjs?v=solar-fire';

const blue=['#284165','#408fc6','#7de3ff','#e7ffff'];
const violet=['#3b275b','#7654a0','#d7afff','#fff1fc'];
const green=['#31292b','#53633c','#89ad5b','#dce992'];
const dust=['#352b3c','#765965','#baa0a2','#ead6c7'];
const gold=['#674043','#b76e42','#ffc888','#fff2cd'];
const gunfire=new Map([
  ['CARBINE',[9,15,.26]], ['PISTOL',[9,13,.23]], ['FIELD_TURRET',[9,7,.23]],
  ['GATLING',[14,14,.34]], ['AUTOCANNON',[13,14,.58]],
]);
const castEffects=new Set(['ENGINEER','LASER_BLADE','EXOSUIT','VOID_JELLY']);
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>1-(1-clamp(t))**3;
const scatter=(seed,i)=>Math.sin(seed*9.17+i*43.133)*.5+.5;

export function makeReinforcementEffects(ctx,reduced) {
  function dot(x,y,size,color) {
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),size,size);
  }

  function line(x,y,tx,ty,color,size=1) {
    const count=Math.max(1,Math.ceil(Math.hypot(tx-x,ty-y)/1.55));
    ctx.fillStyle=color;
    for(let i=0;i<=count;i++) ctx.fillRect(Math.round(mix(x,tx,i/count)),Math.round(mix(y,ty,i/count)),size,size);
  }

  function ellipse(x,y,r,flat,color,fill) {
    ctx.beginPath();
    ctx.ellipse(x,y,Math.max(.15,r),Math.max(.12,r*flat),0,0,Math.PI*2);
    if(fill) {ctx.fillStyle=color;ctx.fill();}
    else {ctx.strokeStyle=color;ctx.lineWidth=.8;ctx.stroke();}
  }

  function edge(x,y,radius,time,colors,sections=32) {
    for(let i=0;i<sections;i++) {
      const angle=i*Math.PI*2/sections;
      const pulse=((i+Math.floor(time*7))%7+7)%7;
      if(pulse<2) continue;
      const px=x+Math.cos(angle)*radius;
      const py=y+Math.sin(angle)*radius*.54;
      dot(px,py,pulse===4?2:1,colors[pulse===4?2:1]);
    }
  }

  function debris(x,y,r,t,colors,seed,count,height=12) {
    const movement=reduced()?t*.72:ease(t);
    for(let i=0;i<count;i++) {
      const a=i*2.39996+seed*.38;
      const range=r*(.24+.84*scatter(seed,i));
      const px=x+Math.cos(a)*range*movement;
      const py=y+Math.sin(a)*range*.55*movement-height*Math.sin(t*Math.PI)*scatter(seed,i+80);
      dot(px,py,t<.58&&i%4===0?3:i%3===1?2:1,colors[1+i%3]);
      if(i%4===0&&t<.74) dot(px+1,py-1,1,colors[3]);
    }
  }

  function bloom(x,y,r,t,colors,seed,style) {
    const spread=ease(t);
    const n=style==='land'?19:16;
    ellipse(x,y,r*(.30+spread*.85),.54,colors[0]+'72',true);
    if(t<.82) ellipse(x,y,r*(.26+spread*.84),.54,colors[t<.23?3:1],false);
    if(t>.14) edge(x,y,r*(.14+ease(t-.14)*.93),t*3,colors);
    if(t<.27) {
      const core=(.28+t)*r;
      ellipse(x,y,core,.38,colors[2]+'99',true);
      dot(x-2,y-2,4,colors[3]);
    }
    debris(x,y,r*1.1,t,colors,seed,reduced()?8:n,style==='land'?16:11);
  }

  function fields(state,time) {
    if(reduced()) time=0;
    for(const marker of state.beacons??[]) {
      const {x,radius,life}=marker;
      const y=floorY(marker.y);
      ctx.save();
      ctx.globalAlpha=Math.min(1,life/.6);
      ellipse(x,y,radius,.54,'#3276b71a',true);
      ellipse(x,y,radius,.54,'#50bdff78',false);
      edge(x,y,radius*.96,time,blue,44);
      ellipse(x,y,6+((time*18)%16),.54,'#73d7f77a',false);
      dot(x-5,y-1,10,blue[0]);
      dot(x-3,y-7,6,blue[1]);
      dot(x-1,y-10,3,blue[3]);
      line(x,y-11,x,y-22,blue[2]);
      ctx.restore();
    }
    for(const unit of state.units) {
      if(unit.hp>0&&unit.vine) drawVineTrail(unit.vine,time);
      if(unit.hp<=0||!(unit.voidAura>0)) continue;
      const x=unit.x,y=floorY(unit.y),radius=71;
      ctx.save();
      ctx.globalAlpha=Math.min(1,unit.voidAura/.7);
      ellipse(x,y,radius,.54,'#a55fd524',true);
      ellipse(x,y,radius,.54,'#b983e579',false);
      for(let arm=0;arm<3;arm++) {
        for(let q=.15;q<1;q+=.085) {
          const a=arm*2.094+q*2.65-time*.90;
          dot(x+Math.cos(a)*q*radius,y+Math.sin(a)*q*radius*.54,q>.7?2:1,violet[q>.75?2:1]);
        }
      }
      edge(x,y,radius*.91,time,violet,36);
      ctx.restore();
    }
  }

  function thorn(x,y,lean,height,colors) {
    const reach=lean*height*.44;
    line(x-2,y,x+reach,y-height,colors[0],3);
    line(x,y,x+reach,y-height,colors[1],2);
    line(x+1,y-1,x+reach+1,y-height,colors[2]);
    dot(x+reach,y-height,1,colors[3]);
  }

  function drawVineTrail(vine,time) {
    ctx.save();
    for(let segment=1;segment<vine.points.length;segment++) {
      const from=vine.points[segment-1],to=vine.points[segment];
      const y=floorY(from.y);
      const dx=to.x-from.x,dy=floorY(to.y)-y;
      const length=Math.hypot(dx,dy);
      if(length<1) continue;
      const count=Math.ceil(length/2.8);
      for(let i=0;i<=count;i++) {
        const q=i/count;
        const wave=Math.sin(q*Math.PI)*Math.sin(i*.52+segment*1.8)*3.2;
        const px=from.x+dx*q-dy/length*wave;
        const py=y+dy*q+dx/length*wave;
        dot(px-1,py+1,4,green[0]);
        dot(px,py,3,green[1]);
        dot(px+1,py-1,i%3===0?2:1,green[2]);
        if(i%5===1) thorn(px,py,i%2?-.8:.8,4+i%3,green);
      }
    }
    const x=vine.x,y=floorY(vine.y);
    if(vine.phase==='STRIKE') {
      // The rooted tip stays visible between strikes. Each attack lifts it off the floor.
      ellipse(x,y,6,.61,green[0],true);
      const snap=vine.flash>0?Math.sin(Math.min(1,1-vine.flash/.34)*Math.PI):0;
      for(let k=-2;k<=2;k++) thorn(x+k*2,y,k*.7,5+7*snap+(2-Math.abs(k)),green);
      if(vine.flash>0) ellipse(x,y,vine.radius,.73,'#c5d96b75',false);
    } else {
      const life=reduced()?0:time*13%1;
      dot(x,y-2,3,green[2]);
      for(let i=0;i<5;i++) {
        const angle=i*2.4;
        dot(x+Math.cos(angle)*(2+5*life),y+Math.sin(angle)*3-4*life,i%2?1:2,dust[1+i%2]);
      }
    }
    ctx.restore();
  }

  function drawWarning(warning,overlap) {
    const {talent,x,y,toX,toY,radius,progress,halfAngle}=warning;
    const bite=talent==='DEVOUR';
    const landing=talent==='GARGOYLE'||talent==='GRIFFIN';
    if(!bite&&!landing&&talent!=='BUCKSHOT') return false;
    const colors=talent==='BUCKSHOT'?blue:violet;
    const wx=floorY(y),wy=floorY(toY);
    ctx.save();
    ctx.globalAlpha=overlap?.24:.68;
    if (talent==='BUCKSHOT') {
      const axis=Math.atan2(toY-y,toX-x);
      const points=Array.from({length:13},(_,i)=>{
        const a=axis-halfAngle+i*halfAngle/6;
        return [x+Math.cos(a)*radius,wx+Math.sin(a)*radius*.73];
      });
      ctx.beginPath();
      ctx.moveTo(x,wx);
      for(const point of points) ctx.lineTo(...point);
      ctx.closePath();
      ctx.fillStyle='#468fca29';
      ctx.fill();
      ctx.strokeStyle='#85dcff9f';
      ctx.lineWidth=.65;
      ctx.stroke();
      for(let i=0;i<points.length;i+=2) {
        const [px,py]=points[i];
        dot(mix(x,px,progress),mix(wx,py,progress),1,blue[2]);
      }
    } else {
      ellipse(toX,wy,radius,.73,colors[0]+'50',true);
      ellipse(toX,wy,radius,.73,colors[2]+'92',false);
      const steps=bite?20:12;
      for(let i=0;i<steps;i++) {
        const a=i*Math.PI*2/steps;
        const rx=Math.cos(a)*radius,ry=Math.sin(a)*radius*.73;
        const inward=bite?.82:.9;
        const bright=progress>=i/steps;
        line(toX+rx,wy+ry,toX+rx*inward,wy+ry*inward,colors[bright?2:1]);
      }
      if(landing&&!overlap) {
        const notch=7-4*progress;
        line(toX-notch,wy,toX+notch,wy,colors[2]);
        line(toX,wy-notch,toX,wy+notch,colors[2]);
      }
    }
    ctx.restore();
    return true;
  }

  function unitStatus(unit,x,floor,body,height,time) {
    const beat=reduced()?0:time;
    if(unit.identity==='GARGOYLE'&&unit.hovering&&!unit.chargePose) {
      const eye=x+unit.facing*5;
      dot(eye-1,body-height*.68,3,violet[1]);
      dot(eye,body-height*.68,1,violet[3]);
      if(!reduced()) edge(x,floor,7+beat%1*3,beat,violet,15);
    }
    if(unit.flightStage==='RISE'&&unit.flightHeight>.10&&!reduced()) {
      const phase=unit.flightHeight;
      ctx.save();
      ctx.globalAlpha=(1-phase)*.56;
      ellipse(x,floor,6+phase*16,.56,violet[2],false);
      debris(x,floor,14,phase,dust,unit.id,7,10);
      ctx.restore();
    }
    if(unit.flightStage==='DIVE'&&unit.flightProgress>.13&&!reduced()) {
      ctx.save();
      ctx.globalAlpha=.69;
      for(let i=0;i<4;i++) {
        const gap=5+i*3.5;
        const trailY=body-height*.60-i*1.5;
        line(x-unit.facing*gap,trailY,x-unit.facing*(gap+6),trailY-3,violet[i%2+1]);
      }
      ctx.restore();
    }
    if(unit.grip) {
      const {x:target,y,progress}=unit.grip;
      const ground=floorY(y);
      const pulse=reduced()?0:Math.sin(beat*25)*1.1;
      edge(target,ground-4,7+pulse,beat,violet,22);
      if(progress>.17) dot(target,ground-10,2,violet[3]);
    }
    if(unit.scrambled) {
      for(let i=0;i<3;i++) {
        const angle=beat*7+i*2.1;
        dot(x+Math.cos(angle)*6,body-height-2+Math.sin(angle)*2,2,violet[i+1]);
      }
    }
    if(unit.laserBoost) {
      for(let i=0;i<4;i++) {
        const phase=(beat*2+i*.27)%1;
        dot(x+Math.sin(i+beat*12)*7,floor-3-phase*height,phase>.62?1:2,blue[i%3+1]);
      }
    }
    if(unit.digesting>0) {
      ctx.fillStyle=green[0];
      ctx.fillRect(Math.round(x-8),Math.round(floor+9),16,3);
      ctx.fillStyle=green[2];
      ctx.fillRect(Math.round(x-7),Math.round(floor+10),14*unit.digesting/15,1);
      if(!reduced()&&Math.floor(beat*7)%5<2) dot(x+unit.facing*6,body-height*.56,1,green[3]);
    }
    for(let i=0;i<Math.ceil((unit.rabbitMarks??0)/2);i++) dot(x-6+i*3,floor+9,2,violet[2]);
  }

  function firearm(fx,t,talent) {
    const {x,y,toX,toY,seed}=fx;
    const [offset,height,tail]=gunfire.get(talent);
    const facing=toX>=x?1:-1;
    const mx=x+facing*offset,my=y-height;
    const heavy=talent==='AUTOCANNON';
    const near=ease(t*.88),far=ease(Math.max(0,t-tail)*.88);
    line(mix(mx,toX,far),mix(my,toY-9,far),mix(mx,toX,near),mix(my,toY-9,near),gold[2],heavy?2:1);
    if(t<.34) {
      dot(mx-2,my-2,heavy?5:4,gold[1]);
      line(mx,my,mx+facing*(heavy?9:6),my-1,gold[3],2);
      if(heavy) line(mx,my,mx+facing*4,my-4,gold[2]);
    }
    if(t>.32) debris(toX,toY-9,heavy?11:6,t,gold,seed,heavy?7:3,5);
    if(t<.77&&talent!=='FIELD_TURRET') dot(mx-facing*(3+t*8),my-1-5*Math.sin(t*Math.PI),2,gold[2]);
  }

  function sweep(fx,t,colors,talent) {
    const {x,y,toX,toY,seed}=fx;
    const a=Math.atan2(toY-y,toX-x);
    const reach=talent==='LASER_BLADE'?23:talent==='MAGIC_GLOVE'?16:13;
    const span=talent==='LASER_BLADE'?1.26:.95;
    const swing=ease(t)*span;
    for(let i=0;i<11;i++) {
      const ang=a-span+swing+i*.13;
      line(x+Math.cos(ang)*(reach-3),y-8+Math.sin(ang)*(reach-3)*.68,
        x+Math.cos(ang)*reach,y-8+Math.sin(ang)*reach*.68,colors[i%4===2?3:2],i%3===0?2:1);
    }
    debris(toX,toY-7,reach*.63,t,colors,seed,5,5);
  }

  function drawEffect(fx,back) {
    const {kind,x,y,toX,toY,radius,value,side,actor,seed}=fx;
    let {talent}=fx;
    if(kind==='ARROW'&&side===0&&actor===22) talent='PISTOL';
    if(kind==='ARROW'&&side===0&&actor===17) talent='HIVE_PULSE';
    if(kind==='SWING') {
      if(side===0&&actor===23) talent='LASER_BLADE';
      else if(side===1&&actor>=20&&actor<=22) talent=['MAGIC_GLOVE','GRIFFIN','HORN_RABBIT'][actor-20];
    }
    const specialSwing=kind==='SWING'&&['LASER_BLADE','MAGIC_GLOVE','GRIFFIN','HORN_RABBIT'].includes(talent);
    const impact=kind==='MISSILE_IMPACT'&&['GRAPPLE','EXOSUIT'].includes(talent);
    const cast=kind==='CAST'&&castEffects.has(talent);
    if(kind!=='REINFORCEMENT'&&!impact&&!cast&&talent!=='PISTOL'&&talent!=='HIVE_PULSE'&&!specialSwing) return false;
    const t=clamp(fx.age/fx.duration);
    if(back) return true;
    ctx.save();
    ctx.globalAlpha=Math.min(1,(1-t)*(cast?1.85:2.65));
    if(gunfire.has(talent)) firearm(fx,t,talent);
    else if(talent==='HIVE_PULSE') {
      const start=x+(toX>=x?8:-8),height=y-13;
      const endX=mix(start,toX,t),endY=mix(height,toY-8,t);
      const tail=Math.max(0,t-.24);
      line(mix(start,toX,tail),mix(height,toY-8,tail),endX,endY,blue[1],2);
      dot(endX,endY,2,blue[3]);
      if(t<.3) ellipse(start,height,2+t*6,.8,blue[2],false);
    }
    else if(specialSwing) sweep(fx,t,side===0?blue:violet,talent);
    else if(talent==='BUCKSHOT') {
      const a=Math.atan2(toY-y,toX-x);
      const mx=x+Math.cos(a)*12,my=y+Math.sin(a)*8-17;
      for(let i=-4;i<=4;i++) {
        const heading=a+i*.19;
        const reach=radius*ease(t)*(.65+scatter(seed,i+7)*.55);
        line(mx+Math.cos(heading)*reach*.70,my+Math.sin(heading)*reach*.68,
          mx+Math.cos(heading)*reach,my+Math.sin(heading)*reach*.82,gold[i%3===0?3:2]);
      }
      if(t<.33) dot(mx,my-1,4,gold[3]);
      debris(mx,my,11,t,dust,seed,6,5);
    } else if(impact) {
      bloom(x,y,radius,t,talent==='GRAPPLE'?gold:blue,seed,'burst');
    } else if((talent==='GRAPPLE'||talent==='EXOSUIT')&&!cast) {
      const arc=talent==='GRAPPLE'?28:17;
      const at=p=>mix(y-11,toY,p)-Math.sin(Math.PI*p)*arc;
      ellipse(toX,toY,radius,.54,blue[1]+'a1',false);
      for(let i=4;i>=0;i--) {
        const p=clamp(t-i*.035);
        const xx=mix(x,toX,p),yy=at(p);
        dot(xx,yy,i===0?3:2,i===0?blue[3]:i<2?gold[2]:dust[1]);
      }
    } else if(talent==='GARGOYLE'||talent==='GRIFFIN') {
      bloom(toX,toY,radius,t,talent==='GARGOYLE'?dust:violet,seed,'land');
      if(talent==='GRIFFIN') debris(toX,toY,radius*.91,t,dust,seed+17,8,15);
    } else if(talent==='VINE') {
      bloom(toX,toY,radius,t,green,seed,'burst');
      for(let i=0;i<7;i++) {
        const angle=i*2.4+seed;
        const r=radius*(.23+scatter(seed,i)*.74);
        thorn(toX+Math.cos(angle)*r,toY+Math.sin(angle)*r*.54,Math.cos(angle),5+12*Math.sin(t*Math.PI),green);
      }
    } else if(talent==='ENGINEER') {
      if(value) {
        line(x,y-12,toX,toY-7,blue[1]);
        line(x,y-13,mix(x,toX,ease(t)),mix(y-13,toY-8,ease(t)),blue[3]);
        debris(toX,toY-8,8,t,blue,seed,6,6);
      } else {
        ellipse(toX,toY,11+ease(t)*4,.54,blue[2],false);
        for(const dx of [-7,0,7]) line(toX+dx,toY,toX+dx,toY-14*Math.sin(Math.PI*t),blue[2]);
        debris(toX,toY,12,t,blue,seed,7,15);
      }
    } else if(talent==='MAGIC_GLOVE') {
      const reach=ease(t*5);
      const gripX=mix(x,toX,reach),gripY=mix(y,toY,reach)-10;
      for(let i=0;i<3;i++) {
        line(x,y-8+i,gripX,gripY-i,violet[i]);
      }
      ellipse(gripX,gripY,4+2*Math.cos(t*25),.72,violet[2],false);
      debris(gripX,gripY,8,(t*3)%1,violet,seed,6,6);
    } else if(talent==='DEVOUR') {
      const snap=clamp(t*2.6);
      const jaw=x+Math.sign(toX-x)*8, throat=y-15;
      for(let i=0;i<12;i++) {
        const angle=i*2.4+seed;
        dot(mix(toX,jaw,ease(snap))+Math.cos(angle)*(1-snap)*11,
          mix(toY-9,throat,ease(snap))+Math.sin(angle)*(1-snap)*7,2,i%2?green[2]:violet[2]);
      }
      debris(jaw,throat,12,t,violet,seed,11,9);
    } else if(talent==='VOID_JELLY'&&!cast) {
      let px=x,py=y-14;
      for(let i=1;i<=13;i++) {
        const q=i/13;
        const xx=mix(x,toX,q),yy=mix(y-14,toY-8,q)+Math.sin(q*Math.PI*4+t*7)*4;
        line(px,py,xx,yy,violet[0],3);
        line(px,py-1,xx,yy-1,i%3?violet[2]:violet[3]);
        px=xx;
        py=yy;
      }
      debris(toX,toY-8,11,t,violet,seed,7,7);
    } else if(cast) {
      const colors=side===0?blue:violet;
      bloom(x,y,talent==='VOID_JELLY'?30:17,t,colors,seed,'burst');
      for(let i=0;i<5;i++) {
        const offset=(i-2)*4;
        line(x+offset,y-3,x+offset,y-8-(12+Math.abs(offset))*Math.sin(t*Math.PI),colors[2]);
      }
    }
    ctx.restore();
    return true;
  }

  return {drawEffect,drawWarning,fields,unitStatus};
}
