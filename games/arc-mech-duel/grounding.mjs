import {grounding as originalGrounding} from './visuals.mjs?v=1.2.4';

/* Sprite shadows and waterline reflections. Source frames are immutable. */
const surfaces=new WeakMap();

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

export function grounding(ctx,art,anchor,fit,x,y,dir,height,time,terrain) {
  // Keep the stronger water reflections at full precision. Mines have no reflection.
  if(terrain==='FOG' || terrain==='MINES') {
    return originalGrounding(ctx,art,anchor,fit,x,y,dir,height,time,terrain);
  }
  const surface=surfaces.get(art)??makeSurface(art);
  const scale=Math.max(.28,1-height/34);
  ctx.save();
  ctx.translate(x,y);
  ctx.save();
  ctx.globalAlpha*=.35*scale;
  ctx.transform(dir,0,(160-x)*.0035,-.31*scale,0,0);
  ctx.drawImage(surface.shadow,-anchor*fit,-78*fit,88*fit,88*fit);
  ctx.restore();
  if(height<9) {
    const reflection=surface.reflection??=reflectionOf(art);
    ctx.save();
    ctx.scale(dir,-.53);
    ctx.globalAlpha*=scale*(terrain==='RUINS'?.58:.86);
    // Adjacent bands at the same offset share one draw without flattening waves.
    let start=0,offset=0;
    for(let i=3;i<=78;i+=3) {
      const next=Math.round(Math.sin(i*13+time*2.5)*i*.022)*.5;
      if(i<78 && next===offset) continue;
      ctx.drawImage(reflection,0,78-i,88,i-start,-anchor*fit+offset,-i*fit-height,88*fit,(i-start)*fit);
      start=i;
      offset=next;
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
