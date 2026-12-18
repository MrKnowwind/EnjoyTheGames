import {discharge} from './discharge.mjs?v=arcs';
import {floorY} from './combat-effects.mjs?v=1.2.4';

const TAU=Math.PI*2;
const clamp=value=>Math.max(0,Math.min(1,value));
const mix=(from,to,t)=>from+(to-from)*t;
const frost='#a4f3ff', amber='#ffd09a', ash='#b48a61', white='#fff2cf';
const wind='#c8c5ff', lilac='#926bdb', blood='#fd658e';
const counterSweeps=[
  {angle:-.69,direction:1,span:1.12,bend:.36,width:6.3,red:'#fa4e70',edge:'#fff1db'},
  {angle:.57,direction:-1,span:1.09,bend:.28,width:5.9,red:'#e63e76',edge:'#ffdaea'},
  {angle:-.13,direction:1,span:1.34,bend:.43,width:9.8,red:'#ff4161',edge:'#fff5df'},
];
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
    const a=reduced()?0:progress*2.8;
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
      const dx=fx.toX-fx.x-direction*9,dy=fx.toY-fx.y+19-48*Math.PI*Math.cos(Math.PI*p);
      ctx.save();
      ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));
      box(-14,-1,11,2,'#ff9d586e');
      box(-9,-1,6,2,amber);
      box(-4,-2,7,4,'#263553');
      box(-3,-1,6,2,frost);
      box(2,-1,2,2,white);
      ctx.restore();
    }
    ctx.globalAlpha*=.5;
    box(x-2,ground,4,1,'#100e1c');
  }
  function swordArc(length,bow,width,start,end,red,edge) {
    const profile=Array.from({length:13},(_,i)=>{
      const fraction=i/12;
      const t=mix(start,end,fraction);
      const thickness=Math.sin(Math.PI*fraction)**1.35*(.54+.70*fraction);
      return {x:t*length,y:-bow*(1-t*t),thickness};
    });
    function ribbon(depth,tone) {
      ctx.beginPath();
      ctx.moveTo(profile[0].x,profile[0].y);
      for (const {x,y} of profile) ctx.lineTo(x,y);
      for (let i=profile.length-1;i>=0;i--) {
        const {x,y,thickness}=profile[i];
        ctx.lineTo(x,y+depth*thickness);
      }
      ctx.closePath();
      ctx.fillStyle=tone;
      ctx.fill();
    }
    ribbon(width,red);
    ribbon(width*.30,edge);
  }
  function bloodCut(fx,back) {
    const {x,y,toX,toY,age,duration,radius,seed,value}=fx;
    const still=reduced();
    const impact=fx.kind==='BLOOD_SLASH';
    if (back || !impact && age>=.14) return true;
    const weak=impact?value>=3:radius<21;
    const stroke=impact?value%3:0;
    const final=stroke===2;
    const {angle,direction,span,bend,width,red,edge}=counterSweeps[stroke];
    const p=clamp(age/(impact?duration*(weak?.77:1):.14));
    const opacity=(1-p)**1.34*(weak?.71:1)*(still?.78:1);
    const end=still?1:mix(.13,1,clamp(age/.054));
    const start=still?-1:mix(-1,-.40,clamp((p-.35)/.65));
    const length=(impact?radius*span:15)*(weak?.85:1);
    const bow=(impact?radius*bend:7)*(weak?.68:1);
    const height=(impact?width:4.5)*(1-p*.65)*(weak?.56:1);
    ctx.save();
    ctx.translate(impact?x:toX+(Math.sign(x-toX)||value||1)*5,impact?y-(final?9:12):toY-12);
    if (impact) {
      ctx.rotate(angle);
      ctx.scale(direction,1);
    } else {
      ctx.scale(Math.sign(x-toX)||value||1,1);
      ctx.rotate(-.31);
    }
    if (impact && !weak && !still) {
      ctx.save();
      ctx.translate(-1.5,final?4.6:3);
      ctx.globalAlpha=opacity*(final?.56:.39);
      swordArc(length*1.04,bow*.88,height*1.16,start,end,'#6d183e','#df3e66');
      ctx.restore();
    }
    ctx.globalAlpha=opacity;
    swordArc(length,bow,height,start,end,weak?'#b45b70':red,weak?'#ecc1c6':edge);
    if (impact && !weak && !still) {
      ctx.globalAlpha=opacity*.81;
      for (let i=0;i<(final?7:4);i++) {
        const t=-.55+i*(final?.21:.36);
        if (t>end) continue;
        const drift=(.45+(i+Math.floor(seed))%4*.22)*p;
        const px=length*(t+drift*.74);
        const py=-bow*(1-t*t)+height*.45+drift*(i%2===0?8:-6);
        box(px,py,i%3===0?3:2,1,i%2===0?edge:red);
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
      if(kind==='BOULDER_HIT') {
        for(let i=0;i<5;i++) {
          const a=seed+i*TAU/5, dx=Math.cos(a)*r,dy=Math.sin(a)*r*.73;
          const q=1-(1-p)**3;
          line([[x,y],[x+dx*.51*q+dy*.12,y+dy*.51*q],[x+dx*q,y+dy*q]],'#543d38',2);
          box(x+dx*q,y+dy*q-8*Math.sin(Math.PI*p),4,3,ash);
        }
      } else if(kind==='SPIDER_BLAST') {
        for(let i=0;i<6;i++) {
          const a=i*TAU/6+seed,dx=Math.cos(a)*r,dy=Math.sin(a)*r*.73;
          line([[x+dx*p*.5,y+dy*p*.5],[x+dx*p,y+dy*p]],i%2?white:'#ff6246',1.6);
        }
      } else {
        for(let i=-1;i<=1;i++) {
          const lift=r*(1-Math.abs(i)*.38)*Math.sin(Math.PI*p);
          box(x+i*r*.26-2,y-lift,4,5,'#fc883e');
          box(x+i*r*.26-1,y-lift,2,3,white);
        }
      }
      const bloom=r*(.11+.40*Math.sin(.76*Math.PI*p));
      if (p<.5) {
        ctx.globalAlpha*=.90*(1-p*1.5);
        arc(x,y,bloom,bloom*.55,amber,0,TAU,2.8);
        box(x-3,y-3,6,3,white); box(x-1,y-5,2,7,white);
      }
    } else if (kind==='SHREDDER_VOLLEY') {
      const angle=Math.atan2((toY-y)/.73,toX-x);
      if(p<.54){
        const wave=r*(.1+.51*p);
        arc(x,y-15,wave,wave*.73,'#ffa35396',angle-.55,angle+.55,2.4*(1-p));
        arc(x,y-15,wave*.83,wave*.61,frost,angle-.3,angle+.3);
      }
      for (let i=0;i<11;i++) {
        const bearing=angle+(i/10-.5)*1.10;
        const distance=r*(.35+(i*7%11)*.054)*Math.min(1,p*2.25+.10);
        const dx=Math.cos(bearing), dy=Math.sin(bearing)*.73;
        const spread=Math.max(0,distance-5-i%5*1.4);
        if(i%2===0) box(x+dx*distance-1,y-16+dy*distance,2,2,white);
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
      if(!reduced()) for(let i=0;i<8;i++){
        const q=(p*1.6+i/8)%1;
        const a=q*TAU*2+seed;
        box(px+Math.cos(a)*(4+q*9),py-24*q+Math.sin(a)*2,2,2,i%2?ash:white);
      }
      dirt(px,py,11,p,seed,wind,7);
    } else if (kind==='STORM_BOLT') {
      discharge(ctx,x+Math.sin(seed)*18,y-86,x,y,seed,p/.74,'squall',reduced(),1.12);
      for(let i=0;i<3;i++) {
        const angle=i*TAU/3+(reduced()?0:p*4);
        arc(x,y-3,r*(.5+p),r*(.28+p*.6),wind,angle,angle+1.35,1.25);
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
      if (kind==='BLOOD_EDGE') {
        ctx.rotate(Math.PI/2);
        swordArc(14,9,5*(1-p)+1,-1,reduced()?1:mix(.2,1,clamp(fx.age/.058)),blood,'#ffc3c3');
      } else {
        arc(0,0,15+3*p,9,'#852841',-1.22,1.20,5*(1-p)+1);
        arc(0,0,15+3*p,8.8,blood,-1.19,1.17,2.8*(1-p)+.6);
        arc(0,0,16+3*p,8.4,'#ffc3c3',-.81,.81,1);
        if (p<.43 && !reduced()) {
          ctx.globalAlpha=(1-p/.43)*.93;
          box(10,-1,13,2,'#ffe9b5');
          box(15,-5,3,11,white);
          box(15,-1,3,2,'#fff');
        }
      }
    } else if (kind==='CAST') {
      const spin=reduced()?0:p*TAU;
      if(fx.talent==='GOLEM') {
        // Fragments lift from the ground and gather around the raised stone.
        for(let i=0;i<8;i++) {
          const q=clamp(p*1.55-(i%4)*.14);
          const dx=(i%2?1:-1)*(16+(i%3)*3-12*q);
          const py=y-2-q*(25+i%4*3);
          box(x+dx-2,py,4,3,'#564336');
          box(x+dx-2,py,3,2,i%2?ash:amber);
        }
        arc(x,y,19-8*p,5,ash);
      } else if(fx.talent==='STORM') {
        if(value===1) {
          for(const d of [-1,1]) discharge(ctx,x+d*16,y-29,x,y-16,seed+d,p*.75,'squall',reduced(),.7);
        } else for(let i=0;i<4;i++) {
          const pull=value===2;
          const width=pull?24-12*p-i*2:5+i*3;
          const start=i*1.46+spin*(pull?-1:1);
          arc(x,y-3-i*(pull?2:6),width,width*.38,i%2?frost:wind,start,start+3.8,1.35);
        }
      } else if(fx.talent==='BLOOD_SWORD') {
        const reach=19-10*p;
        for(const d of [-1,1]) {
          const a=d<0?Math.PI:0;
          arc(x,y,reach,reach*.39,blood,a,a+Math.PI*(1-p),1.2);
          line([[x+d*reach,y-2],[x+d*(reach-4),y-7]],'#ffbf9f');
        }
      } else if(fx.talent==='SHREDDER') {
        for(let i=0;i<10;i++) {
          const a=spin+i*TAU/10, c=Math.cos(a), s=Math.sin(a)*.72;
          const d=20-7*p;
          line([[x+c*d,y-12+s*d],[x+c*(d+4),y-12+s*(d+4)]],i%2?amber:frost,1.6);
        }
        arc(x,y-12,11,8,white,-Math.PI/2,p*TAU-Math.PI/2);
      }
    } else if (kind==='SPIDER_ARM') {
      arc(x,y,10,4,'#ff725b',-Math.PI/2,p*TAU-Math.PI/2,1.3);
      box(x-2,y-8,4,2,!reduced() && Math.floor(p*(8+9*p))%2?'#ff975b':'#ffe8a5');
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
  return {draw,unitStatus,bloodMist};
}
