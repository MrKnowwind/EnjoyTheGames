import {floorY} from './combat-effects.mjs?v=ground-fields';

const TAU=Math.PI*2;
const clamp=value=>Math.max(0,Math.min(1,value));
const mix=(from,to,t)=>from+(to-from)*t;
const frost='#a4f3ff', amber='#ffd09a', ash='#b48a61', white='#fff2cf';
const wind='#c8c5ff', lilac='#926bdb', blood='#fd658e';
export const reserveTalents=new Set(['SPIDER','MORTAR','SHREDDER','GOLEM','STORM','BLOOD_SWORD']);
const cues=new Set(['SPIDER_ARM','SPIDER_BLAST','MORTAR_AIM','MORTAR_SHELL','MORTAR_BURST','SHREDDER_VOLLEY',
  'BOULDER_THROW','BOULDER_HIT','TORNADO','STORM_BOLT','WIND_FIELD','WIND_PULL','BLOOD_STEP','BLOOD_CUT']);
export const reserveCue=(kind,talent)=>cues.has(kind)||kind==='CAST'&&reserveTalents.has(talent);
const bloodRiftDelay=.048;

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
    const p=clamp((age-bloodRiftDelay)/(duration-bloodRiftDelay));
    ctx.save();
    if (back) {
      if (age>=bloodRiftDelay || still) {
        ctx.globalAlpha=.43*(1-p)**1.5;
        arc(x,y,r,r*.73,'#c94874',2.7,5.97,1);
        arc(x,y,r*.75,r*.48,'#ec6798',-.3,1.3,.8);
      }
    } else {
      if (age<.13 && !still) {
        const swing=clamp(age/.13), facing=Math.sign(x-toX)||value||1;
        ctx.save();
        ctx.globalAlpha=(1-swing)**.62;
        ctx.translate(toX,toY-10);
        ctx.scale(facing,1);
        ctx.rotate(-.37);
        arc(4,1,19,8,blood,2.85,5.62,3.1*(1-swing)+.8);
        arc(4,0,18,7,white,3.2,5.5,1.1);
        box(14,-5,3,1,white);
        ctx.restore();
      }
      if (age>=bloodRiftDelay || still) {
        const open=still?1:Math.min(1,.35+p*7);
        ctx.translate(x,y-6);
        ctx.rotate(-.55);
        ctx.globalAlpha=Math.min(1,(1-p)*1.45);
        const length=r*1.15*open;
        const crack=[[-length,1],[-length*.42,0],[-length*.12,-1],[0,1],
          [length*.22,-2],[length*.49,-1],[length,0]];
        line(crack,'#531e43',4.8*(1-p)+1.6);
        line(crack,blood,1.9*(1-p)+.75);
        if (p<.42) line([[-length*.89,0],[-length*.34,-.5],[length*.22,-2],
          [length*.79,-.55]],white,1.15);
        ctx.globalAlpha*=.60;
        arc(0,0,r*open,r*.35,'#f05f9b',.15,2.15,1.0);
        if (!still) dirt(0,0,r,p,seed,blood,8);
      }
    }
    ctx.restore();
    return true;
  }
  function draw(fx,back) {
    if (!reserveCue(fx.kind,fx.talent)) return false;
    if (fx.kind==='BLOOD_CUT') return bloodCut(fx,back);
    const p=clamp(fx.age/fx.duration);
    const {x,y,toX,toY,kind,seed,value}=fx;
    const r=fx.radius||20;
    ctx.save();
    if (back) {
      ctx.globalAlpha=(1-p)*.58;
      if (['SPIDER_BLAST','MORTAR_BURST','BOULDER_HIT','STORM_BOLT'].includes(kind)) {
        arc(x,y,r*(.4+.64*p),r*.73*(.4+.64*p),kind==='STORM_BOLT'?wind:amber);
        arc(x,y,r*p,r*.73*p,white);
      }
      if (kind==='MORTAR_AIM' && fx.age>=.62) {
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
      const progress=clamp(fx.age/.62);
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
      const px=mix(x,toX,Math.min(1,p*2));
      line([[x,y-9],[px,mix(y,toY,p)-12]],blood,1.7);
      line([[x,y-14],[mix(x,toX,.78),mix(y,toY,.78)-17]],'#a4386b',.8);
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
    if (unit.bloodStacks) {
      for (let i=0;i<Math.ceil(unit.bloodStacks/2);i++) box(x-5+i*2.5,y-2,1,1.5,blood);
    }
  }
  return {draw,warning,unitStatus};
}
