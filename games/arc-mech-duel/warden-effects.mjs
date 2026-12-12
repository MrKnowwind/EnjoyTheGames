import {floorY} from './combat-effects.mjs?v=ground-fields';

const TAU=2*Math.PI;
const emberColors=['#fff0ac','#ffd06e','#ff8e43','#b63c40'];

export function makeWardenEffects(ctx,sheet,healthSegments) {
  function sprite(x,y,frame,facing,alpha=1) {
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    ctx.scale(facing,1);
    ctx.imageSmoothingEnabled=false;
    ctx.globalAlpha=alpha;
    ctx.drawImage(sheet,frame*88,0,88,88,-34,-60,68,68);
    ctx.restore();
  }

  function disc(x,y,radius,fill,stroke,width=1) {
    ctx.beginPath();
    ctx.ellipse(x,y,radius,radius*.73,0,0,TAU);
    if (fill) { ctx.fillStyle=fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth=width; ctx.strokeStyle=stroke; ctx.stroke(); }
  }

  function cone(shape,fill,stroke,width) {
    const direction=Math.atan2(shape.dy,shape.dx);
    ctx.save();
    ctx.translate(shape.x,shape.y);
    ctx.scale(1,.73);
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.arc(0,0,shape.radius,direction-shape.halfAngle,direction+shape.halfAngle);
    ctx.closePath();
    if (fill) { ctx.fillStyle=fill; ctx.fill(); }
    ctx.strokeStyle=stroke;
    ctx.lineWidth=width;
    ctx.stroke();
    ctx.restore();
  }

  function warning(mark) {
    if (mark.talent==='ECLIPSE_WARDEN') {
      cone({...mark,y:floorY(mark.y),dx:mark.toX-mark.x,dy:mark.toY-mark.y},
        'rgba(235,52,55,.15)','#f46c68',1);
      return true;
    }
    if (mark.talent!=='WARDEN_FIRE') return false;
    const y=floorY(mark.toY);
    disc(mark.toX,y,mark.radius,'rgba(188,41,45,.16)','#ff706b');
    if (mark.progress>.10) disc(mark.toX,y,mark.progress*mark.radius,null,'#ffb08c');
    return true;
  }

  function arrival(mark,sky,reduced) {
    if (!mark) return;
    const y=floorY(mark.y);
    if (!sky) {
      disc(mark.x,y,mark.radius,'rgba(178,35,47,.25)','#ff7771',1.4);
      if (mark.progress>.08) disc(mark.x,y,mark.radius*mark.progress,null,'#ffa598',1);
    } else if (mark.left<.46 && !reduced) {
      const p=1-mark.left/.46;
      const height=150*(1-p*p);
      const light=ctx.createLinearGradient(mark.x,y-height-70,mark.x,y-height);
      light.addColorStop(0,'#ff8a3d00');
      light.addColorStop(1,'#ff9b4ab0');
      ctx.fillStyle=light;
      ctx.fillRect(mark.x-8,y-height-70,16,66);
      sprite(mark.x,y-height,1,-1);
    }
  }

  function falling(mark,reduced) {
    if (mark.talent!=='WARDEN_FIRE' || mark.progress<.57) return;
    const p=(mark.progress-.57)/.43;
    const y=floorY(mark.toY)-111*(1-p*p);
    const tilt=(mark.toX<160?-1:1)*.34;
    const x=mark.toX+tilt*(floorY(mark.toY)-y);
    ctx.save();
    ctx.translate(x,y);
    if (!reduced) {
      ctx.transform(1,0,-tilt,1,0,0);
      const trail=ctx.createLinearGradient(0,-37,0,0);
      trail.addColorStop(0,'#ff665500');
      trail.addColorStop(.62,'#cf493e8c');
      trail.addColorStop(1,'#ffb355');
      ctx.fillStyle=trail;
      ctx.beginPath();
      ctx.moveTo(-2,-38);
      ctx.lineTo(6,-7);
      ctx.lineTo(3,4);
      ctx.lineTo(-5,2);
      ctx.lineTo(-6,-9);
      ctx.closePath();
      ctx.fill();
    }
    for(let i=0;i<3;i++){
      const r=6-i*2;
      ctx.beginPath();
      ctx.arc(0,0,r,0,TAU);
      ctx.fillStyle=emberColors[3-i];
      ctx.fill();
    }
    ctx.fillStyle='#fff5c1';
    ctx.fillRect(-1,-4,2,8);
    ctx.fillRect(-3,-1,6,2);
    if(!reduced) {
      for(let i=0;i<6;i++){
        const a=i*2.4+p*4;
        ctx.fillStyle=emberColors[i%3];
        ctx.fillRect(Math.cos(a)*6,-8-((p*32+i*7)%21),1,3);
      }
    }
    ctx.restore();
  }

  function effect(fx,back,reduced) {
    if (!fx.kind.startsWith('WARDEN_')) return false;
    const p=Math.min(1,fx.age/fx.duration);
    const fade=1-p;
    ctx.save();
    ctx.globalAlpha=fade;
    if (fx.kind==='WARDEN_SWEEP') {
      const direction=Math.atan2(fx.toY-fx.y,(fx.toX-fx.x)*.73);
      const halfAngle=fx.value*Math.PI/360;
      if (back) {
        cone({x:fx.x,y:fx.y,dx:Math.cos(direction),dy:Math.sin(direction),halfAngle,radius:fx.radius},
          'rgba(239,88,34,.22)','#fb783e',1.3);
        ctx.translate(fx.x,fx.y);
        ctx.scale(1,.73);
        for(let i=0;i<9;i++) {
          const a=direction+halfAngle*(i/4-1);
          const r=fx.radius*(.23+.71*p);
          ctx.beginPath();
          ctx.moveTo(Math.cos(a-.09)*r*.83,Math.sin(a-.09)*r*.83);
          ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
          ctx.lineTo(Math.cos(a+.09)*r*.83,Math.sin(a+.09)*r*.83);
          ctx.fillStyle=emberColors[1+i%2];
          ctx.fill();
        }
        for (let i=0;i<3;i++) {
          const radius=fx.radius*Math.min(1,.32+p*1.2-i*.10);
          ctx.beginPath();
          ctx.arc(0,0,radius,direction-halfAngle+i*.04,direction+halfAngle-i*.04);
          ctx.lineWidth=(3.8-i*.9)*fade;
          ctx.strokeStyle=emberColors[i];
          ctx.stroke();
        }
      } else if (!reduced) {
        for (let i=0;i<24;i++) {
          const angle=direction+((i+.5)/24*2-1)*halfAngle;
          const travel=fx.radius*(.27+p*(.70+.12*Math.sin(i*7)));
          ctx.fillStyle=emberColors[i%4];
          ctx.fillRect(Math.round(fx.x+Math.cos(angle)*travel),
            Math.round(fx.y+Math.sin(angle)*travel*.73-17*Math.sin(p*Math.PI)),i%4===0?3:2,2);
        }
      }
    } else {
      const landing=fx.kind==='WARDEN_LAND';
      if (back) {
        disc(fx.x,fx.y,fx.radius*(.47+.53*p),'rgba(175,52,31,.24)','#ff7143',1.4);
        disc(fx.x,fx.y,fx.radius*(.25+.72*p),null,landing?'#ffc872':'#ffb358',2*fade);
        if (landing) disc(fx.x,fx.y,fx.radius*(.18+.50*p),null,'#fff0aa');
      } else {
        const rise=(landing?27:20)*Math.sin(Math.PI*p);
        if (p<.50) {
          const flare=ctx.createLinearGradient(fx.x,fx.y-rise-13,fx.x,fx.y);
          flare.addColorStop(0,'#ff914300');
          flare.addColorStop(.68,'#ff9748b0');
          flare.addColorStop(1,'#fff1a4');
          const width=(landing?14:9)*(1-p);
          ctx.fillStyle=flare;
          ctx.fillRect(fx.x-width/2,fx.y-rise-13,width,rise+14);
        }
        if (!reduced) for (let i=0;i<(landing?24:15);i++) {
          const angle=i*2.399+fx.seed;
          const travel=fx.radius*(.24+i%4*.13)*p;
          const height=(12+i%5*4)*Math.sin(Math.PI*p);
          ctx.fillStyle=emberColors[i%4];
          ctx.fillRect(Math.round(fx.x+Math.cos(angle)*travel),
            Math.round(fx.y+Math.sin(angle)*travel*.73-height),i%3+1,i%2+1);
        }
      }
    }
    ctx.restore();
    return true;
  }

  function unit(warden,casting,reduced) {
    const {x,hp,fall,facing}=warden;
    if (hp<=0 && fall>.62) return;
    const y=floorY(warden.y);
    const alpha=hp>0?1:Math.max(0,1-fall/.62);
    disc(x,y,12,`rgba(24,12,25,${.46*alpha})`,null);
    const frame=hp<=0||warden.recover>.10?1:casting||warden.windup>0?2:0;
    const stride=warden.moving && frame===0 && !reduced?Math.sin(warden.distanceWalked*.46)*1.2:0;
    sprite(x,y+stride,frame,facing,alpha);
    if (hp<=0) return;
    const width=25;
    const left=Math.round(x-width*.5);
    const top=Math.round(y+4);
    ctx.fillStyle='#201421';
    ctx.fillRect(left-1,top-1,width+2,5);
    for (const segment of healthSegments(warden.maxHp,true)) {
      const remaining=Math.max(0,Math.min(1,(warden.maxHp*hp-segment.start)/segment.maxHp));
      ctx.fillStyle='#66405c';
      ctx.fillRect(left+segment.x,top,segment.width,3);
      ctx.fillStyle='#ffc36b';
      ctx.fillRect(left+segment.x,top,segment.width*remaining,3);
    }
  }

  return {arrival,effect,falling,unit,warning};
}
