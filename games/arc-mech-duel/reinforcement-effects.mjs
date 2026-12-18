import {tendril, haloFringe} from './visuals.mjs?v=1.2.4';
import {floorY} from './combat-effects.mjs?v=1.2.4';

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

export function makeReinforcementEffects(ctx,reduced,beaconSprite) {
  const mist=Object.assign(document.createElement('canvas'),{width:39,height:23});
  const mistCtx=mist.getContext('2d');
  const fog=mistCtx.createRadialGradient(19,10,2,19,10,19);
  fog.addColorStop(0,'#b65ee5b0');
  fog.addColorStop(.46,'#7d42b964');
  fog.addColorStop(1,'#7135a200');
  mistCtx.save();
  mistCtx.translate(0,4);
  mistCtx.scale(1,.62);
  mistCtx.fillStyle=fog;
  mistCtx.fillRect(0,0,39,30);
  mistCtx.restore();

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

  const box=(x,y,w,h,color)=>{
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  };
  function arc(x,y,r,flat,from,to,color,width=1) {
    ctx.beginPath();
    ctx.ellipse(x,y,r,r*flat,0,from,to);
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke();
  }

  function beaconField(marker,time) {
    const {x,radius,life}=marker;
    const y=floorY(marker.y);
    const online=ease((6-life)/.36);
    const quiet=reduced();
    const ping=quiet?0:marker.pulse??0;
    const scan=quiet?0:time*1.9+x*.04;
    const r=Math.max(1,radius*online);
    ctx.save();
    ctx.globalAlpha=clamp(life/.40)*online;
    ellipse(x,y,r,.73,'#1e6aa710',true);
    ellipse(x,y,r,.73,'#5dbcf86b',false);
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6;
      const c=Math.cos(a),s=Math.sin(a)*.73;
      line(x+c*(r-3),y+s*(r-3),x+c*r,y+s*r,i%3===0?'#ade9ffe0':'#58b3f490');
    }
    if(!quiet) {
      arc(x,y,r,.73,scan-.48,scan+.04,'#96edffad',1.3);
      if(ping>0) {
        const signal=Math.max(2,r*(1-ping)**.63);
        arc(x,y,signal,.73,0,Math.PI*2,`rgba(126,230,255,${ping*.66})`);
      }
    }
    ellipse(x,y+1,13,.32,'#181928a8',true);
    const height=25*(.77+online*.23);
    const cap=y-height*.895;
    if(beaconSprite) ctx.drawImage(beaconSprite,Math.round((x-12.5)*2)/2,
      Math.round((y-height)*2)/2,25,height);
    if(ping>0&&!quiet) {
      ctx.globalAlpha*=ping;
      box(x-2,cap-.5,4,1.5,blue[3]);
      for(const direction of [-1,1]) arc(x,cap-1,5+(1-ping)*8,.72,
        direction>0?-.53:Math.PI-.53,direction>0?.51:Math.PI+.51,blue[2]);
    }
    ctx.restore();
  }

  function voidField(unit,time,overlap) {
    const x=unit.x,y=floorY(unit.y),radius=71;
    const elapsed=5.4-unit.voidAura;
    const quiet=reduced();
    const opening=ease(elapsed/.42);
    const phase=quiet?.26:((elapsed-.30)% .65 + .65)% .65/.65;
    const fade=clamp(unit.voidAura/.58)*opening*(overlap?.55:1);
    const r=Math.max(1,radius*(.58+opening*.42));
    ctx.save();
    ctx.globalAlpha=fade;
    // Flatten the spill to the same projection as its combat radius.
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(1,.73);
    const spill=ctx.createRadialGradient(0,0,0,0,0,r);
    spill.addColorStop(0,'#2f184f8e');
    spill.addColorStop(.42,'#51267562');
    spill.addColorStop(.80,'#713ca641');
    spill.addColorStop(1,'#b660d917');
    ctx.fillStyle=spill;
    ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.fill();
    ctx.restore();
    for(let i=0;i<(quiet?5:11);i++) {
      const a=i*2.39996+unit.id*.52+(quiet?0:time*(i%2?-.13:.11));
      const distance=r*(.22+.69*scatter(unit.id,i+31));
      const width=24+scatter(unit.id,i+7)*17;
      const lift=quiet?0:Math.sin(time*1.6+i)*2.6;
      ctx.globalAlpha=fade*(.20+.25*scatter(unit.id,i+70));
      ctx.drawImage(mist,Math.round(x+Math.cos(a)*distance-width*.5),
        Math.round(y+Math.sin(a)*distance*.73-8-lift),Math.round(width),16);
    }
    ctx.globalAlpha=fade;
    if(!quiet)haloFringe(ctx,x,y,r,phase,time);ellipse(x,y,r,.73,'#c895ef70',false);
    for(let i=0;i<4;i++) {
      const a=(quiet?0:time*.44)+i*Math.PI/2+unit.id*.53;
      arc(x,y,r*.98,.73,a,a+.56,'#dcb3ffbd',1.3);
      arc(x,y,r*.88,.73,a+.29,a+.51,'#a264d4a4');
    }
    for(let i=0;i<3;i++) {
      const a=(quiet?0:-time*.58)+i*2.094;
      const wave=r*(.21+.79*phase);
      arc(x,y,wave,.73,a,a+1.18,`rgba(206,148,255,${(1-phase)*.48})`,1.15);
      arc(x,y,wave*.91,.73,a+.28,a+1.02,'#9e66cf70');
    }
    for(let i=0;i<(quiet?7:19);i++) {
      const drift=quiet?.54:(time*(.21+scatter(unit.id,i)*.14)+scatter(unit.id+15,i))%1;
      const a=i*2.39996+unit.id*.51+drift*.8;
      const distance=r*(.27+.69*scatter(unit.id,i+24));
      const px=x+Math.cos(a)*distance,py=y+Math.sin(a)*distance*.73;
      ctx.globalAlpha=fade*Math.sin(drift*Math.PI)*.43;
      dot(px,py-4*drift,i%5===0?3:2,i%4===0?'#e4a5f3':'#ab65d7');
      if(i%3===0) dot(px+1,py-3-4*drift,1,'#edc4ff');
    }
    ctx.restore();
  }

  function fields(state,time) {
    for(const marker of state.beacons??[]) beaconField(marker,time);
    const drawnAuras=[];
    for(const unit of state.units) {
      if(unit.hp<=0) continue;
      if(unit.vine) drawVineTrail(unit.vine,time);
      if(unit.voidAura>0) {
        const overlap=drawnAuras.some(prior=>Math.hypot(unit.x-prior.x,unit.y-prior.y)<50);
        voidField(unit,time,overlap);
        drawnAuras.push(unit);
      }
    }
  }

  function thorn(x,y,lean,height,colors) {
    const reach=lean*height*.44;
    line(x-2,y,x+reach,y-height,colors[0],3);
    line(x,y,x+reach,y-height,colors[1],2);
    line(x+1,y-1,x+reach+1,y-height,colors[2]);
    dot(x+reach,y-height,1,colors[3]);
  }

  function drawVineTrail(vine,time) {if(!reduced())return tendril(ctx,vine,time,floorY);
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

  function unitStatus(unit,x,floor,body,height,time) {
    const beat=reduced()?0:time;
    if(unit.rolling&&!reduced()) {
      const q=unit.rollProgress;
      const d=-unit.rollDirection;
      for(let i=0;i<4;i++) {
        const px=x+d*(3+q*14+i*2);
        const py=floor-1-(i%2)*4*q;
        line(px,py,px+d*(5-i),py-1,i%2?dust[2]:blue[2]);
      }
    }
    if (unit.sniperFollowup) {
      const muzzle=x+unit.facing*12.5;
      const y=body-17;
      const pulse=.5+.5*Math.sin(beat*24);
      dot(muzzle,y,2,blue[3]);
      line(muzzle-3,y,muzzle-2,y,blue[2]);
      line(muzzle+2,y,muzzle+3,y,blue[2]);
      if (!reduced() && pulse>.48) dot(muzzle,y-3,1,blue[2]);
    }
    if(unit.identity==='GARGOYLE'&&unit.hovering&&!unit.chargePose) {
      const eye=x+unit.facing*5;
      dot(eye-1,body-height*.68,3,violet[1]);
      dot(eye,body-height*.68,1,violet[3]);
      if(!reduced()) edge(x,floor,7+beat%1*3,beat,violet,15);
    }
    if (!reduced() && unit.flightStage==='DROP' && unit.flightHeight<.98) {
      const speed=1-unit.flightHeight;
      for (const offset of [-7,-3,5]) {
        const tail=body-height*.50;
        line(x+offset,tail-5-speed*12,x+offset,tail,violet[offset===-3?2:1]+'bb');
      }
    }
    if(unit.flightStage==='RISE'&&unit.flightHeight>.10&&!reduced()) {
      const phase=unit.flightHeight;
      ctx.save();
      ctx.globalAlpha=(1-phase)*.56;
      if (unit.identity==='GARGOYLE') {
        ellipse(x,floor,5+phase*12,.53,dust[1],false);
        for (const offset of [-7,5,9]) {
          line(x+offset,floor-6*phase,x+offset*1.12,floor-1,dust[2]);
        }
      } else ellipse(x,floor,6+phase*16,.56,violet[2],false);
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
      const gripY=ground-9;
      for(const d of [-1,1]) {
        const px=target+d*(7+pulse);
        line(px,gripY-5,px,gripY+5,violet[2]);
        line(px,gripY+5,px-d*4,gripY+7,gold[2]);
      }
      edge(target,ground-4,7+pulse,beat,violet,22);
      if(progress>.17) dot(target,ground-10,2,violet[3]);
    }
    if(unit.scrambled) {
      for(let i=0;i<3;i++) {
        const angle=beat*7+i*2.1;
        dot(x+Math.cos(angle)*6,body-height-2+Math.sin(angle)*2,2,violet[i+1]);
      }
    }
    if(unit.laserBoost && !unit.windup && unit.recover<=.12) {
      const phase=(beat*2)%1;
      const spark=x+unit.facing*(-1+phase*13);
      if(!reduced()) {
        const py=body-height*.83-phase*5;
        line(spark-2,py,spark+2,py,'#75ffff');
        line(spark,py-2,spark,py+2,blue[3]);
      }
      dot(spark,body-height*.83-phase*5,1,blue[3]);
    }
    if(unit.digesting>0) {
      ctx.fillStyle=green[0];
      ctx.fillRect(Math.round(x-8),Math.round(floor+9),16,3);
      ctx.fillStyle=green[2];
      ctx.fillRect(Math.round(x-7),Math.round(floor+10),14*unit.digesting/15,1);
      if(!reduced()&&Math.floor(beat*7)%5<2) dot(x+unit.facing*6,body-height*.56,1,green[3]);
    }
    if(unit.rabbitMarks>0) {
      const n=Math.ceil(unit.rabbitMarks/2);
      for(let i=0;i<n;i++) {
        const px=x+(i-(n-1)*.5)*4;
        dot(px-1,floor+9,3,violet[0]);
        dot(px,floor+8,1,violet[3]);
        dot(px-1,floor+9,2,violet[2]);
      }
    }
  }

  function firearm(fx,t,talent) {
    const {x,y,toX,toY,seed}=fx;
    const [offset,height,tail]=gunfire.get(talent);
    const facing=toX>=x?1:-1;
    const mx=x+facing*offset,my=y-height;
    const heavy=talent==='AUTOCANNON';
    const near=ease(t*.88),far=ease(Math.max(0,t-tail)*.88);
    const turret=talent==='FIELD_TURRET', pistol=talent==='PISTOL';
    const light=turret?blue:pistol?green:gold;
    const px=mix(mx,toX,near), py=mix(my,toY-9,near);
    line(mix(mx,toX,far),mix(my,toY-9,far),px,py,light[2],heavy?2:1);
    if(heavy) {
      line(px-facing*6,py-2,px,py,gold[3]);
      line(px-facing*6,py+2,px,py,gold[3]);
    } else if(turret) ellipse(px,py,3,.8,blue[3],false);
    else if(pistol) dot(px,py,3,light[3]);
    else if(talent==='GATLING') line(px-facing*7,py+3,px-facing*2,py+3,gold[3]);
    if(t<.34) {
      dot(mx-2,my-2,heavy?5:4,light[1]);
      line(mx,my,mx+facing*(heavy?9:6),my-1,light[3],2);
      if(heavy) line(mx,my,mx+facing*4,my-4,gold[2]);
    }
    if(t>.32) debris(toX,toY-9,heavy?11:6,t,light,seed,heavy?7:3,5);
    if(t<.77&&talent!=='FIELD_TURRET') dot(mx-facing*(3+t*8),my-1-5*Math.sin(t*Math.PI),2,gold[2]);
  }

  function sweep(fx,t,colors,talent) {
    const {x,y,toX,toY,seed}=fx;
    const a=Math.atan2(toY-y,toX-x);
    const reach=16;
    const dx=Math.cos(a),dy=Math.sin(a)*.73;
    if(talent==='HORN_RABBIT') {
      const d=7+ease(t)*13;
      line(x+dx*6,y-7+dy*6,x+dx*d,y-7+dy*d,'#ffe2fc',2);
      dot(x+dx*d,y-7+dy*d,3,'#fff6cd');
      return;
    }
    if(talent==='GRIFFIN') {
      for(let i=-1;i<=1;i++) {
        const d=8+ease(t)*10;
        const px=x+dx*d-dy*i*5,py=y-10+dy*d+dx*i*4;
        line(px-dx*8,py-dy*8-4,px,py,gold[2],2);
        line(px-dx*5,py-dy*5-2,px,py,gold[3]);
      }
      return;
    }
    ellipse(x+dx*reach,y-8+dy*reach,3+ease(t)*7,.8,violet[2],false);
    const span=.95;
    const swing=ease(t)*span;
    for(let i=0;i<11;i++) {
      const ang=a-span+swing+i*.13;
      line(x+Math.cos(ang)*(reach-3),y-8+Math.sin(ang)*(reach-3)*.68,
        x+Math.cos(ang)*reach,y-8+Math.sin(ang)*reach*.68,colors[i%4===2?3:2],i%3===0?2:1);
    }
    debris(toX,toY-7,reach*.63,t,colors,seed,5,5);
  }

  function laserSlash(fx,t) {
    const forward=Math.sign(fx.toX-fx.x)||(fx.side===0?1:-1);
    const sweep=ease(t*2.4);
    const pivot=fx.x+forward*7;
    const shoulder=fx.y-17;
    for (let i=0;i<15;i++) {
      const tail=i/14;
      const progress=clamp(sweep-tail*.68);
      if (!progress && i>1) continue;
      const angle=-1.02+progress*1.90;
      const reach=18+Math.sin(progress*Math.PI)*5;
      const x=pivot+Math.cos(angle)*reach*forward;
      const y=shoulder+Math.sin(angle)*reach;
      const inner=reach-2-Math.sin(tail*Math.PI)*3.5;
      line(pivot+Math.cos(angle)*inner*forward,shoulder+Math.sin(angle)*inner,
        x,y,tail>.65?blue[1]:blue[2],tail<.34?2:1);
      if (tail<.54) dot(x,y,1,blue[3]);
    }
    debris(fx.toX,fx.toY-8,12,t,blue,fx.seed,reduced()?3:7,7);
  }

  function chargeBlade(fx,t) {
    const forward=Math.sign(fx.toX-fx.x)||1;
    const x=fx.x-forward*3;
    const y=fx.y-23;
    const reach=ease(t*3);
    const tip=x+forward*13*reach;
    line(x,y,tip,y-13*reach,blue[1],3);
    line(x,y,tip,y-13*reach,blue[3]);
    dot(tip-1,y-13*reach-1,2,blue[3]);
    for (let i=0;i<6;i++) {
      const rank=i/5;
      const flight=ease(t)*(.4+scatter(fx.seed,i)*.6);
      dot(x+forward*(rank*13+flight*(rank-.5)*13),y-rank*13-flight*6,1,blue[i%2+1]);
    }
  }

  function counterTracer(fx,t) {
    const facing=Math.sign(fx.toX-fx.x)||1;
    const x=fx.x+facing*12.5, y=fx.y-17;
    const targetY=fx.toY-13;
    const px=mix(x,fx.toX,t), py=mix(y,targetY,t);
    const tail=clamp(t-.40);
    const tx=mix(x,fx.toX,tail), ty=mix(y,targetY,tail);
    line(tx,ty,px,py,blue[1]+'be',3);
    line(mix(tx,px,.28),mix(ty,py,.28),px,py,blue[2],2);
    line(mix(tx,px,.65),mix(ty,py,.65),px,py,blue[3]);
    dot(px,py,2,'#f1fffc');
    if (t<.55) {
      const flash=1-t/.55;
      line(x,y,x+facing*(3+11*flash),y,blue[3],2);
      for (const d of [-1,1]) line(x,y,x+facing*5*flash,y+d*7*flash,blue[2]);
      dot(x-facing*3,y+3-t*8,1,'#ffe1a6');
    }
  }

  function counterImpact(fx,t) {
    const {x,y,toX,toY,seed}=fx;
    const direction=Math.atan2(toY-y,toX-x);
    const py=toY-13;
    if (t<.48) {
      const length=1+11*ease(t*2.8);
      for (const angle of [direction-.58,direction,direction+.76,direction+2.4]) {
        line(toX,py,toX+Math.cos(angle)*length,py+Math.sin(angle)*length,blue[2]);
      }
      dot(toX-1,py-1,3,blue[3]);
    }
    debris(toX,py,14,t,blue,seed,reduced()?3:10,6);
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
    const counter=kind==='ARROW'&&talent==='CLOAK'&&value===1;
    if(kind!=='REINFORCEMENT'&&!impact&&!cast&&!counter&&talent!=='PISTOL'&&talent!=='HIVE_PULSE'&&!specialSwing) return false;
    const t=clamp(fx.age/fx.duration);
    if(back) return true;
    ctx.save();
    ctx.globalAlpha=Math.min(1,(1-t)*(cast?1.85:2.65));
    if(counter) counterTracer(fx,t);
    else if(talent==='CLOAK') counterImpact(fx,t);
    else if(gunfire.has(talent)) firearm(fx,t,talent);
    else if(talent==='HIVE_PULSE') {
      const start=x+(toX>=x?8:-8),height=y-13;
      const endX=mix(start,toX,t),endY=mix(height,toY-8,t);
      const tail=Math.max(0,t-.24);
      line(mix(start,toX,tail),mix(height,toY-8,tail),endX,endY,blue[1],2);
      dot(endX,endY,2,blue[3]);
      if(t<.3) ellipse(start,height,2+t*6,.8,blue[2],false);
    }
    else if(specialSwing && talent==='LASER_BLADE') laserSlash(fx,t);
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
      if(talent==='GRAPPLE') {
        const r=radius*ease(t);
        ellipse(x,y,r,.73,gold[2],false);
        for(let i=0;i<7;i++){
          const a=i*Math.PI*2/7+seed,dx=Math.cos(a)*r,dy=Math.sin(a)*r*.73;
          line(x+dx*.48,y+dy*.48,x+dx,y+dy-6*(1-t),gold[3],1.5);
        }
        debris(x,y,r,t,dust,seed,9,12);
      } else {
        bloom(x,y,radius,t,blue,seed,'burst');
        for(let i=-1;i<=1;i++) {
          const px=x+i*7;
          line(px,y,px,y-(16-i*i*6)*(1-t),blue[3],2);
        }
      }
    } else if((talent==='GRAPPLE'||talent==='EXOSUIT')&&!cast) {
      const arc=talent==='GRAPPLE'?28:17;
      const at=p=>mix(y-11,toY,p)-Math.sin(Math.PI*p)*arc;
      const roll=talent==='GRAPPLE';
      ellipse(toX,toY,radius,.73,roll?'#ffbb6799':'#65d9ff99',false);
      const headX=mix(x,toX,t),headY=at(t);
      if(roll) {
        ellipse(headX,headY,3,1,gold[0],true);
        dot(headX-1,headY-2,3,gold[2]);
      } else {
        line(headX-4,headY,headX+4,headY,blue[2]);
        line(headX,headY-4,headX,headY+4,blue[3]);
      }
      for(let i=4;i>=0;i--) {
        const p=clamp(t-i*.035);
        const xx=mix(x,toX,p),yy=at(p);
        dot(xx,yy,i===0?3:2,i===0?(roll?gold[3]:blue[3]):i<2?(roll?gold[2]:blue[2]):dust[1]);
      }
    } else if(talent==='GARGOYLE'||talent==='GRIFFIN') {
      bloom(toX,toY,radius,t,talent==='GARGOYLE'?dust:violet,seed,'land');
      if(talent==='GRIFFIN') {
        for(const d of [-1,1]) for(let i=0;i<3;i++) {
          const px=toX+d*radius*ease(t)*(.4+i*.23), py=toY-4-i*3;
          line(px,py,px+d*6,py-5,gold[3],2);
          line(px,py,px+d*2,py-6,violet[2]);
        }
      } else debris(toX,toY,radius*.91,t,dust,seed+17,8,15);
    } else if(talent==='VINE') {
      bloom(toX,toY,radius,t,green,seed,'burst');
      for(let i=0;i<7;i++) {
        const angle=i*2.4+seed;
        const r=radius*(.23+scatter(seed,i)*.74);
        thorn(toX+Math.cos(angle)*r,toY+Math.sin(angle)*r*.54,Math.cos(angle),5+12*Math.sin(t*Math.PI),green);
      }
    } else if(talent==='ENGINEER') {
      if(value) {
        const toolX=x+Math.sign(toX-x)*Math.min(12,Math.abs(toX-x)*.78);
        const toolY=y-9, contactY=toY-10;
        const pulse=ease(t*2);
        line(toolX,toolY,toX,contactY,blue[1]+'a8');
        const headX=mix(toolX,toX,pulse),headY=mix(toolY,contactY,pulse);
        line(mix(toolX,headX,.66),mix(toolY,headY,.66),headX,headY,blue[2]);
        dot(toolX,toolY,2,blue[3]);
        debris(toX,contactY,8,t,blue,seed,6,6);
      } else {
        ellipse(toX,toY,11+ease(t)*4,.54,blue[2],false);
        for(const dx of [-7,0,7]) line(toX+dx,toY,toX+dx,toY-14*Math.sin(Math.PI*t),blue[2]);
        debris(toX,toY,12,t,blue,seed,7,15);
      }
    } else if(talent==='MAGIC_GLOVE') {
      const reach=ease(t*5);
      const gripX=mix(x,toX,reach),gripY=mix(y,toY,reach)-10;
      const links=Math.min(14,Math.ceil(Math.hypot(gripX-x,gripY-y+8)/5));
      for(let i=0;i<links;i++){
        const q=(i+.5)/links;
        const px=mix(x,gripX,q),py=mix(y-8,gripY,q)-Math.sin(q*Math.PI)*4;
        ellipse(px,py,2.8,i%2?.44:1,i%2?violet[2]:gold[2],false);
      }
      for(const d of [-1,1]) {
        line(gripX+d*5,gripY-5,gripX+d*7,gripY,violet[3]);
        line(gripX+d*7,gripY,gripX+d*3,gripY+5,violet[2],2);
      }
      ellipse(gripX,gripY,4+2*Math.cos(t*25),.72,violet[2],false);
      debris(gripX,gripY,8,(t*3)%1,violet,seed,6,6);
    } else if(talent==='DEVOUR') {
      const snap=clamp(t*2.6);
      const jaw=x+Math.sign(toX-x)*8, throat=y-15;
      const mouthX=mix(toX,jaw,ease(snap)),mouthY=mix(toY-9,throat,ease(snap));
      if(snap<1) for(const d of [-1,1]){
        const py=mouthY+d*(11-9*snap);
        line(mouthX-7,py,mouthX+7,py,green[1],3);
        for(let i=-1;i<=1;i++) line(mouthX+5*i,py,mouthX+5*i+1,py-d*4,green[3]);
      }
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
    } else if(cast && talent==='LASER_BLADE') {
      chargeBlade(fx,t);
    } else if(cast) {
      const q=ease(t);
      if(talent==='ENGINEER') {
        const span=5+7*q;
        ellipse(x,y,span,.48,blue[2],false);
        for(const d of [-1,1]) {
          line(x+d*span,y,x+d*span,y-15*q,blue[1]);
          line(x+d*span,y-15*q,x+d*span*.56,y-15*q,blue[3]);
        }
        line(x-span,y-14*t,x+span,y-14*t,blue[2]);
      } else if(talent==='EXOSUIT') {
        for(const d of [-1,1]) {
          const px=x+d*(20-8*q);
          for(let i=0;i<3;i++) line(px,y-9-i*5,px+d*4,y-12-i*5,i===1?gold[3]:gold[2],2);
          dot(px,y-26,3,blue[3]);
        }
      } else {
        for(let i=0;i<3;i++) {
          const phase=(t+i/3)%1;
          ellipse(x,y-5-17*phase,6+11*phase,.41,i===0?blue[2]:violet[2],false);
        }
        debris(x,y-9,15,t,violet,seed,6,14);
      }
    }
    ctx.restore();
    return true;
  }

  return {drawEffect,fields,unitStatus};
}
