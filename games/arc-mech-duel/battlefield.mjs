import {floorY} from './combat-effects.mjs?v=battlefields';

const themes = {
  MINES: {sky:'#3b2029', horizon:'#a64b36', floor:'#30272c', seam:'#65403e', light:'#f89950', dark:'#251c24'},
  RUINS: {sky:'#251d3f', horizon:'#68577d', floor:'#373742', seam:'#666679', light:'#b0a7cf', dark:'#211f32'},
  FOG: {sky:'#172e43', horizon:'#4d7d83', floor:'#264044', seam:'#456169', light:'#a4dfd7', dark:'#152d37'},
};

function polygon(ctx, points, color) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle=color;
  ctx.fill();
}

export function paintShutter(canvas, arcane) {
  const ctx=canvas.getContext('2d');
  const seam=y=>179-Math.floor(y/4);
  const rect=(x,y,w,h,color)=>{ ctx.fillStyle=color; ctx.fillRect(x,y,w,h); };
  const plate=(points,color)=>polygon(ctx,points,color);
  const edge=arcane?320:0;
  ctx.save();
  ctx.beginPath();ctx.moveTo(edge,0);ctx.lineTo(seam(0),0);
  for(let y=0;y<156;y+=4) {
    ctx.lineTo(seam(y),y);ctx.lineTo(seam(y),y+4);
  }
  ctx.lineTo(edge,156);ctx.closePath();ctx.clip();

  if (arcane) {
    rect(140,0,180,156,'#30243c');
    for(let row=0;row<6;row++) for(let column=0;column<5;column++) {
      const x=135+column*39-(row%2)*18,y=row*27;
      const shade=['#50324d','#60405a','#46314b'][(column+row*2)%3];
      rect(x,y,37,25,shade);
      rect(x+2,y+1,33,1,'#926578');rect(x+2,y+24,34,2,'#241a2d');
    }
    for(const x of [203,275,305]) {
      rect(x,6,11,142,'#3a263b');rect(x+1,6,2,142,'#bb867d');rect(x+5,6,5,142,'#694557');
      for(const y of [6,16,133,143]) rect(x-3,y,17,4,'#8c5d65');
    }
    const crest=[[240,27],[258,47],[267,79],[258,110],[240,131],[222,110],[213,79],[222,47]];
    plate(crest,'#bd8b8d');
    plate(crest.map(([x,y])=>[243+(x-243)*.91,80+(y-80)*.91]),'#2e1c35');
    plate([[240,40],[254,60],[260,79],[251,104],[240,116],[227,101],[220,79],[228,57]],'#734866');
    plate([[240,50],[242,72],[251,79],[242,85],[240,107],[237,86],[228,80],[237,73]],'#e2b7ec');
    for(const [x,y] of [[239,36],[239,120],[216,78],[262,78],[287,41],[287,78],[287,115]]) {
      rect(x,y-2,3,7,'#c995d6');rect(x-2,y,7,2,'#c995d6');rect(x,y,2,2,'#ffe0df');
    }
  } else {
    rect(0,0,182,156,'#211e29');
    for(let row=0;row<4;row++) {
      const y=8+row*37;
      const x=row%2?6:4;
      plate([[x,y+5],[x+7,y],[167,y],[171,y+23],[165,y+32],[x,y+32]],'#52403f');
      plate([[x+3,y+6],[x+10,y+2],[159,y+2],[164,y+21],[159,y+28],[x+3,y+28]],row%2?'#38414a':'#414247');
      rect(x+10,y+2,143,2,'#9b6d52');rect(x+3,y+29,147,2,'#171622');
      for(const bolt of [x+6,33,122,148]) {
        rect(bolt,y+8,4,4,'#1b1821');rect(bolt,y+8,3,1,'#c48e68');
      }
    }
    rect(39,53,86,7,'#1b1d29');rect(40,54,83,2,'#8c6353');
    rect(36,100,90,9,'#20202b');rect(39,102,82,2,'#9d7257');
    plate([[62,42],[93,42],[108,57],[108,99],[94,114],[63,114],[47,99],[47,57]],'#9b704f');
    plate([[63,47],[91,47],[103,59],[103,98],[92,109],[64,109],[52,98],[52,58]],'#181d2b');
    plate([[66,53],[89,53],[98,62],[98,95],[88,103],[65,103],[57,94],[57,62]],'#445663');
    plate([[67,64],[88,64],[92,68],[92,87],[87,92],[66,92],[62,88],[62,69]],'#252d3b');
    for(const y of [70,76,82]) { rect(68,y,18,3,'#427180');rect(70,y,10,1,'#9be2e3'); }
    for(const y of [21,130]) for(let x=17;x<45;x+=9) {
      plate([[x,y],[x+4,y],[x-2,y+7],[x-6,y+7]],'#bd864e');
    }
  }
  for(let y=0;y<156;y+=4) {
    const x=seam(y);
    const outer=arcane?'#331e39':'#271e27', trim=arcane?'#ae788a':'#b78354';
    rect(arcane?x:x-8,y,8,4,outer);
    rect(arcane?x+2:x-4,y,2,4,trim);
    if (y%24<8) rect(arcane?x+4:x-6,y,2,4,arcane?'#ddb0e0':'#78bec6');
  }
  ctx.restore();
}

export function paintTerrain(ctx, name) {
  const theme=themes[name];
  ctx.save();
  ctx.scale(ctx.canvas.width/320,ctx.canvas.height/156);
  const sky=ctx.createLinearGradient(0,0,0,59);
  sky.addColorStop(0,theme.sky);
  sky.addColorStop(1,theme.horizon);
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,320,62);
  for (let i=0;i<24;i++) {
    const x=i*15-12, height=11+(i*29+13)%35;
    const y=55-height;
    if (name==='MINES') {
      ctx.fillStyle=i%3===0?'#4b2930':theme.dark;
      ctx.fillRect(x,y,12+(i%3)*3,height);
      ctx.fillRect(x+5,y-6,3,6);
      ctx.fillStyle=theme.light;
      for (let row=y+5;row<48;row+=7) ctx.fillRect(x+3,row,i%3===0?5:2,1);
    } else if (name==='RUINS') {
      polygon(ctx,[[x,56],[x+2,y+6],[x+7,y],[x+11,y+3],[x+14,56]],i%2?theme.dark:'#3f364f');
      if (i%4===0) polygon(ctx,[[x+3,54],[x+8,y+9],[x+14,54]],'#807094');
    } else {
      polygon(ctx,[[x-14,57],[x+4,y+3],[x+13,y+12],[x+28,57]],i%2?'#23434e':'#36565d');
      ctx.fillStyle='#203745';
      ctx.fillRect(x+5,y+21,2,35);
    }
  }
  ctx.fillStyle=theme.dark;ctx.fillRect(0,53,320,8);
  ctx.fillStyle=theme.light;ctx.globalAlpha=.55;ctx.fillRect(0,55,320,1);ctx.globalAlpha=1;
  ctx.fillStyle=theme.floor;ctx.fillRect(0,61,320,95);
  for (let row=0,y=61;y<156;y+=7+row*.7,row++) {
    const step=16+row*3;
    for (let column=0,x=(row%2?-step/2:0);x<320;x+=step,column++) {
      ctx.fillStyle=(column*13+row*7)%5===0?theme.seam:theme.dark;
      ctx.globalAlpha=.25+(column*13+row*7)%4*.10;
      ctx.fillRect(Math.round(x)+1,Math.round(y)+1,step-2,6+row*.7);
      ctx.fillStyle=theme.light;
      ctx.globalAlpha=.14;ctx.fillRect(Math.round(x)+1,Math.round(y)+1,step-4,1);
    }
  }
  ctx.globalAlpha=1;
  const edge=ctx.createRadialGradient(160,97,30,160,97,172);
  edge.addColorStop(0,'#0000');edge.addColorStop(1,'#0c0b1799');
  ctx.fillStyle=edge;ctx.fillRect(0,0,320,156);
  if (name==='MINES') {
    for (const side of [-1,1]) for (let y=66;y<153;y+=9) {
      const x=160+side*(45+(y-66)*.14);
      polygon(ctx,[[x-3,y+4],[x,y],[x+4,y],[x+1,y+4]],'#ab6b34');
    }
  }
  ctx.restore();
}

export function paintLandmarks(ctx,state,time,reduced) {
  for (const {x,y,radius,shape} of state.cover??[]) {
    const py=floorY(y);
    const r=radius;
    const height=[15,24,11][shape];
    const boundary=[[-.9,.13],[-.65,-.55],[.13,-.69],[.87,-.31],[.95,.31],[.18,.69],[-.65,.56]];
    const base=boundary.map(([a,b])=>[x+a*r,py+b*r]);
    const top=base.map(([a,b],i)=>[a+((i+shape)%3-1)*1.8,b-height+(i%2)*2]);
    polygon(ctx,base.map(([a,b])=>[a+3,b+2]),'#131522a0');
    for (const i of [0,1,2,3,4,5,6]) {
      const next=(i+1)%base.length;
      polygon(ctx,[top[i],top[next],base[next],base[i]],['#353346','#443c54','#504960','#524e63','#716781','#605570','#494056'][i]);
    }
    polygon(ctx,top,'#92869d');
    polygon(ctx,[top[0],top[1],top[2],[x+2,py-height]],'#b9a8bb');
    polygon(ctx,[[x+1,py+4],[x-1,py-6],[x+4,py-12],[x+5,py-9],[x+1,py-4]],'#b58dd9');
  }
  for (const {x,y,radius,progress} of state.mines??[]) {
    const py=floorY(y);
    if (progress>=0) {
      ctx.beginPath();ctx.ellipse(x,py,radius,radius*.73,0,0,2*Math.PI);
      ctx.fillStyle='#ff3c493a';ctx.fill();
      ctx.lineWidth=1.4;ctx.strokeStyle='#ff5964';ctx.stroke();
      ctx.beginPath();ctx.ellipse(x,py,radius*progress,radius*.73*progress,0,0,2*Math.PI);
      ctx.fillStyle='#ff495b68';ctx.fill();
    }
    polygon(ctx,[[x-6,py],[x-3,py-4],[x+4,py-4],[x+6,py],[x+3,py+3],[x-3,py+3]],'#151725');
    ctx.fillStyle=progress>=0?'#fff1bb':reduced||Math.sin(time*3)>0?'#e19a54':'#8e5044';
    ctx.fillRect(Math.round(x)-2,Math.round(py)-2,5,2);
  }
  if (state.arena==='FOG') {
    for(let i=0;i<6;i++) {
      const x=(i*67+(reduced?0:time*(4+i%3)))%425-45;
      const y=47+i*17;
      ctx.save();ctx.translate(x,y);ctx.scale(1,.21);
      const fog=ctx.createRadialGradient(0,0,0,0,0,97);
      fog.addColorStop(0,'#bedbd849');fog.addColorStop(1,'#a9d8d800');
      ctx.fillStyle=fog;ctx.fillRect(-97,-97,194,194);ctx.restore();
    }
  }
}
