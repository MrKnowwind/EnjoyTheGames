import {floorY} from './combat-effects.mjs?v=ground-fields';

const TAU=Math.PI*2;
const clamp=value=>Math.max(0,Math.min(1,value));
const mix=(from,to,t)=>from+(to-from)*t;
const frost='#a4f3ff', amber='#ffd09a', ash='#b48a61', white='#fff2cf';
const wind='#c8c5ff', lilac='#926bdb', blood='#fd658e';
export const reserveTalents=new Set(['SPIDER','MORTAR','SHREDDER','GOLEM','STORM','BLOOD_SWORD']);
const cues=new Set(['SPIDER_ARM','SPIDER_BLAST','MORTAR_AIM','MORTAR_SHELL','MORTAR_BURST','SHREDDER_VOLLEY',
  'BOULDER_THROW','BOULDER_HIT','TORNADO','STORM_BOLT','WIND_FIELD','WIND_PULL','BLOOD_STEP','BLOOD_CUT','BLOOD_SLASH','BLOOD_EDGE']);
export const reserveCue=(kind,talent)=>cues.has(kind)||kind==='CAST'&&reserveTalents.has(talent)||
  kind==='BLOCK'&&talent==='BLOOD_SWORD';

export function makeReserveEffects(ctx,reduced) {
  const box=(x,y,w,h,fill)=>{
    ctx.fillStyle=fill;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  };
  function line(points,color,width=1) {
    ctx.beginPath();
    for (const [i,[x,y]] of points.entries()) i?ctx.lineTo(x,y):ctx.moveTo(x,y);
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke();
  }
  function arc(x,y,rx,ry,color,a=0,b=TAU,width=1) {
    ctx.beginPath();
    ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,a,b);
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke();
  }
  function dirt(x,y,r,p,seed,tone,count=15) {
    for (let index=0;index<count;index++) {
      const phase=index*2.4+seed;
      const reach=(.22+(index%7)*.102)*r*(.3+p*.8);
      const height=Math.sin(p*Math.PI)*(4+index%5*4);
      box(x+Math.cos(phase)*reach,y+Math.sin(phase)*reach*.72-height,1+index%3,index%4===0?2:1,
        index%4===0?white:index%3===0?ash:tone);
    }
  }
  function reticle(x,y,r,progress,ink) {
    const a=progress*2.8;
    const row=r*.73;
    ctx.setLineDash([3,3]);
    arc(x,y,r,row,ink,a,TAU+a,.65);
    ctx.setLineDash([]);
    for (let i=0;i<4;i++) {
      const angle=a+i*Math.PI/2;
      const px=Math.cos(angle), py=Math.sin(angle)*.73;
      line([[x+px*(r-4),y+py*(r-4)],[x+px*(r+3),y+py*(r+3)]],ink,1.1);
    }
  }
  function warning(area) {
    if (!['SPIDER','MORTAR','GOLEM','STORM'].includes(area.talent)) return false;
    const y=floorY(area.toY);
    const ink=area.talent==='STORM'?wind:area.talent==='MORTAR'?frost:amber;
    ctx.save();
    ctx.globalAlpha=.63;
    reticle(area.toX,y,area.radius,area.progress,ink);
    ctx.beginPath();
    ctx.moveTo(area.toX,y);
    ctx.ellipse(area.toX,y,area.radius,area.radius*.73,0,-Math.PI/2,-Math.PI/2+TAU*area.progress);
    ctx.closePath();
    ctx.globalAlpha=.10;
    ctx.fillStyle=ink;
    ctx.fill();
    ctx.restore();
    return true;
  }
  function shell(fx,p,rock) {
    const direction=Math.sign(fx.toX-fx.x)||1;
    const x=mix(fx.x+direction*(rock?5:9),fx.toX,p), ground=mix(fx.y,fx.toY,p);
    const y=ground-(rock?17:19)*(1-p)-Math.sin(Math.PI*p)*(rock?30:48);
    if (rock) {
      ctx.save();
      ctx.translate(x,y);
      if (!reduced()) ctx.rotate(p*5);
      box(-5,-4,10,8,'#493441');
      box(-4,-5,7,8,'#9c7659');
      box(-4,-4,6,2,'#d8ab7a');
      box(-5,-2,3,3,'#6c5660');
      box(0,-2,3,1,'#e7c594');
      ctx.restore();
    } else {
      line([[x-(fx.toX-fx.x)*.055,y+2],[x,y]],amber,1.4);
      box(x-1,y-1,3,2,white);
    }
    ctx.globalAlpha*=.5;
    box(x-2,ground,4,1,'#100e1c');
  }
  function bloodCut(fx,back) {
    const {x,y,toX,toY,age,duration,radius:r,seed,value}=fx;
    const still=reduced();
    const p=clamp(age/duration);
    const impact=fx.kind==='BLOOD_SLASH';
    const weak=impact?value>=3:r<21;
    const stroke=value%3;
    if (!impact && (back || still || age>=.13)) return true;
    ctx.save();
    if (!impact) {
      const swing=clamp(age/.13), facing=Math.sign(x-toX)||value||1;
      ctx.globalAlpha=(1-swing)**.62*(weak?.58:1);
      ctx.translate(toX,toY-10);
      ctx.scale(facing,1);
      ctx.rotate(-.37);
      arc(4,1,19,8,blood,2.85,5.62,3.1*(1-swing)+.8);
      arc(4,0,18,7,white,3.2,5.5,1.1);
    } else if (back) {
      ctx.globalAlpha=(stroke===2?.65:.28)*(1-p)**1.5*(weak?.58:1);
      arc(x,y,r*(.82+.18*p),r*.73,'#c94874',2.7,5.97,stroke===2?1.6:.75);
    } else {
      const final=stroke===2;
      const open=still?1:Math.min(1,.55+p*5);
      ctx.translate(x,y-6);
      ctx.rotate([-.72,.48,-.19][stroke]??0);
      ctx.globalAlpha=(still?.72:1)*Math.min(1,(1-p)*1.45)*(weak?.62:1);
      const length=r*(final?1.18:.93)*open;
      const crack=[[-length,1],[-length*.44,1],[-length*.14,-1],[0,1],
        [length*.22,-2],[length*.56,-1],[length,0]];
      line(crack,'#531e43',(final?5.8:3.7)*(1-p)+1);
      line(crack,stroke===1?'#f1a0d9':blood,(final?2.7:1.5)*(1-p)+.65);
      if (p<.43) line(crack.slice(1,-1),white,final?1.6:.9);
      if (!still) {
        ctx.globalAlpha*=.62;
        dirt(0,0,r,p,seed,blood,final?11:5);
      }
    }
    ctx.restore();
    return true;
  }
  function draw(fx,back) {
    if (!reserveCue(fx.kind,fx.talent)) return false;
    if (fx.kind==='BLOOD_CUT'||fx.kind==='BLOOD_SLASH') return bloodCut(fx,back);
    const p=clamp(fx.age/fx.duration);
    const {x,y,toX,toY,kind,seed,value}=fx;
    const r=fx.radius||20;
    const aimTime=value===1?.19:.62;
    ctx.save();
    if (back) {
      ctx.globalAlpha=(1-p)*.58;
      if (['SPIDER_BLAST','MORTAR_BURST','BOULDER_HIT','STORM_BOLT'].includes(kind)) {
        arc(x,y,r*(.4+.64*p),r*.73*(.4+.64*p),kind==='STORM_BOLT'?wind:amber);
        arc(x,y,r*p,r*.73*p,white);
      }
      if (kind==='MORTAR_AIM' && fx.age>=aimTime) {
        ctx.globalAlpha=.56*Math.min(1,(1-p)*5);
        reticle(toX,toY,r,fx.age*.4,frost);
      }
      if (kind==='WIND_FIELD') {
        ctx.globalAlpha=.60*Math.min(1,(1-p)*6);
        arc(x,y,r,r*.73,lilac);
        for (let i=0;i<4;i++) {
          const radius=r*(.34+i*.18), start=fx.age*(reduced()?0:2.4)+i*1.58;
          arc(x,y,radius,radius*.73,i%2?wind:frost,start,start+1.37,.83);
        }
      }
      ctx.restore();
      return true;
    }
    ctx.globalAlpha=Math.min(1,(1-p)*2.6);
    if (kind==='MORTAR_AIM') {
      const progress=clamp(fx.age/aimTime);
      const px=mix(x,toX,progress), py=mix(y,toY,progress);
      if (progress<1) {
        ctx.setLineDash([2,3]);
        line([[x,y],[px,py]],frost,.72);
        ctx.setLineDash([]);
        reticle(px,py,8+progress*10,progress,frost);
        box(px-2,py,5,1,white); box(px,py-2,1,5,white);
      }
    } else if (kind==='MORTAR_SHELL' || kind==='BOULDER_THROW') {
      shell(fx,p,kind==='BOULDER_THROW');
    } else if (['SPIDER_BLAST','MORTAR_BURST','BOULDER_HIT'].includes(kind)) {
      if (!reduced() || p<.4) dirt(x,y,r,p,seed,kind==='BOULDER_HIT'?ash:amber);
      const bloom=r*(.11+.40*Math.sin(.76*Math.PI*p));
      if (p<.5) {
        ctx.globalAlpha*=.90*(1-p*1.5);
        arc(x,y,bloom,bloom*.55,amber,0,TAU,2.8);
        box(x-3,y-3,6,3,white); box(x-1,y-5,2,7,white);
      }
    } else if (kind==='SHREDDER_VOLLEY') {
      const angle=Math.atan2((toY-y)/.73,toX-x);
      for (let i=0;i<11;i++) {
        const bearing=angle+(i/10-.5)*1.10;
        const distance=r*(.35+(i*7%11)*.054)*Math.min(1,p*2.25+.10);
        const dx=Math.cos(bearing), dy=Math.sin(bearing)*.73;
        const spread=Math.max(0,distance-5-i%5*1.4);
        line([[x+dx*spread,y-15+dy*spread],[x+dx*distance,y-15+dy*distance]],i%3===0?frost:amber,i%3===0?.7:1);
      }
      if (p<.37) {
        const dx=Math.cos(angle)*9, dy=Math.sin(angle)*6;
        box(x+dx-3,y+dy-16,7,3,amber); box(x+dx-1,y+dy-18,3,7,white);
      }
    } else if (kind==='TORNADO') {
      const px=mix(x,toX,p), py=mix(y,toY,p);
      for (let i=0;i<8;i++) {
        const width=3+i*1.18, spin=fx.age*(reduced()?0:12)+i*.89;
        arc(px,py-i*2.7,width,1.6+i*.23,i%2?wind:lilac,spin,spin+4.6,i%3===0?1.45:.85);
      }
      dirt(px,py,11,p,seed,wind,7);
    } else if (kind==='STORM_BOLT') {
      const path=[[x+8,y-64],[x-4,y-48],[x+3,y-33],[x-6,y-20],[x+2,y-11],[x,y]];
      if (p<.60) {
        line(path,lilac,4);
        line(path,wind,1.7);
        line([[x+3,y-33],[x+14,y-22],[x+11,y-17]],wind,.8);
      }
      dirt(x,y,r,p,seed,wind,9);
    } else if (kind==='WIND_PULL') {
      for (let i=0;i<7;i++) {
        const angle=i*TAU/7+value*.62+p*.72, radius=r*(1-p*.88);
        const px=x+Math.cos(angle)*radius, py=y+Math.sin(angle)*radius*.73;
        line([[px,py],[mix(px,x,.21),mix(py,y,.21)-2]],wind,.9);
      }
    } else if (kind==='BLOOD_STEP') {
      const px=mix(x,toX,fx.traveled??0), py=mix(y,toY,fx.traveled??0);
      ctx.globalAlpha=.69*(1-p);
      line([[x,y-9],[px,py-9]],'#92284c',3.6);
      line([[x,y-9],[px,py-9]],blood,1.3);
      line([[mix(x,px,.28),mix(y,py,.28)-14],[px,py-14]],'#fba5b9',.9);
    } else if (kind==='BLOOD_EDGE'||kind==='BLOCK'&&fx.talent==='BLOOD_SWORD') {
      const angle=Math.atan2(toY-y,toX-x);
      ctx.translate(x+Math.cos(angle)*7,y-10+Math.sin(angle)*4);
      ctx.rotate(angle);
      ctx.globalAlpha=(1-p)**.8;
      arc(0,0,15+3*p,9, '#852841',-1.22,1.20,5*(1-p)+1);
      arc(0,0,15+3*p,8.8,blood,-1.19,1.17,2.8*(1-p)+.6);
      arc(0,0,16+3*p,8.4,'#ffc3c3',-.81,.81,1);
    } else if (kind==='CAST'&&fx.talent==='SHREDDER') {
      const radius=8+10*p;
      arc(x,y-12,radius,radius*.63,amber,0,TAU,1);
      arc(x,y-12,radius-3,radius*.42,frost,p*TAU,p*TAU+4,1);
    } else if (kind==='SPIDER_ARM') {
      box(x-2,y-8,4,2,Math.floor(p*(8+9*p))%2?'#ff975b':'#ffe8a5');
    }
    ctx.restore();
    return true;
  }
  function unitStatus(unit,x,y,size,time) {
    if (unit.stunned) {
      for (let i=0;i<3;i++) {
        const phase=i*TAU/3+(reduced()?0:time*7);
        const px=x+Math.cos(phase)*7, py=y-size*.54-3+Math.sin(phase)*2;
        box(px,py,2,1,amber); box(px+.5,py-1,1,3,white);
      }
    }
    if (unit.recruitPose==='SHEATHE') {
      box(x+unit.facing*4-2,y-8,5,1,blood);
      box(x+unit.facing*4,y-10,1,5,white);
    }
    if (unit.mortarScout) {
      const {x:aimX,y:aimY,sight}=unit.mortarScout;
      reticle(aimX,floorY(aimY),sight*.54,reduced()?0:time*1.5,frost);
    }
  }
  function bloodMist(unit,x,y,size,time) {
    if (!unit.bloodStacks) return;
    const charge=unit.bloodStacks/10;
    const full=charge===1;
    ctx.save();
    for (let index=0;index<(full?5:3);index++) {
      const clock=reduced()?index*.24:(time*.42+unit.id*.37+index*.31)%1;
      const angle=index*2.38+clock*1.9;
      const px=x+Math.cos(angle)*size*(.22+charge*.18);
      const py=y-size*(.16+clock*.54);
      const radius=size*(.16+charge*.23+clock*.12);
      const mist=ctx.createRadialGradient(px,py,0,px,py,radius);
      mist.addColorStop(0,full?'#df224eaa':'#bd395d95');
      mist.addColorStop(.55,'#ad24475e');
      mist.addColorStop(1,'#841f4400');
      ctx.fillStyle=mist;
      ctx.globalAlpha=(.21+charge*.66)*Math.sin(Math.PI*clock)**.50;
      ctx.fillRect(px-radius,py-radius,radius*2,radius*2);
      if (full && !reduced()) box(px,py-radius*.38,1.25,1.25,'#ffa0a5');
    }
    ctx.restore();
  }
  return {draw,warning,unitStatus,bloodMist};
}
