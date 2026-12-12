const clamp = value => Math.max(0, Math.min(1, value));
const random = (min,max) => min+Math.random()*(max-min);

function paintCoin(ctx,x,y,size,spin,opacity) {
  const radius=size*2, bevel=Math.ceil(size*.66);
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  ctx.scale(.28+.72*Math.abs(Math.cos(spin)),1);
  ctx.globalAlpha=opacity;
  ctx.fillStyle='#985023';
  ctx.fillRect(-radius+bevel,-radius,2*(radius-bevel),radius*2+1);
  ctx.fillRect(-radius,-radius+bevel,radius*2,2*(radius-bevel)+1);
  ctx.fillStyle='#ffb73e';
  ctx.fillRect(-radius+bevel,-radius,2*(radius-bevel),radius*2-1);
  ctx.fillRect(-radius,-radius+bevel,radius*2-1,2*(radius-bevel));
  ctx.fillStyle='#fff0a3';
  ctx.fillRect(-radius+bevel,-radius,2*(radius-bevel),bevel);
  ctx.fillRect(-radius,-radius+bevel,bevel,bevel);
  ctx.fillStyle='#d99233';
  ctx.fillRect(0,-size,size,size*2);
  ctx.restore();
}

export function makeCoinFeedback(canvas,wallet,count,delta,source,motion,format) {
  const ctx=canvas.getContext('2d');
  let balance, shown, frame=0, change;

  function paintBalance(value) {
    const rounded=Math.round(value);
    if (rounded===shown) return;
    shown=rounded;
    count.textContent=format(rounded);
  }

  function finish() {
    cancelAnimationFrame(frame);
    frame=0;
    change=null;
    if (!canvas.hidden) ctx.clearRect(0,0,canvas.width,canvas.height);
    canvas.hidden=true;
    wallet.removeAttribute('data-pulse');
    delta.hidden=true;
    if (balance!==undefined) paintBalance(balance);
  }

  function tick(now) {
    const t=(now-change.start)/1000;
    if (t>=change.end || motion.matches) { finish(); return; }

    const progress=clamp((t-change.countAt)/change.countFor);
    paintBalance(change.from+(balance-change.from)*(1-(1-progress)**2));
    if (!change.pulsed && t>=change.countAt) {
      wallet.dataset.pulse=change.tone;
      delta.hidden=change.from===balance;
      change.pulsed=true;
    }

    if (change.particles.length) {
      const width=canvas.clientWidth,height=canvas.clientHeight;
      const resolution=Math.min(2,window.devicePixelRatio||1);
      if (canvas.width!==Math.round(width*resolution) || canvas.height!==Math.round(height*resolution)) {
        canvas.width=Math.round(width*resolution);
        canvas.height=Math.round(height*resolution);
      }
      ctx.setTransform(resolution,0,0,resolution,0,0);
      ctx.clearRect(0,0,width,height);
      const card=source.getBoundingClientRect(), hud=wallet.getBoundingClientRect();
      const targetX=hud.left+hud.width*.45, targetY=hud.top+hud.height*.54;
      for (const part of change.particles) {
        const age=t-part.delay, time=age/part.life;
        if (time<0 || time>=1) continue;
        const x=card.left+card.width*part.origin;
        const y=card.top+card.height*.60;
        if (part.kind==='collect') {
          const u=time*time;
          const flyX=x+(targetX-x)*u+Math.sin(time*Math.PI)*part.vx;
          const flyY=y+(targetY-y)*u-Math.sin(time*Math.PI)*part.vy;
          paintCoin(ctx,flyX,flyY,Math.max(1.5,part.size*(1-time*.40)),age*15,clamp(time*9));
        } else {
          const flyX=x+part.vx*age;
          const flyY=y+part.vy*age+240*age*age;
          const opacity=clamp((1-time)*3);
          if (part.kind==='coin') paintCoin(ctx,flyX,flyY,part.size,age*18,opacity);
          else {
            ctx.globalAlpha=opacity;
            ctx.fillStyle=part.kind==='ember'?'#fa8d70':'#fff0a3';
            ctx.fillRect(Math.round(flyX),Math.round(flyY),part.size,part.size);
            ctx.globalAlpha=1;
          }
        }
      }
    }
    frame=requestAnimationFrame(tick);
  }

  function sync(value,{animate=false,result,loot=false}={}) {
    if (value===balance && !result) return;
    finish();
    const from=shown;
    balance=value;
    if (from===undefined || !animate || motion.matches) { paintBalance(value); return; }

    const gain=value-from;
    const tone=result||(gain<0?'spend':'draw');
    const particles=[];
    if (!loot && (tone==='win' || (tone==='draw' && gain>0))) {
      const win=tone==='win';
      const spray=win?Math.min(150,Math.round(34+20*Math.log2(1+gain/25))):0;
      const flights=win?Math.min(34,Math.round(spray/4)):6;
      for (let i=0;i<flights;i++) {
        const left=i%2===0;
        particles.push({kind:'collect',origin:left ? .09 : .91,delay:.19+i*(win ? .60/flights : .035),
          life:random(.49,.66),vx:random(30,82)*(left?-1:1),vy:random(37,100),size:random(2.2,3.5)});
      }
      for (let i=0;i<spray;i++) {
        const left=i%2===0;
        const wave=i%3;
        particles.push({kind:i%5?'coin':'spark',origin:left ? .04 : .96,delay:random(.08,.23)+wave*.16,
          life:random(.57,1.06),vx:random(52,192)*(left?-1:1),vy:random(-255,-71),size:random(1.7,3.3)});
      }
    } else if (tone==='loss') {
      for (let i=0;i<9;i++) particles.push({kind:'ember',origin:random(.19,.81),delay:random(.08,.27),
        life:random(.34,.58),vx:random(-64,64),vy:random(-42,22),size:random(2,4)});
    }
    if (!gain && particles.length===0) return;
    const countAt=gain>0 && !loot ? .63 : 0;
    const countFor=gain>0 && !loot ? .54 : .29;
    change={from,tone,countAt,countFor,particles,pulsed:false,start:performance.now(),
      end:Math.max(countAt+countFor,.62,...particles.map(part=>part.delay+part.life))+.18};
    delta.textContent=(gain>0?'+':'')+format(gain);
    canvas.hidden=particles.length===0;
    frame=requestAnimationFrame(tick);
  }

  return {sync,finish};
}
