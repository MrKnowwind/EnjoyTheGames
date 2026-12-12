const PI=Math.PI, TAU=2*PI;
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>1-(1-clamp(n))**3;
const mix=(a,b,t)=>a+(b-a)*t;
const cycle=18;
const fireColors=[[78,28,53],[154,43,57],[224,73,53],[255,136,60],[255,194,82],[255,232,143],[255,248,204]];

// Bake low-resolution frames once. Distinct flame tongues curl and overlap as they rise.
function bakeFlames() {
  return Array.from({length:cycle},(_,index)=>{
    const width=38,height=56;
    const canvas=Object.assign(document.createElement('canvas'),{width,height});
    const ctx=canvas.getContext('2d');
    const frame=ctx.createImageData(width,height);
    const phase=index*TAU/cycle;
    const tongues=[
      [-.07,.996,.53,.10],[-.53,.66,.32,2.1],[.52,.80,.34,4.7],
      [-.76,.38,.26,3.4],[.72,.40,.30,5.0],[.13,.62,.48,1.8],
    ];
    for(let y=0;y<height;y++) {
      const lift=(height-y-.5)/height;
      const bands=tongues.map(([origin,length,spread,twist])=>{
        const h=length*(.92+.08*Math.sin(phase+twist));
        const u=lift/h;
        const center=origin*(1-u*.30)+u*(.17*Math.sin(phase+twist+u*6.6)+.10*Math.cos(twist-u*4));
        const radius=spread*Math.max(0,1-u)**.67*(.84+.23*Math.sin(u*PI)+.12*Math.cos(u*10+phase+twist));
        return [u,center,radius];
      });
      for(let x=0;x<width;x++) {
        const n=(x+.5-width*.5)/(width*.5);
        const jitter=Math.sin(x*1.71+y*2.1+phase)*.033+Math.cos(x*.83-y*.54-phase*2)*.042;
        let heat=0;
        for(const [u,center,radius] of bands) if(radius>.015) {
          const depth=1-Math.abs(n-center+jitter)/radius;
          heat=Math.max(heat,depth*(1-.47*u));
        }
        if(heat<.07) continue;
        const color=fireColors[Math.min(6,Math.floor(heat*7.8))];
        const i=(y*width+x)*4;
        frame.data.set(color,i);
        frame.data[i+3]=heat<.20?180:heat<.32?223:255;
      }
    }
    ctx.putImageData(frame,0,0);
    return canvas;
  });
}

export function makeSolarEffects(ctx,reduced) {
  let flames;
  const frameIndex=phase=>((Math.floor(phase*cycle)%cycle)+cycle)%cycle;
  function flame(x,y,width,height,phase) {
    flames??=bakeFlames();
    const index=reduced()?5:frameIndex(phase);
    ctx.drawImage(flames[index],Math.round(x-width/2),Math.round(y-height),Math.max(1,Math.round(width)),Math.max(1,Math.round(height)));
  }
  function arc(x,y,rx,ry,tone,size,start=0,end=TAU) {
    ctx.beginPath(); ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,start,end);
    ctx.strokeStyle=tone;ctx.lineWidth=size;ctx.stroke();
  }
  function heatPool(x,y,radius,strength) {
    ctx.save();ctx.translate(x,y);ctx.scale(1,.73);
    const gradient=ctx.createRadialGradient(0,0,1,0,0,radius);
    gradient.addColorStop(0,`rgba(247,114,45,${strength})`);
    gradient.addColorStop(.58,`rgba(161,49,57,${strength*.71})`);
    gradient.addColorStop(1,'#70244700');
    ctx.fillStyle=gradient;ctx.fillRect(-radius,-radius,radius*2,radius*2);
    ctx.restore();
  }
  function crown(x,y,r,phase,opacity=1) {
    ctx.save();ctx.globalAlpha*=opacity;
    const angle=reduced()?0:phase;
    arc(x,y,r,r*.73,'#a64764',2.6);
    arc(x,y,r,r*.73,'#ffbe75',1.05);
    arc(x,y,r*.83,r*.61,'#d87765',.8);
    for(let i=0;i<6;i++) {
      const a=i*TAU/6+angle;
      arc(x,y,r*.92,r*.67,'#ffe4a8',1.55,a,a+.25);
      square(x+Math.cos(a)*(r-3),y+Math.sin(a)*(r*.73-2),1.6,1.5,'#f7a06d');
    }
    ctx.restore();
  }
  function square(x,y,w,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
  }
  function sparks(x,y,t,range,seed,count) {
    if(reduced()) return;
    ctx.save();
    ctx.globalAlpha*=1-t*.9;
    for(let i=0;i<count;i++) {
      const a=seed+i*2.4, distance=range*(.35+.65*Math.abs(Math.sin(i+seed)))*ease(t);
      const px=x+Math.cos(a)*distance, py=y+Math.sin(a)*distance*.62-t*(9+i%4*4);
      square(px,py,i%3===0?2:1,1+i%2*2,i%4===0?'#ffecae':i%2?'#ed7759':'#ffb86d');
    }
    ctx.restore();
  }

  function projectile(fx,t) {
    const {x,y,toX,toY}=fx;
    const path=p=>[mix(x,toX,p),mix(y-21,toY-6,p)-Math.sin(PI*p)*15];
    for(let i=4;i>0;i--) {
      const [px,py]=path(Math.max(0,t-i*.075));
      ctx.globalAlpha=(.68-i*.095)*Math.min(1,t*15);
      flame(px,py+4,17-i*2.5,18-i*2.5,t+i*.14);
    }
    const [px,py]=path(t);
    ctx.globalAlpha=1;
    flame(px,py+6,24,26,t*.8);
    ctx.fillStyle='#ffbf69';ctx.beginPath();ctx.arc(Math.round(px),Math.round(py),5.1,0,TAU);ctx.fill();
    ctx.fillStyle='#fff0a4';ctx.beginPath();ctx.arc(Math.round(px)-.8,Math.round(py)-.8,3.55,0,TAU);ctx.fill();
    arc(px,py,6.3,5.2,'#f88b58',1.15,t*4,t*4+4);
  }

  const handled=new Set(['WILDFIRE','SOLAR_FIREBALL','PYRE']);
  function drawEffect(fx,back) {
    const {talent,kind,x,y,toX,toY,radius,seed,value,age,duration}=fx;
    if(!handled.has(talent) || !['GROUND_IMPACT','SIGNATURE','RUNE','BOSS_SKILL','REBIRTH'].includes(kind)) return false;
    const t=clamp(age/duration), p=ease(t);
    ctx.save();
    ctx.globalAlpha=1-p*.8;
    if(kind==='RUNE') {
      if(!back) projectile(fx,t);
    } else if(kind==='BOSS_SKILL') {
      if(back) {
        const px=talent==='PYRE'?toX:x,py=talent==='PYRE'?toY:y;
        crown(px,py,17+p*8,age,1);
      } else {
        const cy=y-21-9*p;
        if(talent==='PYRE') {
          for(const d of [-1,1]) flame(x+d*14,cy+8,10,9+12*t,age+d*.22+1);
        } else {
          arc(x,cy,7+5*t,7+5*t,'#ffc067',1.6);
          for(let i=0;i<8;i++) {
            const a=i*TAU/8+(reduced()?0:age);
            square(x+Math.cos(a)*15-1,cy+Math.sin(a)*15-1,2,2,'#ffda8e');
          }
        }
      }
    } else {
      const seal=talent==='PYRE', birth=kind==='REBIRTH', fireball=talent==='SOLAR_FIREBALL';
      const px=seal?toX:x,py=seal?toY:y;
      const r=radius||(birth?37:16);
      if(back) {
        heatPool(px,py,r*1.22,.62);
        crown(px,py,r*(.59+.41*p),age*2,birth?.9:.68);
      } else {
        const build=reduced()?1:ease(t/.19);
        const height=(birth?64:fireball?25:seal?38:value===0?57:43)*build*(1-.42*t);
        const width=birth?53:fireball?31:seal?40:value===0?33:27;
        flame(px,py+1,width,height,age*1.35+seed);
        if(birth||seal) for(const d of [-1,1]) {
          flame(px+d*r*.46,py+3,width*.48,height*.51,age*1.6+seed+d*.3);
        }
        if(fireball) arc(px,py,r*p,r*.73*p,'#ffc567',1.6);
        if(birth) {
          const cy=py-height*.78;
          ctx.beginPath();ctx.arc(px,cy,12*build,0,TAU);
          ctx.fillStyle='#301931';ctx.fill();
          arc(px,cy,12*build,12*build,'#ffbd60',2.2);
          arc(px,cy,14*build,14*build,'#fff2cb',1.2,0,PI*.77);
        } else if(seal) {
          for(let i=0;i<5;i++){
            const a=i*TAU/5+(reduced()?0:t);
            flame(px+Math.cos(a)*r*.71,py+Math.sin(a)*r*.51,9,12*build,age+i*.17);
          }
        } else if(!fireball) {
          for(const d of [-1,1]) {
            const h=height*.72;
            arc(px,py-h*.48,9,h*.44,'#ffd782',1.3,d<0?PI:0,d<0?PI*1.85:PI*.85);
          }
        }
        sparks(px,py-height*.24,t,r*1.03,seed,birth?19:9);
      }
    }
    ctx.restore();
    return true;
  }

  const groundFire=Array.from({length:68},(_,i)=>({
    x:8+(i%11)*29+12*Math.sin(i*7.71),
    y:56+Math.floor(i/11)*15+7.5*Math.cos(i*9.59),
    phase:(i*.618)%1,
    size:i%9===0?17+(i*5)%8:i%3===0?11+(i*7)%6:4+(i*7)%7,
  }));
  const sealPatches=Array.from({length:16},(_,i)=>({
    angle:i*2.39996, circle:Math.sqrt((i+.4)/16)*.88,
    phase:(i*.618)%1, size:5+(i*13)%11,
  }));
  function drawZone(zone,time) {
    const whole=zone.talent==='SOLAR_WILDFIRE';
    if(!whole&&zone.talent!=='PYRE') return false;
    const fade=clamp(zone.life/.72)*clamp((zone.duration-zone.life+.13)/.37);
    const clock=reduced()?0:time;
    const x=zone.x,y=38+zone.y*.73;
    ctx.save();ctx.globalAlpha=.74*fade;
    if(whole) {
      const tint=ctx.createLinearGradient(0,48,0,156);
      tint.addColorStop(0,'#701d3800');tint.addColorStop(.35,'#891c393b');tint.addColorStop(1,'#e15c4349');
      ctx.fillStyle=tint;ctx.fillRect(0,48,320,108);
    } else {
      heatPool(x,y,zone.radius,.53);
      crown(x,y,zone.radius*.99,clock*.23,.89);
    }
    for(const spot of (whole?groundFire:sealPatches)) {
      const px=whole?spot.x:x+Math.cos(spot.angle)*spot.circle*zone.radius;
      const py=whole?spot.y:y+Math.sin(spot.angle)*spot.circle*zone.radius*.73;
      const drift=clock*.85+spot.phase;
      const scale=(.66+.34*Math.sin(drift*TAU)**2)*(whole?1:.78);
      const h=spot.size*scale;
      if(whole) {
        ctx.globalAlpha=fade*(spot.size>14?.75:spot.size>8?.67:.53);
        if(spot.size>14) flame(px-6,py+2,12,h*.43,drift+.24);
      }
      flame(px,py,8+spot.size*.76,h,drift);
      if(!reduced()&&spot.size%3===0) {
        square(px+Math.cos(drift*TAU)*3,py-h-((drift%1)*9),1.4,1.3,'#ffd08a');
      }
    }
    ctx.restore();
    return true;
  }

  return {drawEffect,drawZone};
}
