const PI=Math.PI, TAU=2*PI;
const colors=['#6ed5ff','#d19bff'];
const clamp=n=>Math.min(1,Math.max(0,n));
const mix=(a,b,p)=>a+(b-a)*p;
const ease=n=>1-(1-clamp(n))**3;
const ground=y=>38+y*.73;
const delayed=new Set(['ANCHOR','OVERLOAD','PYRE','BLOOD_MOON']);
const directed=new Set(['SCAN','BULKHEAD','SHROUD','DAWN','MISSILE_SALVO']);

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
    const {shape,x,y,toX,toY,halfAngle,radius,side,progress}=area;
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
      const px=mix(x,toX,travel), py=mix(y,toY,travel);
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
      const d=Math.sign(toX-x)||1, sx=x+d*12, sy=y-16;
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
      if(talent==='ANCHOR') {
        for(let i=0;i<6;i++) {
          const a=i*TAU/6, dx=Math.cos(a)*radius*p, dy=Math.sin(a)*radius*p*.73;
          path([[toX+dx*.60,toY+dy*.60],[toX+dx,toY+dy],[toX+dx*.90,toY+dy-5]],null,'#b5f2ff',1.7);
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
    } else if (talent==='BULKHEAD') {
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
    if (!isDecisive&&!isDelayed&&!isDirected) return false;
    const t=clamp(age/duration);
    ctx.save();
    ctx.globalAlpha=1-t*.91;
    if(isDecisive) decisive(fx,t,back);
    else boss(fx,t,back);
    ctx.restore();
    return !isDirected;
  }
  return {drawWarning,drawPerformance};
}
