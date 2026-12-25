import {discharge} from './discharge.mjs?v=arcs';
const PI=Math.PI, TAU=2*PI;
const colors=['#6ed5ff','#d19bff','#ff706b'];
const clamp=n=>Math.min(1,Math.max(0,n));
const mix=(a,b,p)=>a+(b-a)*p;
const ease=n=>1-(1-clamp(n))**3;
const ground=y=>38+y*.73;
const delayed=new Set(['ANCHOR','OVERLOAD','BLOOD_MOON','QUAKE']);
const directed=new Set(['SCAN','BULKHEAD','SHROUD','MISSILE_SALVO','BULWARK']);
const techniques=new Set(['MATRIX_WAVE','ORBITAL_BOMB','TITAN_COMBO','BLOOD_RAM']);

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

  function railLane(span,radius) {
    const corner=Math.min(radius*.6,span*.5);
    ctx.beginPath();
    ctx.moveTo(corner,-radius);
    ctx.lineTo(span,-radius); ctx.lineTo(span,radius); ctx.lineTo(corner,radius);
    ctx.quadraticCurveTo(0,radius,0,radius-corner);
    ctx.lineTo(0,corner-radius);
    ctx.quadraticCurveTo(0,-radius,corner,-radius);
    ctx.closePath();
  }

  function fanArrow(span,p,hits=0) {
    const quiet=reduced();
    const head=span*(quiet?1:Math.min(1,p/.32));
    const length=Math.min(head,27), tail=Math.max(0,head-94*(1-p));
    const at=f=>head-length*f;
    const h=Math.min(4.6,length*.4);
    // A dark silhouette keeps the luminous shaft readable on pale maps.
    line(tail,0,head,0,'#2a103ccc',4);
    path([[tail,0],[at(.65),-h*1.65],[head,0],[at(.65),h*1.65]],'#9136ff70');
    for(const sign of [-1,1]){
      const d=sign*h;
      path([[tail,d*.3],[at(.8),d*1.25],[at(.45),d*.7],[at(.8),d]],'#e9acff');
      path([[at(.6),d*1.3],[head,0],[at(.43),0]],'#4b136b');
      if(!quiet && p<.32){
        const flare=Math.min(span,12)*(1-p/.32);
        path([[0,0],[flare*.45,sign*flare],[flare,0]],'#ffe4a5ce');
      }
    }
    path([[tail,0],[at(.55),-h],[head,0],[at(.55),h]],'#aa43ff85');
    line(tail,0,head,0,'#f4baff',1.6);
    for(const sign of [-1,1]){
      path([[at(1),sign*h],[at(.65),sign*h*.74],[at(.48),0],[at(.83),0]],'#e69cff');
      path([[head,0],[at(.48),sign*h],[at(.34),0]],sign<0?'#ffffea':'#ffbf66');
    }
    line(at(.86),0,head,0,'#fff9ff');
    if(!hits || p<.32 || quiet) return;
    const t=(p-.32)/.68;
    const size=8+hits*3;
    const burst=size*(1-(1-t)**3);
    const cx=Math.max(0,span-2);
    for(let i=0;i<6;i++){
      const angle=i*PI/3+.28;
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const a=burst*t,b=burst*(1+i%2*.32);
      line(cx+dx*a,dy*a,cx+dx*b,dy*b,i%2?'#ffdb85':'#faddff',2*(1-t));
    }
    ring(cx,0,burst*.48,burst,'#ce80ff',2*(1-t));
    gem(cx,0,size*.47*(1-t),'#ffffde');
    for(const sign of [-1,1]){
      const y=sign*(1+size*t);
      path([[span-h*.55,0],[span-h*1.1,y*.55],[span-h*.55,y],[span,y*.55]],'#fff4be');
      if(span>3) gem(Math.max(1,span-3-8*t),sign*(2+4*t),1-t,'#f7bcff');
    }
  }

  function fanLane(span,r,p) {
    const tip=span*p;
    path([[0,0],[span,-r],[span,r]],'#af54ff30');
    line(0,0,span,0,'#581880bf',3);
    line(0,0,span,0,'#dd86ff',1.6);
    if(!reduced() && span>18){
      for(const f of [.25,.5,.75]){
        const pos=span*(f+.18*p);
        path([[pos-4,-2],[pos,0],[pos-4,2]],null,'#ffe3ff',1.2);
      }
    }
    line(0,0,tip,0,'#ffe2ff',1);
    for(const sign of [-1,1]){
      line(0,0,span,sign*r,'#ca7dff99',.65);
      if(!reduced()) line(0,sign*9*(1-p),Math.min(10,span),0,'#ffdaa9',1);
    }
    if(!reduced()) gem(tip,0,1.6,'#fff2ff');
    if(span>8) path([[span-6,-r],[span,0],[span-6,r]],null,'#ffdcaa',1.2);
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
        if (talent==='LANCE') {
          // Swept circle footprint with a travelling centerline and a distinct stop marker.
          const r=radius,front=span*progress,short=span<=65;
          ctx.beginPath();
          ctx.arc(0,0,r,PI/2,PI*1.5);
          ctx.arc(span,0,r,-PI/2,PI/2);
          ctx.closePath();
          ctx.fillStyle=overlap?'#a255e615':'#913ada32';ctx.fill();
          ctx.strokeStyle=short?'#ca95ff48':'#c686fcb0';ctx.lineWidth=.85;ctx.stroke();
          if(short){
            const start=Math.min(10,span*.25);
            const width=Math.min(7,span*.17);
            path([[start,-width],[span-6,-width],[span+2,0],[span-6,width],[start,width],[start+4,0]],'#a562e34d','#e5adffba',.85,true);
            const lead=start+(span-start)*progress;
            line(start,0,lead,0,'#e8baff',1.4);
            path([[lead-4,-3],[lead,0],[lead-4,3]],null,'#fff0ff',1.25);
            ctx.restore();
            return;
          }
          for(const side of [-1,1]){
            line(0,side*r,front,side*r,'#ebc5ff',1.45);
            line(0,side*(r-2),span,side*(r-2),'#ab5aec99',.7);
          }
          const count=Math.max(1,Math.floor(span/20));
          for(let i=0;i<count;i++){
            const pos=(i+.5)*span/count;
            const lit=pos<=front;
            path([[pos-4,-4],[pos+1,0],[pos-4,4],[pos-1,0]],lit?'#ffe4ff':'#cc8dffb0',null,1,true);
          }
          if(!reduced())gem(front,0,2,'#fff2ff');
          for(const sign of [-1,1]){
            line(span-4,sign*6,span+2,0,'#ffd7ff',1.5);
            line(span,sign*6,span+6,0,color,1);
          }
          ctx.restore();
          return;
        }
        if (talent==='CENTAUR') {
          if(!reduced())ctx.globalAlpha*=.55;fanLane(span,radius,progress);
          ctx.restore();
          return;
        }
        if (talent==='DUSK_SHOT') {
          railLane(span,radius);
          ctx.fillStyle=color+'19'; ctx.fill();
          ctx.save(); ctx.clip();
          ctx.fillStyle=color+(overlap?'23':'38'); ctx.fillRect(0,-radius,span*progress,2*radius);
          ctx.restore();
          ctx.strokeStyle=color+'b0'; ctx.lineWidth=1.15; ctx.stroke();
          const scan=span*progress;
          if (!reduced()) line(scan,-radius*.78,scan,radius*.78,'#c7faff8c',1.3);
        } else {
          ctx.fillStyle=color+'1d'; ctx.fillRect(0,-radius,span,2*radius);
          ctx.fillStyle=color+fill; ctx.fillRect(0,-radius,span*progress,2*radius);
          ctx.strokeStyle=color+'ed'; ctx.lineWidth=1.5; ctx.strokeRect(0,-radius,span,2*radius);
        }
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
      if(talent==='ORBITAL_BOMB' || talent==='MORTAR') {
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

  function dawnLight(x,y,r,t,seed,back,impact) {
    const quiet=reduced();
    const spread=ease(t/(impact?.67:.84));
    const rx=r*(.22+.78*spread);
    const warm=impact?'#ffdca4':'#ffe6b0';
    const rim='#e1b1ff';
    if(back) {
      const gleam=ctx.createRadialGradient(0,0,0,0,0,rx);
      gleam.addColorStop(0,impact?'#ffe6ac79':'#ffe1a760');
      gleam.addColorStop(.52,'#ceb1f531');
      gleam.addColorStop(1,'#ceabf100');
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(1,.73);
      ctx.fillStyle=gleam;
      ctx.beginPath(); ctx.arc(0,0,rx,0,TAU); ctx.fill();
      ctx.restore();
      ring(x,y,rx,rx*.73,rim+'92',impact?1.4:1);
      for(let i=0;i<4;i++) {
        const a=seed*.1+i*PI/2+spread*.26;
        ring(x,y,rx*.79,rx*.58,warm,impact?1.6:1.1,a,a+.71);
      }
      if(t>.14&&t<.83) {
        const after=r*(.17+.83*ease((t-.14)/.69));
        ring(x,y,after,after*.73,'#f3dbffc4',.75);
      }
      return;
    }
    const duration=impact?.40:.67;
    if(t<duration) {
      const crown=(impact?67:35)*(1-t/duration)**.77;
      const light=ctx.createLinearGradient(0,y-crown,0,y+1);
      light.addColorStop(0,'#ffeec000');
      light.addColorStop(.37,'#e3c4ff42');
      light.addColorStop(.88,'#ffebbcbb');
      light.addColorStop(1,'#fff5d8d0');
      ctx.save();
      ctx.globalAlpha*=quiet?.55:1-t/duration*.48;
      const columns=impact?9:5;
      for(let i=0;i<columns;i++) {
        const offset=i-(columns-1)/2;
        const h=crown*(.59+.41*(1-Math.abs(offset)/Math.ceil(columns/2)));
        const width=Math.abs(offset)<1?3:1.5;
        ctx.fillStyle=light;
        ctx.fillRect(Math.round(x+offset*(impact?3.7:2.5)),Math.round(y-h),width,h);
      }
      ring(x,y,5+11*spread,2+4*spread,'#fff2cada',1.15);
      ctx.restore();
    }
    if(quiet) return;
    for(let i=0;i<(impact?24:13);i++) {
      const a=i*2.39996+seed*.31;
      const varied=(.29+.69*Math.abs(Math.sin(i*1.72+seed)))*r;
      const distance=varied*spread;
      const px=x+Math.cos(a)*distance;
      const py=y+Math.sin(a)*distance*.73-(impact?19:13)*Math.sin(t*PI)*(i%4+1)/4;
      const length=(1-t)*(2+i%4);
      line(px,py,px+Math.cos(a)*length,py+Math.sin(a)*length*.73,i%3===0?rim:warm,i%5===0?1.4:.8);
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
      dawnLight(toX,toY,radius,t,seed,back,true);
      return;
    }
    if(talent==='DUSK_SHOT') {
      const span=Math.hypot(toX-x,toY-y);
      if (span<=12) return;
      const quiet=reduced();
      const offset=12/span;
      const length=(span-12)*(quiet?1:ease(t/.13));
      const width=Math.max(2,radius*(.28+.63*(1-p)));
      ctx.save();
      ctx.translate(mix(x,toX,offset),mix(y,toY,offset)-12);
      ctx.rotate(Math.atan2(toY-y,toX-x));
      ctx.lineCap='round';
      if (back) {
        line(0,0,length,0,'#367fe94a',width*2.7);
      } else {
        const light=ctx.createLinearGradient(0,-width,0,width);
        light.addColorStop(0,'#4c9cff00');
        light.addColorStop(.27,'#76ccff64');
        light.addColorStop(.5,'#baf8ffaf');
        light.addColorStop(.73,'#76ccff64');
        light.addColorStop(1,'#4c9cff00');
        line(0,0,length,0,light,width*2);
        line(1,0,length,0,'#e3fbff9c',Math.max(.8,width*.19));
        if(t<.58) {
          ring(0,0,2.4+4*p,4.8+8*p,'#b7eeffa6',1.15);
          ring(4,0,2+2*p,3.4+5*p,'#65baff90',.85);
        }
        if (!quiet) for(let i=0;i<12;i++) {
          const px=length*(.028+i*.055), py=(i%2?1:-1)*(width*.45+3*p+i%4);
          if(t<.32+i*.018) line(px,py,px+3+i%4,py,'#8ed9ff90',i%3===0?1.25:.75);
        }
      }
      ctx.restore();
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
      if(!fan) {
        for(let i=0;i<3;i++) {
          const head=a+i*TAU/3, r=extent*(.94-i*.13);
          ctx.beginPath();
          ctx.arc(0,0,r,head,head+1.72);
          ctx.quadraticCurveTo(Math.cos(head+.78)*r*.43,Math.sin(head+.78)*r*.43,
            Math.cos(head)*r,Math.sin(head)*r);
          ctx.fillStyle=i===0?'#a3ffe5a8':'#69d5cd88';ctx.fill();
        }
      } else {
        for(let i=-2;i<=2;i++) {
          const s=i*.36, r=extent*(i===0?1:.87);
          path([[6,0],[Math.cos(s-.08)*r*.65,Math.sin(s-.08)*r*.65],
            [Math.cos(s)*r,Math.sin(s)*r],[Math.cos(s+.08)*r*.65,Math.sin(s+.08)*r*.65]],
            '#ffc65f7a','#fff3b5',.65,true);
        }
      }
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
      const travel=Math.sign(toX-x)||1;
      for(const [px,py,d] of [[x,y,travel],[toX,toY,-travel]]) {
        ctx.globalAlpha=1-t;
        for(let i=0;i<5;i++) {
          const shift=(i*7%13)-6;
          const dx=px+d*(shift+(5+i)*t);
          const dy=py-20+i*3;
          const w=(4+i*1.6)*(1-t*.72);
          line(dx,dy,dx+d*w,dy-.7,i%2?'#5e9eba':'#a5f8f7',i%2?1:1.4);
        }
        if (t<.43) ring(px,py-2,3+14*t,1.3+4*t,'#77d6edb5',.95,.25,Math.PI-.22);
        if(!reduced()) scatter(px,py-10,7,18,t,'#82d9ec',seed+d);
      }
    }
  }

  // Caster-side anticipation. Target areas stay in drawWarning at their true size.
  function charge({x,y,toX,toY,talent,seed},t) {
    const phase=reduced()?0:t*PI;
    const gather=1-ease(t);
    ctx.globalAlpha=.6+.38*t;
    if(talent==='BLOOD_RAM') {
      const heading=Math.atan2(toY-y,toX-x);
      ctx.translate(x,y-11);
      ctx.rotate(heading);
      for(let i=0;i<3;i++) {
        const px=-19+9*t+i*6;
        path([[px-4,-8+i],[px+3,0],[px-4,8-i]],null,i===2?'#fff2be':'#ff6481',1.8);
      }
    } else if(talent==='BLOOD_MOON') {
      const cy=y-24-8*t, r=5+6*t;
      ctx.beginPath();
      ctx.arc(x,cy,r,0,TAU);
      ctx.fillStyle='#69122bc9';ctx.fill();
      ring(x,cy,r,r,'#ff6983',1.2);
      ring(x,cy,r-2,r-2,'#ffb3ad',2.4,.38,2.57);
      for(let i=0;i<5;i++){
        const a=i*TAU/5+phase;
        gem(x+Math.cos(a)*(r+8*gather+3),cy+Math.sin(a)*(r+8*gather+3),1.5,'#ffc5a5');
      }
    } else if(talent==='QUAKE') {
      for(const d of [-1,1]) for(let i=0;i<3;i++) {
        const px=x+d*(16+i*3),py=y-3-(i+1)*7*t;
        path([[px-d*4,py],[px,py+3],[px+d*4,py]],null,i===0?'#fff5bf':'#ffac59',2);
        line(px,py+4,px,py+8,'#ffa04e99');
      }
    } else if(talent==='ANCHOR') {
      for(let i=0;i<4;i++) {
        const a=i*PI/2+phase*.5, r=15+12*(1-t);
        ring(x,y-8,r,r*.58,'#97fbff',1.7,a,a+.71);
        gem(x+Math.cos(a)*r,y-8+Math.sin(a)*r*.58,2,'#b0faff');
      }
    } else if(talent==='OVERLOAD') {
      const cy=y-19-9*t;
      for(const d of [-1,1]) discharge(ctx,x+d*17,y-11,x,cy,seed+d,t*.6,'plasma',reduced(),.8);
      ring(x,cy,4+3*t,4+3*t,'#82dfff',1.3);
      gem(x,cy,2+2*t,'#edffff');
    }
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
          for(let i=0;i<6;i++) {
            const a=i*TAU/6+value*.12;
            const px=x+Math.cos(a)*r*.7,py=y+Math.sin(a)*r*.51;
            line(px,py,x+Math.cos(a+TAU/6)*r*.7,y+Math.sin(a+TAU/6)*r*.51,'#6debffb8');
            gem(px,py,1.75,'#d0ffff');
          }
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
            for(const d of [-1,1]) {
              const py=y-74+68*p;
              line(x+d*7,py-11,x+d*5,py,'#9dfcff',1.25);
              line(x+d*5,py,x,py+4,'#ffffff',1);
            }
            ring(x,y,width*2.6,width*1.4,'#d5ffff',2);
          }
          scatter(x,y,9,24,t,'#afecff',seed);
        }
      }
      return;
    }
    if (back) return;
    if (kind==='COMBO') {
      const sign=Math.sign(x-toX)||1;
      const q=1-p;
      for(const d of [-1,1]) {
        const px=x+sign*(3+14*p);
        line(px-sign*8,y-12,px,y-12+d*9,'#fcb766',1+q);
      }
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
        for(let i=0;i<4;i++) {
          const a=i*TAU/4+PI/4;
          const dx=Math.cos(a)*radius,dy=Math.sin(a)*radius*.73;
          const k=1-p*.65;
          line(toX+dx,toY+dy,toX+dx*k,toY+dy*k,'#87d9fb',1.3);
          gem(toX+dx*k,toY+dy*k,3,'#d8ffff');
        }
        ring(toX,toY,radius*(1-p),radius*.73*(1-p),'#95ffff',1);
      } else if(talent==='QUAKE') {
        for(let i=0;i<7;i++) {
          const a=i*TAU/7+seed, dx=Math.cos(a)*radius*p, dy=Math.sin(a)*radius*p*.73;
          const crack=[[toX,toY],[toX+dx*.36-dy*.16,toY+dy*.36],[toX+dx*.6,toY+dy*.66+dx*.12],[toX+dx,toY+dy]];
          path(crack,null,'#402b35',3.3);
          path(crack,null,'#fee2a5',1.2);
        }
      } else if(talent==='BLOOD_MOON') {
        const swirl=radius*(1-.78*p);
        for(const a of [p*2.4,p*2.4+PI]) ring(toX,toY,swirl,swirl*.73,'#f59abd',2.5,a,a+1.46);
        gem(toX,toY-12-7*p,7*(1-t),'#ffd2e9');
      } else {
        const quiet=reduced();
        for(let i=0;i<4;i++) {
          const a=i*PI/2+.38;
          const px=toX+Math.cos(a)*radius*p,py=toY+Math.sin(a)*radius*p*.73;
          discharge(ctx,toX,toY-18,px,py,seed+i,t,'plasma',quiet,.8);
          gem(px,py,3*(1-t),'#aafaff');
        }
        discharge(ctx,toX-12,toY-69,toX,toY-14,seed,t/.74,'plasma',quiet,1.22);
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
    const isOath=kind==='BOSS_SKILL'&&talent==='DAWN';
    const isDecisive=(kind==='SIGNATURE'&&['DUSK_SHOT','EXECUTE','DAWN_LEAP','GALE'].includes(talent)) ||
      kind==='EVADE' || (kind==='BOSS_SKILL'&&talent==='DAWN_LEAP');
    const isDelayed=delayed.has(talent)&&(kind==='SIGNATURE'||kind==='BOSS_SKILL');
    const isDirected=directed.has(talent)&&kind==='BOSS_SKILL';
    const isTechnique=techniques.has(talent)&&['GROUND_IMPACT','COMBO','CHARGE_HIT','SIGNATURE','BOSS_SKILL'].includes(kind);
    if (!isDecisive&&!isDelayed&&!isDirected&&!isTechnique&&!isOath) return false;
    const t=clamp(age/duration);
    ctx.save();
    ctx.globalAlpha=1-t*.91;
    if(kind==='BOSS_SKILL'&&(isDelayed||talent==='BLOOD_RAM')) {
      if(!back) charge(fx,t);
    } else if(isOath) dawnLight(fx.x,fx.y,24,t,fx.seed,back,false);
    else if(isTechnique) technique(fx,t,back);
    else if(isDecisive) decisive(fx,t,back);
    else boss(fx,t,back);
    ctx.restore();
    return !isDirected;
  }
  return {drawWarning,drawPerformance,fanArrow};
}
