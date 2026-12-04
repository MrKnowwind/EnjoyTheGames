import {floorY} from './combat-effects.mjs?v=solar-fire';

const blue=['#284c7c','#4199e1','#8ce8ff','#efffff'];
const violet=['#3e2862','#8661b7','#d6a5ff','#fff0ff'];
const bullets=new Set(['CARBINE','GATLING','AUTOCANNON','FIELD_TURRET']);
const landings=new Set(['GARGOYLE','GRIFFIN','VINE']);
const mix=(from,to,t)=>from+(to-from)*t;

export function makeReinforcementEffects(ctx,reduced) {
  function dot(x,y,size,color) {
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),size,size);
  }

  function line(x,y,tx,ty,color,size=1) {
    const count=Math.max(1,Math.ceil(Math.hypot(tx-x,ty-y)/1.4));
    for(let i=0;i<=count;i++) dot(mix(x,tx,i/count),mix(y,ty,i/count),size,color);
  }

  function edge(x,y,radius,time,colors) {
    for(let i=0;i<34;i++) {
      const angle=i*Math.PI/17;
      const ray=(i+Math.floor(time*7))%7;
      if(ray<2) continue;
      const px=x+Math.cos(angle)*radius;
      const py=y+Math.sin(angle)*radius*.54;
      dot(px,py,ray===4?2:1,colors[ray===4?2:1]);
    }
  }

  function field(x,y,radius,life,time,colors) {
    ctx.save();
    ctx.globalAlpha=Math.min(1,life/.6);
    ctx.fillStyle=colors===blue?'#398be720':'#a761df26';
    ctx.beginPath();
    ctx.ellipse(x,y,radius,radius*.54,0,0,Math.PI*2);
    ctx.fill();
    edge(x,y,radius,time,colors);
    edge(x,y,radius*.83,-time*.7,colors);
    ctx.restore();
  }

  function fields(state,time) {
    if(reduced()) time=0;
    for(const marker of state.beacons??[]) {
      const y=floorY(marker.y);
      field(marker.x,y,marker.radius,marker.life,time,blue);
      dot(marker.x-5,y-1,10,blue[0]);
      dot(marker.x-2,y-9,4,blue[1]);
      dot(marker.x-1,y-12,2,blue[3]);
    }
    for(const unit of state.units) {
      if(unit.hp>0&&unit.voidAura>0) field(unit.x,floorY(unit.y),71,unit.voidAura,time,violet);
    }
  }

  function vine(warning) {
    const fromY=floorY(warning.y);
    const toY=floorY(warning.toY);
    const total=18;
    const count=Math.ceil(total*warning.progress);
    ctx.save();
    ctx.globalAlpha=.75;
    for(let i=1;i<=count;i++) {
      const progress=i/total;
      const x=mix(warning.x,warning.toX,progress);
      const y=mix(fromY,toY,progress)+Math.sin(i*.66)*2.5;
      dot(x-2,y-1,4,'#382b31');
      dot(x-1,y-2,2,i===count?'#b5c987':'#675944');
      if(i%3===0) dot(x+1,y-3,1,'#a79269');
    }
    ctx.restore();
  }

  function unitStatus(unit,x,floor,body,height,time) {
    if(unit.talent==='GARGOYLE'&&unit.hovering&&!unit.chargePose) {
      dot(x+unit.facing*5-1,body-height*.68,3,'#905dca');
      dot(x+unit.facing*5,body-height*.68,1,'#fff0ff');
    }
    if(unit.scrambled) {
      for(let i=0;i<3;i++) {
        const angle=(reduced()?0:time*7)+i*2.1;
        dot(x+Math.cos(angle)*6,body-height-2+Math.sin(angle)*2,2,violet[i+1]);
      }
    }
    if(unit.laserBoost) {
      for(let i=0;i<3;i++) dot(x+Math.sin(time*5+i*2)*7,floor-4-i*3,1,blue[i+1]);
    }
    if(unit.digesting>0) {
      dot(x-7,floor+10,14,'#462d33');
      ctx.fillStyle='#9daa5f';
      ctx.fillRect(Math.round(x-7),Math.round(floor+10),14*unit.digesting/15,1);
    }
    if(unit.rabbitMarks>0) {
      for(let i=0;i<Math.ceil(unit.rabbitMarks/2);i++) dot(x-6+i*3,floor+9,2,violet[2]);
    }
  }

  function drawEffect(fx,back) {
    const {kind,talent,x,y,toX,toY,radius,value}=fx;
    if(kind!=='REINFORCEMENT'&&!(kind==='MISSILE_IMPACT'&&['GRAPPLE','EXOSUIT'].includes(talent))) return false;
    if(back) return true;
    const progress=Math.min(1,fx.age/fx.duration);
    ctx.save();
    ctx.globalAlpha=Math.min(1,(1-progress)*2.7);
    if(bullets.has(talent)) {
      const facing=toX>=x?1:-1;
      const muzzle=x+facing*(talent==='FIELD_TURRET'?7:9);
      const mouth=y-(talent==='AUTOCANNON'?12:talent==='FIELD_TURRET'?8:15);
      const endY=toY-8;
      const length=talent==='AUTOCANNON'?.54:.29;
      line(mix(muzzle,toX,Math.max(0,progress-length)),mix(mouth,endY,Math.max(0,progress-length)),
        mix(muzzle,toX,progress),mix(mouth,endY,progress),'#ffe3a4',talent==='AUTOCANNON'?2:1);
      if(progress<.48) {
        dot(muzzle-2,mouth-2,4,'#d88d4b');
        dot(muzzle-1,mouth-1,3,'#fff2be');
      }
    } else if(talent==='BUCKSHOT') {
      const angle=Math.atan2(toY-y,toX-x);
      for(let i=-3;i<=3;i++) {
        const a=angle+i*.25;
        const reach=radius*progress*(1-Math.abs(i)*.057);
        line(x+Math.cos(a)*reach*.66,y-11+Math.sin(a)*reach*.66,
          x+Math.cos(a)*reach,y-11+Math.sin(a)*reach,'#ffda8d');
      }
    } else if(kind==='MISSILE_IMPACT') {
      edge(x,y,Math.max(2,radius*(.28+progress*.72)),progress*2,blue);
      for(let i=0;i<9;i++) {
        const angle=i*2.4+fx.seed;
        dot(x+Math.cos(angle)*radius*progress,y+Math.sin(angle)*radius*.55*progress,2,i%2?'#ffc582':blue[2]);
      }
    } else if(talent==='GRAPPLE'||talent==='EXOSUIT') {
      const xx=mix(x,toX,progress);
      const yy=mix(y-12,toY,progress)-Math.sin(Math.PI*progress)*(talent==='GRAPPLE'?28:17);
      dot(xx,yy,3,blue[2]);
      dot(xx+(toX>=x?-4:3),yy-1,2,'#fff0bd');
    } else if(landings.has(talent)) {
      edge(toX,toY,radius*(.3+progress*.7),progress*2,violet);
      for(let i=0;i<11;i++) {
        const angle=i*2.4+fx.seed;
        const dx=Math.cos(angle)*radius*progress;
        const dy=Math.sin(angle)*radius*.52*progress;
        dot(toX+dx,toY+dy-6*Math.sin(progress*Math.PI),i%3===0?3:2,talent==='VINE'?'#9bb768':violet[1+i%3]);
        if(talent==='VINE'&&i%2===0) line(toX+dx,toY+dy,toX+dx+2,toY+dy-12*(1-progress),'#789647',2);
      }
    } else if(talent==='ENGINEER'&&value) {
      line(x,y-9,toX,toY-5,blue[1]);
      dot(toX,toY-8,3,blue[3]);
    } else if(talent==='ENGINEER') {
      edge(toX,toY,10+progress*5,progress*3,blue);
      for(const dx of [-5,-1,4]) dot(toX+dx,toY-8-progress*14,2,blue[2]);
    } else if(talent==='MAGIC_GLOVE') {
      for(const side of [-1,1]) {
        const slider=6+Math.max(0,1-progress*5)*10;
        line(toX+side*slider,toY-15,toX+side*slider,toY-3,violet[2],2);
        dot(toX+side*(slider-2),toY-15,3,violet[3]);
      }
    } else if(talent==='DEVOUR') {
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        dot(mix(toX,x,progress)+Math.cos(a)*(1-progress)*9,mix(toY-8,y-14,progress)+
          Math.sin(a)*(1-progress)*5,2,i%2?'#b1c966':violet[2]);
      }
    } else if(talent==='VOID_JELLY') {
      let px=x,py=y-12;
      for(let i=1;i<=8;i++) {
        const q=i/8;
        const xx=mix(x,toX,q), yy=mix(y-12,toY-8,q)+Math.sin(q*Math.PI*3+progress*5)*3;
        line(px,py,xx,yy,i%2?violet[2]:violet[1]);
        px=xx;
        py=yy;
      }
    }
    ctx.restore();
    return true;
  }

  return {drawEffect,fields,unitStatus,vine};
}
