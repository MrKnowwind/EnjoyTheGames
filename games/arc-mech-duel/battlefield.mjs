import {mineArt, seal} from './visuals.mjs?v=1.2.0';
import {discharge} from './discharge.mjs?v=arcs';
import {floorY} from './combat-effects.mjs?v=1.2.0';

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

const rockProfiles = [
  {foot:[[-.62,-.71],[.42,-.75],[.92,-.23],[.86,.51],[.22,.91],[-.64,.72],[-.96,.17]], height:.86, breaks:[0,.02,.04,0,.12,.10,.20]},
  {foot:[[-.55,-.75],[.43,-.8],[.92,-.30],[.85,.48],[.35,.86],[-.49,.86],[-.92,.37],[-.94,-.28]], height:1.10, breaks:[.15,.04,.25,.09,0,.04,.18,.31]},
  {foot:[[-.48,-.77],[.25,-.86],[.76,-.58],[.97,.01],[.54,.74],[-.17,.81],[-.89,.40],[-.91,-.24]], height:.61, breaks:[.03,.12,0,.06,.17,.10,.21,.26]},
  {foot:[[-.79,-.27],[-.40,-.71],[.33,-.74],[.92,-.30],[.96,.36],[.24,.74],[-.59,.80],[-.96,.38]], height:.93, breaks:[.39,.18,0,.23,.37,.49,.45,.54]},
];

function stoneTexture(ctx,points,seed,count,colors) {
  const xs=points.map(point=>point[0]), ys=points.map(point=>point[1]);
  const left=Math.min(...xs), top=Math.min(...ys);
  const width=Math.max(...xs)-left, height=Math.max(...ys)-top;
  ctx.save();
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();ctx.clip();
  for (let i=0;i<count;i++) {
    const x=left+((i*37+seed*19)%101)/101*width;
    const y=top+((i*61+seed*23)%103)/103*height;
    ctx.fillStyle=colors[i%colors.length];
    ctx.fillRect(Math.floor(x),Math.floor(y),i%6===0?3:1,i%5===0?2:1);
  }
  ctx.restore();
}

function makeCoverArt(radius,shape) {
  const margin=Math.ceil(radius)+5;
  const canvas=Object.assign(document.createElement('canvas'),{width:margin*2+6,height:margin*3});
  const ctx=canvas.getContext('2d');
  const y=margin*2;
  const profile=rockProfiles[shape];
  const base=profile.foot.map(([x,depth])=>[Math.round(margin+x*radius),Math.round(y+depth*radius*.73)]);
  const top=profile.foot.map(([x,depth],i)=>[
    Math.round(margin+x*radius*.79-radius*.09),
    Math.round(y+depth*radius*.73*.79-radius*(profile.height-profile.breaks[i])),
  ]);
  // Walkable ground uses a compressed depth axis; elevation stays vertical.
  polygon(ctx,base.map(([x,dy])=>[x+4,dy+3]),'#24282069');
  polygon(ctx,base.map(([x,dy])=>[x+2,dy+1]),'#28271eaa');
  for(let i=0;i<5;i++){
    const x=Math.round(margin+radius*(i<2?-.87-i*.11:.62+i*.10));
    const py=Math.round(y+radius*(.34+(i*3%5)*.12));
    polygon(ctx,[[x-2,py],[x,py-2],[x+2+i%2,py-1],[x+3,py+1],[x,py+2]],'#4a4938');
    ctx.fillStyle=i%2?'#92917a':'#797c60';ctx.fillRect(x-1,py-1,2,1);
  }
  polygon(ctx,base,'#3e3b32');
  for(let i=0;i<base.length;i++) {
    const next=(i+1)%base.length;
    if (base[next][0]>=base[i][0]) continue;
    const face=['#475b53','#344748','#273941'][(i+shape)%3];
    const surface=[top[i],top[next],base[next],base[i]];
    polygon(ctx,surface,face);
    stoneTexture(ctx,surface,i+shape*7,Math.ceil(radius*1.45),['#d4c6a42d','#28271d42','#a3a18743','#434c3045']);
    const [ax,ay]=base[i], [bx,by]=base[next];
    polygon(ctx,[[ax,ay-2],[bx,by-2],[bx,by],[ax,ay]],'#192e37');
    const [tx,ty]=top[i],[ux,uy]=top[next];
    const fracture=[[.05,.58],[.37,.63],[.55,.55],[.63,.68],[.97,.64]].map(([across,down])=>{
      const x=tx+(ux-tx)*across, z=ty+(uy-ty)*across;
      return [Math.round(x+(ax+(bx-ax)*across-x)*down),Math.round(z+(ay+(by-ay)*across-z)*down)];
    });
    ctx.beginPath();fracture.forEach(([x,z],j)=>j?ctx.lineTo(x,z):ctx.moveTo(x,z));
    ctx.strokeStyle='#28291f7d';ctx.lineWidth=.85;ctx.stroke();
    if (ax-bx>5) {
      for(let fleck=0;fleck<5;fleck++) {
        const along=(fleck+1)/6, up=.24+(fleck*7+i)%6*.102;
        const groundX=ax+(bx-ax)*along, groundY=ay+(by-ay)*along;
        const capX=top[i][0]+(top[next][0]-top[i][0])*along;
        const capY=top[i][1]+(top[next][1]-top[i][1])*along;
        ctx.fillStyle=fleck%2?'#9b8b6c':'#4e4b3b';
        ctx.fillRect(Math.round(groundX+(capX-groundX)*up),Math.round(groundY+(capY-groundY)*up),1+fleck%2,1);
      }
    }
  }
  const split=[Math.round(margin-radius*.17),Math.round(y-radius*(profile.height+.13))];
  polygon(ctx,top,'#587769');
  polygon(ctx,[top.at(-1),top[0],top[1],split],'#97ad7a');
  polygon(ctx,[top[1],top[2],top[3],split],'#799373');
  polygon(ctx,[split,top[3],top[4],top[5]],'#526e65');
  stoneTexture(ctx,top,shape*9+3,Math.ceil(radius*3),['#e7dbb46e','#59544358','#8a8f5a76','#c1b79868']);
  const moss=[top[0],top[1],split,top.at(-1)];
  stoneTexture(ctx,moss,shape+16,Math.ceil(radius*1.45),['#656d438f','#9093509b','#b0ac6b81']);
  ctx.fillStyle='#62644a';
  ctx.fillRect(split[0],split[1],2,1);ctx.fillRect(split[0]+2,split[1]+1,2,1);
  ctx.fillRect(split[0]+3,split[1]+2,1,2);ctx.fillRect(split[0]+4,split[1]+4,2,1);
  ctx.fillStyle='#76764e';ctx.fillRect(top[0][0]+2,top[0][1]+2,3,1);
  // Paint chipped ledges on the native pixel grid, following the actual cover profile.
  const pixel=(x,y,c,w=1,h=1)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
  for(let n=0;n<top.length;n++){
    const [ax,ay]=top[n], [bx,by]=top[(n+1)%top.length];
    const span=Math.max(Math.abs(ax-bx),Math.abs(ay-by),1);
    for(let i=0;i<=span;i++){
      const u=i/span, x=ax+u*(bx-ax), z=ay+u*(by-ay);
      const chip=(i*13+shape+n*5)%17;
      pixel(x,z+1,'#243a42',1,2);
      pixel(x,z,chip<3?'#587161':n%3?'#b2c592':'#d3d6a2');
      if(chip<5){
        pixel(x-1,z-2,'#355840',3,2);
        pixel(x,z-3,'#8fa64a',2,1);
        if(chip===1) pixel(x,z-4,'#c6d77b');
      }
    }
    if(bx>=ax)continue;
    const length=Math.max(1,Math.round((base[n][1]-ay)*.83));
    let offset=0;
    for(let k=1;k<length;k++){
      if(k%3===0)offset+=Math.sign(Math.sin(k*3.7+n));
      const x=ax+(base[n][0]-ax)*k/length+offset;
      pixel(x,ay+k,'#192937',2,1);
      pixel(x-1,ay+k,k%5?'#859179':'#536b63');
      if(k===Math.floor(length*.5))for(let j=1;j<6;j++)pixel(x+j,ay+k-Math.floor(j/2),'#253947');
    }
  }
  for(let j=0;j<radius;j++){
    const a=(shape+1)*7+j*2.4;
    const x=margin+Math.cos(a)*radius*.58, z=y-radius*profile.height+Math.sin(a)*radius*.29;
    pixel(x,z,'#47634f',2,1);
    pixel(x,z-1,j%3?'#839f5c':'#bcc879');
  }
  return {canvas,anchorX:margin,anchorY:y};
}

const coverArt = new Map();
export function paintCover(ctx,{x,y,radius,shape}) {
  const key=radius+'-'+shape;
  if(!coverArt.has(key)) coverArt.set(key,makeCoverArt(radius*2,shape));
  const {canvas,anchorX,anchorY}=coverArt.get(key);
  ctx.drawImage(canvas,Math.round(x)-anchorX/2,Math.round(floorY(y))-anchorY/2,canvas.width/2,canvas.height/2);
}

export function makeFogSight(ctx) {
  const mask=Object.assign(document.createElement('canvas'),{width:640,height:312});
  const shade=mask.getContext('2d');
  shade.scale(2,2);
  const night=Object.assign(document.createElement('canvas'),{width:mask.width,height:mask.height});
  const darkness=night.getContext('2d');
  const light=Object.assign(document.createElement('canvas'),{width:96,height:96});
  const lamp=light.getContext('2d');
  const falloff=lamp.createRadialGradient(48,48,0,48,48,48);
  falloff.addColorStop(0,'#fff');
  falloff.addColorStop(.2,'#fffffffa');
  falloff.addColorStop(.4,'#ffffffcc');
  falloff.addColorStop(.62,'#ffffff80');
  falloff.addColorStop(.82,'#ffffff30');
  falloff.addColorStop(.95,'#ffffff06');
  falloff.addColorStop(1,'#ffffff00');
  lamp.fillStyle=falloff;
  lamp.fillRect(0,0,96,96);

  return function paintSight(radius, units, positionX, supports, bolts) {
    const height=radius*.73;
    shade.clearRect(0,0,320,156);
    shade.save();
    for(const unit of units) {
      if(unit.hp<=0 || unit.treasure) continue;
      const x=positionX(unit), y=floorY(unit.y);
      shade.drawImage(light,x-radius,y-height,radius*2,height*2);
      const scout=unit.vine??unit.mortarScout;
      if (scout?.sight) {
        const tipY=floorY(scout.y), tipHeight=scout.sight*.73;
        shade.drawImage(light,scout.x-scout.sight,tipY-tipHeight,scout.sight*2,tipHeight*2);
      }
    }
    for (const support of supports) if (support.item==='SPOTLIGHT') {
      const beam=support.radius*1.27, rise=beam*.73;
      shade.drawImage(light,support.x-beam,floorY(support.y)-rise,beam*2,rise*2);
    }
    for (const bolt of bolts) {
      if (!bolt.landed) continue;
      const beam=bolt.lightRadius, rise=beam*.73;
      if (beam<=0) continue;
      shade.globalAlpha=Math.min(1,beam/12);
      shade.drawImage(light,bolt.x-beam,floorY(bolt.y)-rise,beam*2,rise*2);
    }
    shade.globalAlpha=1;
    shade.clearRect(0,0,320,52); // The harbor floor starts at row 104 of the 640 × 312 backdrop.

    // Lift the deep night tint around light sources before adding their glow.
    darkness.globalCompositeOperation='copy';
    const tint=darkness.createLinearGradient(0,57,0,128);
    tint.addColorStop(0,'#0a062018');tint.addColorStop(1,'#05042391');darkness.fillStyle=tint;
    darkness.fillRect(0,0,night.width,night.height);
    darkness.globalCompositeOperation='destination-out';
    darkness.drawImage(mask,0,0);
    ctx.drawImage(night,0,0,320,156);

    // Tint overlapping lights together so a crowded formation stays softly lit.
    shade.globalCompositeOperation='source-in';
    shade.fillStyle='#83b7dc64';
    shade.fillRect(0,0,320,156);
    shade.globalCompositeOperation='destination-over';
    shade.fillStyle='#08102136';
    shade.fillRect(0,0,320,156);
    shade.restore();
    ctx.drawImage(mask,0,0,320,156);
  };
}

export function paintWeatherGround(ctx,bolts) {
  for (const {x,y,age,landed,radius} of bolts) {
    if (landed) continue;
    const ground=floorY(y);
    ctx.beginPath();
    ctx.ellipse(x,ground,radius,radius*.73,0,0,Math.PI*2);
    ctx.fillStyle='#ff384335';
    ctx.fill();
    ctx.strokeStyle='#ff7a78';
    ctx.lineWidth=1;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x,ground,radius,radius*.73,0,-Math.PI/2,-Math.PI/2+(1+age)*Math.PI*2);
    ctx.strokeStyle='#ffceba';
    ctx.lineWidth=1.6;
    ctx.stroke();
  }
}

let sandClouds;

function makeSandCloud(tint,lobes) {
  const cloud=document.createElement('canvas');
  cloud.width=96;
  cloud.height=32;
  const dust=cloud.getContext('2d');
  // Bake overlapping soft edges once. Moving clouds only need a scaled blit.
  for (const [x,y,rx,ry,alpha] of lobes) {
    dust.save();
    dust.translate(x,y);
    dust.scale(rx,ry);
    const edge=dust.createRadialGradient(0,0,0,0,0,1);
    edge.addColorStop(0,`rgba(${tint},${alpha})`);
    edge.addColorStop(.54,`rgba(${tint},${alpha*.46})`);
    edge.addColorStop(1,`rgba(${tint},0)`);
    dust.fillStyle=edge;
    dust.fillRect(-1,-1,2,2);
    dust.restore();
  }
  return cloud;
}

function paintSandstorm(ctx,time,windAngle,reduced) {
  sandClouds ??= [
    makeSandCloud('201,154,102',[[26,18,25,10,.44],[48,15,26,13,.50],[67,16,27,9,.29],[45,22,32,9,.21]]),
    makeSandCloud('228,183,124',[[25,19,23,8,.29],[43,16,29,13,.41],[66,14,22,10,.43],[62,21,30,9,.23]]),
  ];
  const horizontal=Math.cos(windAngle);
  const direction=(Math.abs(horizontal)>.01?horizontal:-Math.sin(windAngle))<0?-1:1;
  const flow=reduced?0:time*direction;
  const wrap=(x,span)=>((x%span)+span)%span;
  for (let index=0;index<11;index++) {
    const layer=index%2;
    const width=112+index%3*17+layer*13;
    const height=23+index%4*4;
    const x=wrap(index*83+flow*(19+layer*11+index%3*3),320+width)-width;
    const y=42+index*9+(index%3-1)*4;
    ctx.globalAlpha=layer?.62:.47;
    ctx.drawImage(sandClouds[layer],x,y,width,height);
  }
  ctx.globalAlpha=1;
  for (let layer=0;layer<2;layer++) {
    ctx.fillStyle=layer?'#f5d6a76b':'#e0b78048';
    for (let index=0;index<(reduced?10:24);index++) {
      const x=Math.floor(wrap(index*97+layer*39+flow*(61+layer*40+index%4*8),352))-16;
      const y=40+(index*43+layer*29)%116;
      const length=1+index%4*(layer+1);
      const offset=Math.sin(time*(reduced?0:2)+index)*3;
      ctx.fillRect(x,y+offset,length,.6);
      if(index%4===0){
        ctx.fillRect(x-direction*length,y+offset+1,length*.65,.5);
        ctx.fillRect(x-direction*length*2,y+offset+2,1,.5);
      }
    }
  }
}

export function paintWeatherSky(ctx,state,time,reduced) {
  const {weather,windAngle,weatherBolts:bolts=[]}=state;
  if (weather==='CLEAR' || !weather) return;
  ctx.save();
  if (weather==='SANDSTORM') paintSandstorm(ctx,time,windAngle,reduced);
  if (weather==='THUNDERSTORM') {
    const dx=-4, dy=13;
    const charge=bolts.reduce((v,b)=>Math.max(v,b.landed?Math.max(0,1-b.age/.22):0),0);
    if(charge&&!reduced){
      ctx.globalAlpha=charge*.15;
      ctx.fillStyle='#bbdeff';
      ctx.fillRect(0,0,320,156);
      ctx.globalAlpha=1;
    }
    const drift=reduced?0:time*12;
    for (let layer=0;layer<2;layer++) {
      ctx.strokeStyle=layer?'#c5e4f265':'#a3c6dd44';
      ctx.lineWidth=layer?.8:.5;
      ctx.beginPath();
      for (let index=0;index<(reduced?19:53);index++) {
        const travel=drift*(1+layer*.38);
        const x=((index*97+layer*37+dx*travel)%354+354)%354-17;
        const y=((index*43+layer*19+dy*travel)%182+182)%182-13;
        ctx.moveTo(x,y);
        ctx.lineTo(x+dx*(.31+index%5*.13),y+dy*(.31+index%5*.13));
      }
      ctx.stroke();
    }
  }
  if (weather==='ECLIPSE') {
    const shade=ctx.createLinearGradient(0,0,0,156);
    shade.addColorStop(0,'#210d53a8');
    shade.addColorStop(.42,'#36165584');
    shade.addColorStop(1,'#18144662');
    ctx.fillStyle=shade;
    ctx.fillRect(0,0,320,156);
  }
  for (const {x,y,landed,age} of bolts) {
    if (!landed || age>.42) continue;
    const ground=floorY(y);
    ctx.globalAlpha=(1-age/.42)*(reduced?.58:1);
    discharge(ctx,x+12,0,x,ground,x*7+y,age/.42,'sky',reduced,1.36);
  }
  ctx.restore();
}

// Subtle material response beneath combatants. Each tile is a native half-world pixel.
function atmosphere(ctx,state,time,reduced) {
  const t=reduced?0:time;
  const {sin,cos,round}=Math;
  ctx.save();
  ctx.scale(.5,.5);
  const point=(x,y,color,w=1,h=1)=>{
    ctx.fillStyle=color;
    ctx.fillRect(round(x),round(y),w,h);
  };
  switch(state.arena) {
    case 'MINES':
      for(let i=0;i<30;i++){
        const q=(t*.52+i*.237)%1;
        const x=[214,449,585][i%3]+sin(i*28+q*4)*11+q*8;
        point(x,101-q*43,q<.4?'#ffde86b9':'#ff84498a',1,2);
        point(x,112+i%6,'#fd884734',3+i%7);
      }
      break;
    case 'RUINS':
      for(let i=0;i<19;i++){
        const q=(t*.083+i*.317)%1;
        const x=(i*177+q*50+9*sin(q*17+i))%640,y=25+q*214;
        point(x,y,'#294735ba',3);
        point(x+sin(i+t*2),y-1,'#c5ce6ea3',2);
      }
      break;
    case 'FOG':
      for(let i=0;i<62;i++){
        const d=(i*71)%177,x=[173,357,465][i%3]+sin(i*7+t*.49)*(12+d*.22);
        point(x,109+d,i%3===1?'#d7a6df29':'#ffab7324',2+round(4+4*sin(i+t*1.8)));
      }
      break;
    case 'COURTYARD':
      for(let i=0;i<16;i++){
        const x=i%2?94:547,a=t*.4+i*Math.PI/4;
        point(x+cos(a)*32,71+sin(a)*24,i%2?'#8feeffbf':'#f5b3ffbf',2);
      }
      break;
  }
  if(state.weather==='CLEAR'){
    for(let i=0;i<28;i++){
      const x=(i*77+t*3)%640,y=33+i*31%70+sin(t+i)*4;
      point(x,y,i%2?'#fff4c790':'#fcffce5c',i%3?1:2);
    }
  }
  if(state.weather==='THUNDERSTORM'){
    for(let i=0;i<50;i++){
      const q=(i*.39+t*1.62)%1,x=i*113%640,y=118+i*31%180;
      const w=round(5*q);
      if(q<.34)point(x-1,y-2,'#a2e3f583',1,2);
      if(q<.7){
        point(x-w,y,'#9bdaf470',2);
        point(x+w,y,'#9bdaf470',2);
        point(x-1,y+1,'#b1eaff40',3);
      }
    }
  }
  ctx.restore();
}

export function paintBattlefieldGround(ctx,state,time,reduced) {
  atmosphere(ctx,state,time,reduced);
  for (const {x,y,radius,progress} of state.mines??[]) {
    const py=floorY(y);
    if (progress>=0) {
      ctx.beginPath();ctx.ellipse(x,py,radius,radius*.73,0,0,2*Math.PI);
      ctx.fillStyle='#ff3c4934';ctx.fill();
      ctx.lineWidth=3;ctx.strokeStyle='#592332ce';ctx.stroke();
      ctx.lineWidth=1.4;ctx.strokeStyle='#ff7b75';ctx.stroke();
      ctx.beginPath();ctx.ellipse(x,py,radius*progress,radius*.73*progress,0,0,2*Math.PI);
      ctx.fillStyle='#ff495b74';ctx.fill();
    }
    const cx=Math.round(x), cy=Math.round(py);
    mineArt(ctx,cx,cy,reduced?0:time,progress);if(progress>=0)seal(ctx,x,py,radius,progress);
  }
  if (state.arena==='FOG') {
    for(let i=0;i<7;i++) {
      const drift=reduced?0:time*(4+i%3);
      const x=(i*73+drift)%464-72;
      const y=52+i*15+Math.sin(i*2)*4;
      ctx.save();ctx.translate(x,y);ctx.scale(1,i%2?.12:.19);
      const fog=ctx.createRadialGradient(0,0,0,0,0,111);
      fog.addColorStop(0,i%2?'#a6cbc744':'#b8d8d454');
      fog.addColorStop(.53,'#90b9bc26');fog.addColorStop(1,'#a9d8d800');
      ctx.fillStyle=fog;ctx.fillRect(-111,-111,222,222);ctx.restore();
    }
  }
}
