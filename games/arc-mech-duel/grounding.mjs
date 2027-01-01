/* Sprite shadows and waterline reflections. Source frames are immutable. */
const surfaces=new WeakMap();
const visibleRows=new WeakMap();

// Reuse pixels already read during sprite registration. Never read the GPU during combat.
export function registerReflection(art,pixels) {
  let first=3,last=88*78*4-1;
  while(first<=last && !pixels[first]) first+=4;
  while(last>=first && !pixels[last]) last-=4;
  visibleRows.set(art,{top:Math.floor(first/(88*4)),bottom:Math.floor(last/(88*4))+1});
}

function makeSurface(art) {
  const shadow=document.createElement('canvas');
  shadow.width=shadow.height=88;
  const brush=shadow.getContext('2d');
  brush.drawImage(art,0,0);
  brush.globalCompositeOperation='source-in';
  brush.fillStyle='#03091a';
  brush.fillRect(0,0,88,88);
  const surface={shadow};
  surfaces.set(art,surface);
  return surface;
}

// Bake only the vertical fade. The ripple displacement still runs every frame.
function reflectionOf(art) {
  const tile=document.createElement('canvas');
  tile.width=88;
  tile.height=78;
  const brush=tile.getContext('2d');
  for(let i=0;i<78;i+=3) {
    brush.globalAlpha=(.49-i*.0043)*(i%12===0?.69:1);
    brush.drawImage(art,0,75-i,88,3,0,75-i,88,3);
  }
  return tile;
}

export function prepareGrounding(art,terrain) {
  const surface=surfaces.get(art)??makeSurface(art);
  if(terrain!=='FOG' && terrain!=='MINES') surface.reflection??=reflectionOf(art);
}

// Every reflection in a frame follows the same wave, even for mirrored sprites.
const offsets=new Float32Array(26);
const ends=new Uint8Array(26);
let bandCount=0;
let waveTime,waveStrength;
function updateWave(time,strength) {
  if(time===waveTime && strength===waveStrength) return;
  waveTime=time;
  waveStrength=strength;
  for(let i=0;i<78;i+=3) offsets[i/3]=Math.round(Math.sin(i*13+time*2.5)*i*strength)*.5;
  if(strength===.022) {
    bandCount=0;
    for(let i=1;i<26;i++) {
      if(offsets[i]!==offsets[i-1]) ends[bandCount++]=i*3;
    }
    ends[bandCount++]=78;
  }
}

export function grounding(ctx,art,anchor,fit,x,y,dir,height,time,terrain) {
  const surface=surfaces.get(art)??makeSurface(art);
  const scale=Math.max(.28,1-height/34);
  ctx.save();
  ctx.translate(x,y);
  ctx.save();
  ctx.globalAlpha*=.35*scale;
  ctx.transform(dir,0,(160-x)*.0035,-.31*scale,0,0);
  ctx.drawImage(surface.shadow,-anchor*fit,-78*fit,88*fit,88*fit);
  ctx.restore();
  if(height<9 && terrain==='FOG') {
    updateWave(time,.046);
    ctx.save();
    ctx.scale(dir,-.66);
    const alpha=ctx.globalAlpha;
    for(let i=0;i<78;i+=3) {
      ctx.globalAlpha=alpha*(.49-i*.0043)*scale*(i%12===0?.69:1);
      ctx.drawImage(art,0,75-i,88,3,-anchor*fit+offsets[i/3],-(i+3)*fit-height,88*fit,3*fit);
    }
    ctx.restore();
  } else if(height<9 && terrain!=='MINES') {
    updateWave(time,.022);
    const reflection=surface.reflection??=reflectionOf(art);
    ctx.save();
    ctx.scale(dir,-.53);
    ctx.globalAlpha*=scale*(terrain==='RUINS'?.58:.86);
    // Adjacent bands at the same offset share one draw without flattening waves.
    const rows=visibleRows.get(art);
    let start=0;
    for(let k=0;k<bandCount;k++) {
      const end=ends[k];
      if(rows && 78-start<=rows.top) break;
      if(!rows || 78-end<rows.bottom) {
        ctx.drawImage(reflection,0,78-end,88,end-start,-anchor*fit+offsets[start/3],-end*fit-height,88*fit,(end-start)*fit);
      }
      start=end;
    }
    ctx.restore();
  }
  const opacity=ctx.globalAlpha;
  ctx.fillStyle='#040916';
  for(let j=0;j<3;j++) {
    ctx.globalAlpha=opacity*(.2+j*.17)*scale;
    ctx.beginPath();
    ctx.ellipse(0,0,fit*(34-j*7),fit*(6-j*2),0,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();
}
