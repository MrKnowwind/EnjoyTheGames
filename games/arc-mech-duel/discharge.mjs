const spectra={
  plasma:['#2574fa','#53eaff','#f0ffff'],
  astral:['#993dff','#e592ff','#fff1c4'],
  squall:['#3963e5','#64e8dc','#eefffa'],
  sky:['#4351c8','#a4bbff','#ffffff']
};

// Keep the major bends stable between pulses. Twigs grow from actual vertices.
export function discharge(ctx,x,y,tx,ty,seed,t,type,still,weight=1) {
  if (t>=1) return;
  const dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy);
  if (len<1) return;
  const [halo,edge,core]=spectra[type];
  const phase=still?0:Math.floor(t*3);
  const n=Math.min(34,Math.max(5,Math.ceil(len/4.6)));
  const nx=-dy/len,ny=dx/len,spread=Math.min(11,len*.115);
  const main=new Path2D(), forks=new Path2D();
  main.moveTo(x,y);
  for(let i=1;i<n;i++) {
    const u=i/n;
    const bend=type==='astral'
      ? Math.sin(u*Math.PI)*.82+Math.sin(seed+u*16)*.26
      : Math.sin(seed+u*10)*.59+Math.sin(seed*7+u*23)*.29;
    const jitter=Math.sin(i*17.38+seed+phase*8.3)*.39;
    const offset=spread*(bend+jitter)*Math.sin(u*Math.PI);
    const px=x+dx*u+nx*offset,py=y+dy*u+ny*offset;
    main.lineTo(px,py);
    if(!still && i%5===2 && i<n-1 && len>23) {
      const branch=spread*(i%2?1:-1)*(1.25+.4*Math.cos(i+seed));
      forks.moveTo(px,py);
      for(let j=1;j<=4;j++) {
        const drift=j*spread*.31, split=branch*(j*.25+.12*Math.sin(seed+j*4+phase));
        forks.lineTo(px+nx*split+ny*drift,py+ny*split-nx*drift);
      }
    }
  }
  main.lineTo(tx,ty);
  ctx.save();
  ctx.lineJoin='round';
  ctx.lineCap='round';
  const a=ctx.globalAlpha*(1-t*t)*(still?.68:1);
  const width=weight*(still?1:1.15-.55*t+.13*Math.cos(t*11));
  function stroke(path,color,w,opacity) {
    ctx.globalAlpha=a*opacity;ctx.lineWidth=w*width;ctx.strokeStyle=color;ctx.stroke(path);
  }
  stroke(main,halo,8,.18);
  stroke(main,halo,4,.43);
  if(!still && len>23) {
    stroke(forks,halo,2,.44);
    stroke(forks,edge,.85,.95);
  }
  stroke(main,edge,2.3,.98);
  stroke(main,core,1.05,1);
  if(!still && weight>=.9) {
    ctx.globalAlpha=a;
    ctx.fillStyle=core;
    const r=weight*(2+6*(1-t)**3);
    ctx.fillRect(tx-r,ty-1,2*r,2);
    ctx.fillRect(tx-.7,ty-r,1.4,2*r);
  }
  ctx.restore();
}
