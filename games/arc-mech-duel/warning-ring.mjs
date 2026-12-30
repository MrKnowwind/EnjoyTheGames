// Seconds from the visible warning to impact for fixed-duration attacks.
const seconds={GRENADIER:.62,STORM:.27,MORTAR:.52,GOLEM:.59,SPIDER:1,MINE:.7};
const tones=['#6ed5ff','#d19bff','#ff6761'];
const highlights=['#b8f4ff','#f1cdff','#ffbc59'];

export function warningRing(ctx,x,y,mark,reduced,overlap=false) {
  const {radius,side=2,quiet,talent}=mark;
  const p=Math.min(1,Math.max(0,mark.progress));
  const neutral=side===2;
  const color=tones[side];
  const duration=seconds[talent]??.8;
  const left=mark.left??(1-p)*duration;
  const urgent=!quiet && left<=Math.min(.15,duration*.35);
  const edge=urgent?highlights[side]:color;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(1,.73);
  // The outer circle is the hit area. Only the inner disk grows.
  ctx.beginPath();
  ctx.arc(0,0,radius,0,2*Math.PI);
  if(!overlap){
    ctx.fillStyle=color+(quiet?'14':neutral?'35':'25');
    ctx.fill();
  }
  ctx.strokeStyle=edge+(overlap?'a0':quiet?'9c':'f2');
  ctx.lineWidth=overlap?1:neutral?1.8:1.35;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0,0,radius*Math.sqrt(p),0,2*Math.PI);
  ctx.fillStyle=color+(overlap?'10':quiet?'20':neutral?'52':'38');
  ctx.fill();
  if(!overlap && !quiet){
    ctx.lineWidth=.85;
    ctx.strokeStyle=edge+'ae';
    ctx.stroke();
    const size=Math.min(2.5,radius*.13);
    const r=radius-size;
    ctx.lineWidth=1.3;
    ctx.strokeStyle=ctx.fillStyle=urgent?'#fff1bc':highlights[side];
    for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]]){
      ctx.beginPath();
      if(neutral){
        const d=r-size*(reduced?1:2*p);
        ctx.moveTo(a*(d-2*size),b*(d-2*size));
        ctx.lineTo(a*d-b*size,b*d+a*size);
        ctx.lineTo(a*d+b*size,b*d-a*size);
        ctx.closePath();
        ctx.fill();
      }else if(side===1){
        ctx.moveTo(a*(r-size),b*(r-size));
        ctx.lineTo(a*r-b*size,b*r+a*size);
        ctx.lineTo(a*radius,b*radius);
        ctx.lineTo(a*r+b*size,b*r-a*size);
        ctx.closePath();
        ctx.fill();
      }else{
        ctx.moveTo(a*radius,b*radius);
        ctx.lineTo(a*(r-size),b*(r-size));
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}
