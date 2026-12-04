const PI=Math.PI, TAU=2*PI;
const colors=['#6ed5ff','#d19bff'];
const clamp=n=>Math.min(1,Math.max(0,n));
const mix=(a,b,p)=>a+(b-a)*p;
const ease=n=>1-(1-clamp(n))**3;
const ground=y=>38+y*.73;
const delayed=new Set(['ANCHOR','OVERLOAD','PYRE','BLOOD_MOON','QUAKE']);
const directed=new Set(['SCAN','BULKHEAD','SHROUD','DAWN','MISSILE_SALVO','BULWARK']);
const techniques=new Set(['MATRIX_WAVE','ORBITAL_BOMB','WILDFIRE','TITAN_COMBO','BLOOD_RAM','SOLAR_FIREBALL']);

export function makeThreatEffects(ctx,reduced) {
  function path(points,fill,stroke,width=1,close=false) {
    ctx.beginPath();
    for(const [i,[x,y]] of points.entries()) {
      if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    if(close) ctx.closePath();
    if(fill) { ctx.fillStyle=fill; ctx.fill(); }
    if(stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=width; ctx.stroke(); }
  }
  const line=(x,y,tx,ty,color,width=1)=>path([[x,y],[tx,ty]],null,color,width);
  const gem=(x,y,r,tone)=>path([[x-r,y],[x,y-r*1.4],[x+r,y],[x,y+r*1.4]],tone,null,1,true);

  function ring(x,y,rx,ry,tone,width=1,start=0,end=TAU) {
    ctx.beginPath(); ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,start,end);
    ctx.strokeStyle=tone; ctx.lineWidth=width; ctx.stroke();
  }

  function circleShape(radius,tone,fill,outline) {
    ctx.beginPath(); ctx.arc(0,0,Math.max(.1,radius),0,TAU);
    if(fill) { ctx.fillStyle=tone+fill; ctx.fill(); }
    if(outline) { ctx.strokeStyle=tone+outline; ctx.lineWidth=1.35; ctx.stroke(); }
  }

  function coneShape(radius,angle,tone,fill,outline) {
    ctx.beginPath();
    ctx.moveTo(0,0); ctx.arc(0,0,Math.max(.1,radius),-angle,angle); ctx.closePath();
    if(fill) { ctx.fillStyle=tone+fill; ctx.fill(); }
    if(outline) { ctx.strokeStyle=tone+outline; ctx.lineWidth=1.45; ctx.stroke(); }
  }

  function drawWarning(area,overlap=false) {
    const {shape,x,y,toX,toY,halfAngle,radius,side,progress,talent}=area;
    const color=colors[side]||colors[0];
    const fill=area.quiet||overlap?'26':'46';
    ctx.save();
    if (shape==='LINE'||shape==='FAN') {
      ctx.translate(x,ground(y)); ctx.scale(1,.73);
      const dx=toX-x,dy=toY-y;
      ctx.rotate(Math.atan2(dy,dx));
      if (shape==='LINE') {
        const span=Math.hypot(dx,dy);
        ctx.fillStyle=color+'1d'; ctx.fillRect(0,-radius,span,2*radius);
        ctx.fillStyle=color+fill; ctx.fillRect(0,-radius,span*progress,2*radius);
        ctx.strokeStyle=color+'ed'; ctx.lineWidth=1.5; ctx.strokeRect(0,-radius,span,2*radius);
        for (let i=1;i<5;i++) {
          const pos=span*i/5;
          path([[pos-3,-radius*.30],[pos,radius*.04],[pos-3,radius*.36]],null,color+'b0');
        }
      } else {
        coneShape(radius,halfAngle,color,'24','cf');
        coneShape(radius*progress,halfAngle,color,fill,null);
        if (progress>.12) ring(0,0,radius*progress,radius*progress,color,1.45,-halfAngle,halfAngle);
      }
    } else {
      const travelling=shape==='LEAP';
      const travel=travelling?ease(progress/.79):1;
      const px=travelling?mix(x,toX,travel):toX, py=travelling?mix(y,toY,travel):toY;
      if (travelling && progress<.86) {
        const end=ground(toY);
        ring(toX,end,9,6,color+'a5',1.4);
        gem(toX,end,2.5,color+'bd');
      }
      ctx.translate(px,ground(py)); ctx.scale(1,.73);
      circleShape(radius,color,area.quiet?'14':'22',area.quiet?'8d':'d9');
      const inside=radius*Math.sqrt(clamp(progress));
      circleShape(inside,color,fill,null);
      if(progress>.18&&!area.quiet) circleShape(inside,color,null,'90');
      if(talent==='ORBITAL_BOMB') {
        for(const angle of [0,PI/2,PI,PI*1.5]) {
          const cx=Math.cos(angle),cy=Math.sin(angle);
          line(cx*(radius-5),cy*(radius-5),cx*(radius+3),cy*(radius+3),'#d4f6ff',1.25);
        }
        gem(0,0,2,color);
      }
      if (travelling) {
        for(let i=0;i<4;i++) {
          const a=i*PI/2+PI/4, c=Math.cos(a),s=Math.sin(a);
          const r=radius*.91;
          line(c*r,s*r,c*(r-5),s*(r-5),'#eee1ff',1.6);
        }
        if (progress>.72) {
          const beam=ctx.createLinearGradient(0,-65,0,1);
          beam.addColorStop(0,'#ebdaff00'); beam.addColorStop(1,'#ffeac5a3');
          ctx.fillStyle=beam; ctx.fillRect(-2,-65,4,66);
        }
      }
    }
    ctx.restore();
  }

  function scatter(x,y,amount,range,t,color,seed) {
    if(reduced()) return;
    for(let i=0;i<amount;i++) {
      const a=i*2.39996+seed, r=range*(.42+.58*Math.abs(Math.sin(i*2.15+seed)))*ease(t);
      gem(x+Math.cos(a)*r,y+Math.sin(a)*r*.64-t*8,i%4===0?1.9:1.05,color);
    }
  }

  function decisive(fx,t,back) {
    const {kind,talent,x,y,toX,toY,radius,side,seed}=fx;
    const color=colors[side]||colors[0];
    const p=ease(t);
    if (talent==='DAWN_LEAP') {
      if(kind==='BOSS_SKILL') {
        if (!back && t<.33) {
          const rise=ease(t/.33);
          ctx.globalAlpha*=1-rise;
          for(const d of [-1,1]) line(x+d*(5+8*rise),y-8,x+d*2,y-24-58*rise,'#ffe7b8',2.3);
          ring(x,y,11+15*rise,5+4*rise,color,1.5);
        }
        return;
      }
      if(back) {
        const extent=radius*(.32+.68*p);
        ring(toX,toY,extent,extent*.73,'#fed8a3',2.4);
        ring(toX,toY,extent*.77,extent*.57,color,1.25);
      } else {
        if(t<.37) {
          const h=77*(1-t/.37)**2;
          path([[toX-4,toY-h],[toX+4,toY-h-14],[toX+6,toY-6],[toX,toY+3],[toX-5,toY-5]],
            '#ffde9eaa','#fff3c8',1,true);
        }
        scatter(toX,toY,19,radius,t,color,seed);
        scatter(toX,toY-2,11,radius*.71,t,'#ffe1a4',seed+1);
      }
      return;
    }
    if(talent==='DUSK_SHOT') {
      if(back) return;
      const d=Math.sign(toX-x)||1, sx=x+d*11, sy=y-12;
      const beamEnd=t<.15?ease(t/.15):1;
      const tx=mix(sx,toX,beamEnd),ty=mix(sy,toY-13,beamEnd);
      line(sx,sy,tx,ty,'#174487',7*(1-t)+1);
      line(sx,sy,tx,ty,color,3.4*(1-t)+.75);
      if(t<.54) line(sx,sy,tx,ty,'#edffff',1.5);
      for(let i=1;i<6;i++) {
        const progress=beamEnd*i/6;
        const px=mix(sx,toX,progress),py=mix(sy,toY-13,progress);
        if(t<i*.057+.47) gem(px,py-5*p,1.8,color);
      }
      return;
    }
    if(talent==='GALE'||talent==='EXECUTE') {
      if(back) return;
      ctx.save();
      ctx.translate(x,y-5); ctx.scale(1,.73);
      if(talent==='EXECUTE') ctx.rotate(Math.atan2((toY-y)/.73,toX-x));
      const fan=talent==='EXECUTE';
      const a=fan?-.30*PI:p*2.9, b=fan?.30*PI:a+1.85*PI;
      const extent=radius*(.67+.33*p);
      ring(0,0,extent,extent,fan?'#ffdfa4':'#cabaee',4.2*(1-t)+.7,a,b);
      ring(0,0,extent*.86,extent*.86,'#fff2e6',1.4,a+.08,b-.09);
      if(!fan) ring(0,0,extent*.81,extent*.81,color,1.2,a+2,b);
      ctx.restore();
      if(fan) {
        const a=Math.atan2((toY-y)/.73,toX-x);
        for(const offset of [-.58,0,.58]) {
          const px=x+Math.cos(a+offset)*extent;
          const py=y-5+Math.sin(a+offset)*extent*.73;
          gem(px,py,2.4,'#fff0c4');
        }
      }
      return;
    }
    if (kind==='EVADE' && !back) {
      for(const [px,py,d] of [[x,y,-1],[toX,toY,1]]) {
        for(let i=0;i<4;i++) {
          const w=(11+i*3)*(1-t*.68);
          line(px-d*w,py-i*4-4,px+d*w*.55,py-i*4-4,i%2?'#7bcee1':'#c0f1f0',1.3);
        }
        scatter(px,py-8,6,23,t,'#81d7e0',seed+d);
      }
    }
  }

  function solarPillar(x,y,height,width,phase) {
    const lean=Math.sin(phase*5)*width*.2;
    path([[x-width,y],[x-width*.75,y-height*.55],[x+lean,y-height],[x+width*.72,y-height*.54],[x+width,y]],
      '#71213ae0','#e96355',1.45,true);
    path([[x-width*.59,y],[x-width*.30,y-height*.61],[x+lean,y-height*.89],[x+width*.35,y-height*.62],[x+width*.61,y]],
      '#ff9b5ccd','#ffd77d',1.35,true);
    path([[x-width*.20,y],[x+lean*.45,y-height*.68],[x+width*.20,y]],'#fff4b6',null,1,true);
    line(x-width*.75,y-2,x+width*.75,y-2,'#fff4bb',1.7);
  }

  function technique(fx,t,back) {
    const {kind,talent,x,y,toX,toY,radius,seed,value}=fx;
    const p=ease(t);
    if (kind==='GROUND_IMPACT') {
      if (talent==='MATRIX_WAVE') {
        const r=radius*(.26+.74*p);
        if (back) {
          ring(x,y,r,r*.73,'#1f577c',4.9);
          ring(x,y,r,r*.73,'#79ddff',2.35);
          ring(x,y,r*.88,r*.643,'#cdf9ff',1);
        } else {
          for(let i=0;i<8;i++) {
            const a=i*TAU/8+value*.18;
            const dx=Math.cos(a)*r,dy=Math.sin(a)*r*.73;
            line(x+dx*.93,y+dy*.92,x+dx,y+dy,'#dffcff',1.35);
          }
        }
      } else if (talent==='ORBITAL_BOMB') {
        if (back) {
          ring(x,y,radius*(.47+.53*p),radius*.73*(.47+.53*p),'#87ddff',1.9);
          ring(x,y,radius*p,radius*.73*p,'#e7f8ff',1);
        } else {
          const width=4.6*(1-t)**2+.75;
          if(t<.64) {
            path([[x-8,y-84],[x+3,y-84],[x+width,y],[x-width,y]],'#55bfff9b',null,1,true);
            line(x-2,y-84,x,y,'#e6ffff',width);
          }
          scatter(x,y,9,24,t,'#afecff',seed);
        }
      } else if (talent==='WILDFIRE') {
        if (back) {
          ring(x,y,radius*(.62+.38*p),radius*.60,'#e5766b',1.4);
          return;
        }
        const rise=reduced()?1:ease(t/.24);
        const height=(value===0?55:43)*rise*(1-.31*t);
        solarPillar(x,y-1,height,value===0?9:7,t);
        if (t<.72) {
          const cap=y-height*.85;
          ring(x,cap,6+p*4,4+p*2,'#ffb782',1.35);
          gem(x,cap,2.2,'#fff1bc');
        }
        scatter(x,y-8,7,17,t,'#ffd98a',seed);
      }
      return;
    }
    if (back) return;
    if (kind==='COMBO') {
      const sign=Math.sign(x-toX)||1;
      path([[x-sign*17,y-4],[x+sign*6,y-23],[x+sign*12,y-21],[x+sign*1,y-10]],
        '#82dbffa4','#e5fcff',1.6,true);
      scatter(x,y-11,7,16,t,'#b8efff',seed);
    } else if (kind==='CHARGE_HIT') {
      const d=Math.sign(x-toX)||1;
      for(let i=0;i<3;i++) line(x+d*i*3,y-4-i*5,x+d*(8+i*3)*p,y-18-i*6-p*10,'#f3a6ba',1.6);
      scatter(x,y-10,7,17,t,'#ffd1ce',seed);
    } else if (talent==='BLOOD_RAM' && kind==='SIGNATURE') {
      const dx=toX-x,dy=toY-y;
      for(let i=0;i<5;i++) {
        const v=clamp(p-i*.11),px=x+dx*v,py=y+dy*v;
        line(px-dx*.17,py-dy*.17-8-i,px,py-7-i,'#eb85a7',Math.max(1,2.2-.23*i));
      }
    } else if (talent==='SOLAR_FIREBALL' && kind==='SIGNATURE') {
      ring(x,y,radius*p,radius*.73*p,'#f8aa70',1.8);
      gem(x,y-13,8*(1-t),'#ffd18b');
      scatter(x,y-5,12,radius,t,'#ffe6ae',seed);
    }
  }

  function drawWildfire(zone,time) {
    const fade=clamp(zone.life/.7)*clamp((zone.duration-zone.life+.16)/.40);
    const clock=reduced()?0:time;
    ctx.save();
    ctx.globalAlpha=.78*fade;
    const heat=ctx.createLinearGradient(0,44,0,156);
    heat.addColorStop(0,'#6e2b4800');
    heat.addColorStop(.32,'#9a39353d');
    heat.addColorStop(1,'#cb562652');
    ctx.fillStyle=heat; ctx.fillRect(0,44,320,112);
    for(let row=0;row<4;row++) for(let col=0;col<11;col++) {
      const seed=col*2.13+row*7.13;
      const x=7+col*31+Math.sin(seed*3)*9, y=61+row*28+Math.cos(seed)*8;
      const phase=.52+.48*Math.sin(seed+clock*3.9);
      const height=(7+phase*12)*(1+row*.14), tip=x+Math.sin(seed+phase)*3;
      path([[x-6,y],[x-5,y-4],[x-2,y-height*.63],[x-.5,y-height*.43],[tip,y-height],
        [x+3.5,y-height*.56],[x+6,y-height*.68],[x+5,y-2],[x+2,y+1]],
        '#e46a3dbb','#f39c61a8',.7,true);
      path([[x-2,y],[x-1,y-4],[tip,y-height*.59],[x+2,y-3],[x+3,y]],'#ffc77bb3',null,1,true);
      if(col%3===row%3) gem(x+3,y-height-2,1,'#ffd69e');
    }
    ctx.restore();
  }

  function boss(fx,t,back) {
    const {kind,talent,x,y,toX,toY,side,radius,seed}=fx;
    const p=ease(t), tone=colors[side]||colors[0];
    if(delayed.has(talent)) {
      if(kind!=='SIGNATURE') return;
      if(back) {
        const r=radius*(.28+p*.72);
        ring(toX,toY,r,r*.73,tone,1.9);
        return;
      }
      if(talent==='ANCHOR'||talent==='QUAKE') {
        for(let i=0;i<6;i++) {
          const a=i*TAU/6, dx=Math.cos(a)*radius*p, dy=Math.sin(a)*radius*p*.73;
          path([[toX+dx*.60,toY+dy*.60],[toX+dx,toY+dy],[toX+dx*.90,toY+dy-5]],null,
            talent==='QUAKE'?'#fee2a5':'#b5f2ff',1.7);
        }
      } else if(talent==='BLOOD_MOON') {
        const swirl=radius*(1-.78*p);
        for(const a of [p*2.4,p*2.4+PI]) ring(toX,toY,swirl,swirl*.73,'#f59abd',2.5,a,a+1.46);
        gem(toX,toY-12-7*p,7*(1-t),'#ffd2e9');
      } else {
        const solar=talent==='PYRE';
        for(let i=-2;i<=2;i++) {
          const px=toX+i*radius*.32;
          const py=toY-4+Math.abs(i%2)*6;
          const high=(solar?31:20)*(1-Math.abs(i)*.18)*Math.sin(PI*clamp(t*1.35));
          path([[px-4,py],[px+2,py-high*.56],[px-3,py-high],[px+4,py-high*.43],[px+6,py]],
            (solar?'#ffcc879e':'#82d9fd80'),solar?'#ffdc9e':'#b9edff',1,true);
        }
      }
      scatter(toX,toY,13,radius,t,tone,seed);
      return;
    }
    if (back) return;
    if(talent==='SCAN') {
      const r=18-8*p, q=4;
      for(const d of [-1,1]) for(const k of [-1,1]) {
        const px=x+d*r,py=y-15+k*r*.68;
        path([[px-d*q,py],[px,py],[px,py-k*q]],null,'#b1deff',1.4);
      }
      line(toX,toY-20,x,y-13,tone,1);
    } else if (talent==='SHROUD') {
      for(const d of [-1,1]) {
        path([[x,y-5],[x+d*19*p,y-23],[x+d*14*p,y-34],[x+d*28*p,y-28],[x+d*11*p,y-10]],
          '#573d88ba','#d0a3ff',1.1,true);
      }
    } else if (talent==='BULKHEAD'||talent==='BULWARK') {
      ring(toX,toY-8,10+16*p,4+6*p,tone,1.4);
      for(const d of [-1,1]) {
        const px=toX+d*(12+4*p), py=toY-15+5*p;
        path([[px-d*4,py-5],[px+d*2,py-4],[px+d*4,py],[px+d*2,py+4],[px-d*4,py+5]],
          '#266180', '#b9f2ff',1.1,true);
      }
    } else if(talent==='DAWN') {
      for(const d of [-1,1]) {
        path([[x+d*13*p,y-4],[x+d*8,y-18],[x+d*14,y-32+10*p]],null,'#ffe6a7',1.75);
      }
      gem(x,y-37+15*p,3.8,'#fff0c6');
    } else if(talent==='MISSILE_SALVO') {
      for(const d of [-1,1]) {
        const px=x+d*(15+p*5);
        line(px-d*6,y-17,px,y-22,'#f9bb80',2);
        gem(px,y-23,1.8,'#ffe5b4');
      }
    }
  }

  function drawPerformance(fx,back) {
    const {kind,talent,age,duration}=fx;
    const isDecisive=(kind==='SIGNATURE'&&['DUSK_SHOT','EXECUTE','DAWN_LEAP','GALE'].includes(talent)) ||
      kind==='EVADE' || (kind==='BOSS_SKILL'&&talent==='DAWN_LEAP');
    const isDelayed=delayed.has(talent)&&(kind==='SIGNATURE'||kind==='BOSS_SKILL');
    const isDirected=directed.has(talent)&&kind==='BOSS_SKILL';
    const isTechnique=techniques.has(talent)&&['GROUND_IMPACT','COMBO','CHARGE_HIT','SIGNATURE','BOSS_SKILL'].includes(kind);
    if (!isDecisive&&!isDelayed&&!isDirected&&!isTechnique) return false;
    const t=clamp(age/duration);
    ctx.save();
    ctx.globalAlpha=1-t*.91;
    if(isTechnique) technique(fx,t,back);
    else if(isDecisive) decisive(fx,t,back);
    else boss(fx,t,back);
    ctx.restore();
    return !isDirected;
  }
  return {drawWarning,drawPerformance,drawWildfire};
}
