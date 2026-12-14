const clamp = value => Math.max(0, Math.min(1, value));
const random = (min,max) => min+Math.random()*(max-min);

function makeCoin() {
  const sprite=document.createElement('canvas');
  sprite.width=sprite.height=26;
  const ctx=sprite.getContext('2d'), size=6;
  ctx.translate(13,13);
  const radius=size*2, bevel=4;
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
  return sprite;
}

export function makeSeal() {
  const sprite=document.createElement('canvas');
  sprite.width=sprite.height=32;
  const ctx=sprite.getContext('2d');
  ctx.translate(16,16);
  function octagon(r,left,right) {
    const corner=Math.round(r*.43);
    for (const side of [-1,1]) {
      ctx.fillStyle=side<0?left:right;
      ctx.beginPath();
      ctx.moveTo(0,-r);
      ctx.lineTo(side*corner,-r);
      ctx.lineTo(side*r,-corner);
      ctx.lineTo(side*r,corner);
      ctx.lineTo(side*corner,r);
      ctx.lineTo(0,r);
      ctx.fill();
    }
  }
  octagon(16,'#15326e','#472175');
  octagon(14,'#9af4ff','#f5c0ff');
  ctx.translate(0,1);
  octagon(13,'#34baff','#b55aff');
  octagon(10,'#1559ab','#7332ba');
  ctx.fillStyle='#fff5ff';
  ctx.beginPath();
  ctx.moveTo(0,-9);
  for(let i=0;i<4;i++) {
    ctx.lineTo(3,-3);
    ctx.lineTo(9,0);
    ctx.rotate(Math.PI/2);
  }
  ctx.fill();
  return sprite;
}

export function makeCoinFeedback(canvas,wallet,count,delta,source,motion,format,sealSource,sealTarget) {
  const ctx=canvas.getContext('2d');
  const coin=makeCoin(), seal=makeSeal();

  function stamp(sprite,x,y,size,spin,opacity) {
    const min=sprite===seal ? .45 : .30;
    const h=Math.round(size*4.33), w=Math.round(h*(min+(1-min)*Math.abs(Math.cos(spin))));
    ctx.globalAlpha=opacity;
    ctx.drawImage(sprite,Math.round(x-w/2),Math.round(y-h/2),w,h);
  }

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

  function windDown() {
    if (!change || change.exit || !change.particles.length || motion.matches) return;
    const at=(performance.now()-change.start)/1000;
    // Keep the launch points steady while the verdict itself shrinks away.
    change.exit={at,card:source.getBoundingClientRect(),seal:sealSource.getBoundingClientRect()};
    change.particles=change.particles.filter(p=>p.delay<=at && at<p.delay+p.life);
    change.from=shown;
    change.countAt=at;
    change.countFor=.36;
    change.end=at+.42;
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
      const resolution=Math.min(1.5,window.devicePixelRatio||1);
      if (canvas.width!==Math.round(width*resolution) || canvas.height!==Math.round(height*resolution)) {
        canvas.width=Math.round(width*resolution);
        canvas.height=Math.round(height*resolution);
      }
      ctx.setTransform(resolution,0,0,resolution,0,0);
      ctx.imageSmoothingEnabled=false;
      ctx.clearRect(0,0,width,height);
      const exit=change.exit;
      const closing=exit ? clamp((t-exit.at)/(change.end-exit.at)) : 0;
      const fade=1-closing*closing*(3-2*closing);
      const card=exit?.card??source.getBoundingClientRect(), hud=wallet.getBoundingClientRect();
      const targetX=hud.left+hud.width*.45, targetY=hud.top+hud.height*.54;
      const sealOrigin=exit?.seal??sealSource.getBoundingClientRect();
      const sealHud=sealTarget.getBoundingClientRect();
      const spread=Math.min(1,Math.max(0,card.left-10)/130);
      for (const part of change.particles) {
        const age=t-part.delay;
        let time=age/part.life;
        if (exit && (part.kind==='collect'||part.kind==='seal')) {
          time+=(1-time)*closing*closing;
        }
        if (time<0 || time>=1) continue;
        const x=card.left+card.width*part.origin;
        const y=card.top+card.height*.60;
        if (part.kind==='seal') {
          const launch=sealOrigin.left+sealOrigin.width*.5;
          const rise=sealOrigin.top+sealOrigin.height*.5;
          const u=time*time;
          const arc=Math.sin(time*Math.PI);
          const flyX=launch+(sealHud.left+sealHud.width*.5-launch)*u+arc*part.vx;
          const flyY=rise+(sealHud.top+sealHud.height*.5-rise)*u-arc*part.vy;
          stamp(seal,flyX,flyY,part.size*(1-time*.38),age*16,fade*clamp(time*12)*(.15+.85*clamp((rise-flyY-8)/40)));
        } else if (part.kind==='collect') {
          const u=time*time;
          const flyX=x+(targetX-x)*u+Math.sin(time*Math.PI)*part.vx*spread;
          const flyY=y+(targetY-y)*u-Math.sin(time*Math.PI)*part.vy;
          stamp(coin,flyX,flyY,Math.max(1.5,part.size*(1-time*.40)),age*15,fade*clamp(time*9));
        } else {
          const flyX=x+part.vx*age*spread;
          const flyY=y+part.vy*age+240*age*age;
          const opacity=fade*clamp((1-time)*3);
          if (part.kind==='coin') stamp(coin,flyX,flyY,part.size,age*18,opacity);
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

  function sync(value,{animate=false,result,loot=false,seals=0}={}) {
    if (value===balance && !result) return;
    finish();
    const from=shown;
    balance=value;
    if (from===undefined || !animate || motion.matches) { paintBalance(value); return; }

    const gain=value-from;
    const tone=result||(gain<0?'spend':'draw');
    const particles=[];
    let duration=.54;
    if (!loot && (tone==='win' || (tone==='draw' && gain>0))) {
      const win=tone==='win';
      // Extend the fountain in waves so a jackpot doesn't land in one frame.
      const intensity=win ? clamp(Math.log2(1+gain/100)/8) : 0;
      duration+=intensity*1.95;
      const spray=win ? Math.round(54+intensity*360) : 0;
      const flights=win ? Math.round(12+intensity*68) : 6;
      for (let i=0;i<flights;i++) {
        const left=i%2===0;
        particles.push({kind:'collect',origin:left ? .09 : .91,delay:.19+i*(win ? duration/flights : .035),
          life:random(.49,.66),vx:random(30,82)*(left?-1:1),vy:random(37,100),size:random(3.8,5.4)});
      }
      for (let i=0;i<spray;i++) {
        const left=i%2===0;
        const wave=Math.floor(i/24);
        const spark=i%6===0;
        particles.push({kind:spark?'spark':'coin',origin:left ? .04 : .96,
          delay:.08+wave*duration/Math.ceil(spray/24)+random(0,.13),
          life:random(.65,1.05),vx:random(15,143)*(left?-1:1),vy:random(-345,-138),
          size:spark?random(2,4):random(3.4,5.4)});
      }
    } else if (tone==='loss') {
      for (let i=0;i<9;i++) particles.push({kind:'ember',origin:random(.19,.81),delay:random(.08,.27),
        life:random(.34,.58),vx:random(-64,64),vy:random(-42,22),size:random(2,4)});
    }
    for (let index=0;index<seals;index++) {
      particles.push({kind:'seal',delay:.12+index/seals*Math.max(.54,seals*.023),life:random(.56,.84),
        vx:random(28,96)*(index%2===0?-1:1),vy:random(55,105),size:random(4.6,6.1)});
    }
    if (!gain && particles.length===0) return;
    const countAt=gain>0 && !loot ? .63 : 0;
    const countFor=gain>0 && !loot ? duration : .29;
    change={from,tone,countAt,countFor,particles,pulsed:false,start:performance.now(),
      end:Math.max(countAt+countFor,.62,...particles.map(part=>part.delay+part.life))+.18};
    delta.textContent=(gain>0?'+':'')+format(gain);
    canvas.hidden=particles.length===0;
    frame=requestAnimationFrame(tick);
  }

  return {sync,finish,windDown};
}
