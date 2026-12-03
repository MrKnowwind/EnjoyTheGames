const SIZE=32;
const FRAMES=9;
const TAU=2*Math.PI;
const clamp = n => Math.max(0,Math.min(1,n));

const ink={
  alloy:['#182d42','#285567','#61aab8','#a4e8e5','#dcf5e5'],
  ember:['#421e2a','#703040','#b45240','#ed9e59','#f8deb0'],
  violet:['#29203b','#4c3460','#8b5897','#cc90b4','#f7d4cc'],
  frost:['#263b5b','#3e6188','#7d9cbd','#b2d4d9','#e1ede2'],
  acid:['#292f2d','#444b36','#728153','#a9b471','#e0df96'],
  sage:['#253930','#38624c','#629870','#add0a0','#e2eed3'],
  gold:['#3b2430','#735042','#b88556','#edba79','#f7e2af'],
  blood:['#371c31','#6b2c40','#b24d56','#ee8470','#fbd0a1'],
};
const tones={arc:'alloy',panel:'alloy',flame:'ember',seal:'gold',ember:'ember',shieldHit:'alloy',
  impact:'gold',sweep:'gold',muzzle:'alloy',bloom:'sage',eclipse:'violet',ice:'frost',venom:'acid',
  debris:'gold',redSweep:'blood',holy:'gold',reticle:'alloy',shard:'alloy',mist:'acid',
  wardPanel:'violet',icePanel:'frost',petals:'violet',brightPanel:'gold'};

function raster(ctx) {
  const box=(x,y,w,h,tone)=>{
    ctx.fillStyle=tone;
    ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
  };
  function ray(x,y,tx,ty,tone,width=1) {
    x=Math.round(x); y=Math.round(y); tx=Math.round(tx); ty=Math.round(ty);
    const dx=Math.abs(tx-x), dy=-Math.abs(ty-y), sx=x<tx?1:-1, sy=y<ty?1:-1;
    let error=dx+dy;
    ctx.fillStyle=tone;
    for (;;) {
      ctx.fillRect(x,y,width,width);
      if(x===tx&&y===ty) break;
      const e=2*error;
      if(e>=dy){error+=dy;x+=sx;}
      if(e<=dx){error+=dx;y+=sy;}
    }
  }
  function polygon(points,tone) {
    const low=Math.max(0,Math.floor(Math.min(...points.map(p=>p[1]))));
    const high=Math.min(SIZE-1,Math.ceil(Math.max(...points.map(p=>p[1]))));
    ctx.fillStyle=tone;
    for(let y=low;y<=high;y++) {
      const cross=[];
      for(let i=0;i<points.length;i++) {
        const [x0,y0]=points[i], [x1,y1]=points[(i+1)%points.length];
        if((y0<=y&&y1>y)||(y1<=y&&y0>y)) cross.push(x0+(y-y0)*(x1-x0)/(y1-y0));
      }
      cross.sort((a,b)=>a-b);
      for(let i=1;i<cross.length;i+=2) ctx.fillRect(Math.ceil(cross[i-1]),y,Math.max(1,Math.floor(cross[i])-Math.ceil(cross[i-1])+1),1);
    }
  }
  function shape(test) {
    for(let y=0;y<SIZE;y++) for(let x=0;x<SIZE;x++) {
      const tone=test(x,y);
      if(tone){ctx.fillStyle=tone;ctx.fillRect(x,y,1,1);}
    }
  }
  return {box,ray,polygon,shape};
}

function sparks({ray,box,polygon},p,c,type) {
  const long=type==='holy'?4:type==='shieldHit'?5:7;
  const reach=7+8*Math.sin(p*Math.PI*.79);
  for(let i=0;i<long;i++) {
    const a=i*TAU/long+(type==='holy'?0:.34);
    const length=reach*(.56+(i*7%5)*.10);
    const end=[16+Math.cos(a)*length,16+Math.sin(a)*length];
    const elbow=[16+Math.cos(a+.33)*length*.52,16+Math.sin(a+.33)*length*.52];
    ray(16,16,...elbow,c[1],4); ray(...elbow,...end,c[1],3);
    ray(16,16,...elbow,c[3],2); ray(...elbow,...end,c[3]);
    if(p>.24) box(end[0]+Math.cos(a)*(p*5+1),end[1]+Math.sin(a)*(p*5+1),i%3===0?2:1,1,c[2]);
  }
  const r=5-2*p;
  polygon([[16-r,16],[16,16-r],[16+r,16],[16,16+r]],c[4]);
}

function slash({shape},p,c) {
  shape((x,y)=>{
    const dx=x-13.5, dy=y-17;
    const r=Math.hypot(dx,dy*.9), a=Math.atan2(dy*.9,dx);
    const front=-1.8+p*1.45, tail=front-1.92+p*.30;
    const relative=(a-tail+TAU)%TAU;
    const width=(2.5+4*Math.sin(p*Math.PI))*Math.sin(Math.PI*relative/(front-tail));
    const edge=13+2*p;
    if(relative>front-tail || r>edge || r<edge-width) return;
    return r>edge-1.2?c[1]:r>edge-2.5?c[4]:r>edge-3.5?c[3]:c[2];
  });
}

function flame({box},p,c,type) {
  const small=type==='ember';
  const wave=Math.sin(TAU*p);
  for(const [n,x] of (small?[11,22]:[9,16,23]).entries()) {
    const h=(small?11:n===1?25:15)+Math.round(Math.sin(TAU*p+n*1.62)*3);
    const start=29-h;
    for(let y=start;y<=29;y++) {
      const t=(y-start)/Math.max(1,h);
      const center=x+Math.sin(t*8-p*TAU+n*1.2)*(1-t)*3+wave;
      const r=t<.22?1:1+Math.sin(t*2)*4.5;
      box(center-r,y,2*r,1,c[0]);
      if(t>.10) box(center-r+1,y,Math.max(1,2*r-2),1,c[2]);
      if(t>.25) box(center-r*.44,y,Math.max(1,r*.90),1,c[t>.70?4:3]);
    }
    box(x+Math.sin(n+p*6)*3,Math.max(1,start-3-Math.floor(p*4)),1,2,c[3]);
  }
}

function crystal({polygon,ray},p,c,wide) {
  const height=17+Math.round(Math.sin(p*Math.PI)*8);
  for(const [n,x] of (wide?[8,16,24]:[13,21]).entries()) {
    const h=height-(n%2?0:6), d=n===0?-4:3;
    polygon([[x-4,27],[x+d,27-h],[x+6,24-h*.28],[x+4,28]],c[0]);
    polygon([[x-3,26],[x+d,29-h],[x+4,24-h*.28],[x,26]],c[2]);
    ray(x+d,29-h,x-1,24,c[3],2);
    ray(x-1,24,x+3,25-h*.28,c[4],1);
  }
}

function spores({shape},p,c,type) {
  const breath=Math.sin(p*TAU);
  const lobes=Array.from({length:type==='mist'?5:4},(_,i)=>{
    const a=i*2.39+p*.43;
    return [16+Math.cos(a)*(6+i*.53),16+Math.sin(a)*(6+i*.31)-breath*.70,type==='mist'?7+i*.13:3.7+(i%2)*1.8];
  });
  shape((x,y)=>{
    let depth=-2, light=0;
    for(const [cx,cy,r] of lobes) {
      const v=1-Math.hypot(x-cx,(y-cy)*1.16)/r;
      if(v>depth){depth=v;light=((x<cx&&y<cy)?1:0);}
    }
    if(depth<0) return;
    if(type==='mist' && (x+y+Math.round(p*4))%4===0 && depth<.33) return;
    return depth<.16?c[0]:depth<.42?c[1]:c[2+light];
  });
}

function panel({polygon,ray,box},p,c,type) {
  const tech=type==='panel', top=tech?4:2, notch=tech?5:4;
  const rim=[[6,top+5],[14,top],[23,top+3],[27,10],[27,21],[22,26],[14,30],[6,25],[4,18],[4,11]];
  polygon(rim,c[0]);
  polygon([[7,10],[15,top+2],[23,top+6],[25,11],[25,20],[21,24],[14,27],[8,23],[6,18],[6,12]],c[1]);
  polygon([[9,12],[15,top+3],[22,top+7],[23,19],[21,23],[14,26],[9,21]],c[2]);
  ray(7,10,14,top+1,c[3]); ray(14,top+1,22,top+4,c[4]);
  ray(22,top+4,25,10,c[3]); ray(6,18,8,23,c[3]);
  ray(10,12,21,19,c[1]); ray(12,11,23,18,c[3]);
  const glint=13+Math.round(Math.sin(TAU*p)*5);
  if(tech) {
    box(23,glint,4,3,c[0]); box(24,glint,2,2,c[4]);
    ray(13,top+notch,9,18,c[3]); box(13,23,2,2,c[4]);
  } else {
    polygon([[16,glint-4],[19,glint],[16,glint+4],[13,glint]],c[3]);
    box(15,glint-1,2,2,c[4]); ray(7,19,14,27,c[3]);
  }
}

function leaves({polygon,ray,box},p,c,rose) {
  const r=7+6*Math.sin(p*Math.PI);
  for(let i=0;i<5;i++) {
    const a=i*TAU/5-1.57+(rose?p*.40:0);
    const tx=16+Math.cos(a)*r, ty=17+Math.sin(a)*r;
    const px=-Math.sin(a)*4, py=Math.cos(a)*4;
    polygon([[16,18],[tx+px,ty+py],[tx,ty-2],[tx-px,ty-py]],c[0]);
    polygon([[16,17],[tx+px*.65,ty+py*.65],[tx,ty],[tx-px*.65,ty-py*.65]],c[2]);
    ray(16,17,tx,ty,c[3]);
  }
  box(15,16,3,3,c[4]);
}

function geometry(brush,p,c,type) {
  const {box,ray,polygon,shape}=brush;
  switch(type) {
    case 'impact': case 'holy': case 'arc': case 'shieldHit': sparks(brush,p,c,type); return;
    case 'sweep': case 'redSweep': slash(brush,p,c); return;
    case 'flame': case 'ember': flame(brush,p,c,type); return;
    case 'ice': case 'shard': crystal(brush,p,c,type==='ice'); return;
    case 'venom': case 'mist': spores(brush,p,c,type); return;
    case 'panel': case 'wardPanel': case 'icePanel': case 'brightPanel': panel(brush,p,c,type); return;
    case 'bloom': case 'petals': leaves(brush,p,c,type==='petals'); return;
    case 'eclipse':
      shape((x,y)=>{
        const r=Math.hypot(x-16,y-16), cut=Math.hypot(x-18-p*3,y-13);
        if(r>13 || (cut<9.4 && r<10.2))return;
        return r<10.8?c[0]:cut>10.7?c[r<12?3:1]:c[2];
      });
      for(let i=0;i<4;i++) {
        const a=i*TAU/4+p*.44, x=16+Math.cos(a)*13, y=16+Math.sin(a)*13;
        box(x-1,y,3,1,c[4]); box(x,y-1,1,3,c[3]);
      }
      return;
    case 'reticle': {
      const r=9+Math.round(Math.sin(p*Math.PI)*4);
      for(const dx of [-1,1]) for(const dy of [-1,1]) {
        const x=16+dx*r,y=16+dy*r;
        ray(x,y,x-dx*6,y,c[1],3); ray(x,y,x,y-dy*6,c[1],3);
        ray(x+1,y+1,x-dx*5,y+1,c[3]); ray(x+1,y+1,x+1,y-dy*5,c[3]);
      }
      box(15,15,3,3,c[4]); return;
    }
    case 'seal':
      shape((x,y)=>{
        const r=Math.hypot(x-16,y-16), a=Math.atan2(y-16,x-16)+p*.26;
        if(r>15.2 || (r<13 && r>10.8 && Math.cos(a*7)<.6))return;
        if(r>13.4 || (r>9.2&&r<10.8) || (r<8&&r>2&&Math.cos(a*6)>.52))return c[r>14.5?1:3];
      });
      return;
    case 'muzzle': {
      const tail=3+8*p, nose=29-3*p;
      polygon([[tail,12],[13,11],[19,6],[22,12],[nose,16],[21,20],[18,25],[12,20],[tail,20]],c[0]);
      polygon([[tail,14],[14,14],[19,10],[20,14],[nose-1,16],[21,18],[19,21],[14,18],[tail,18]],c[2]);
      ray(tail+1,16,nose-4,16,c[4],2);
      box(tail-3,12,2,2,c[3]); box(tail-4,21,3,1,c[2]); return;
    }
    case 'debris':
      for(let i=0;i<6;i++) {
        const dx=(i-2.5)*(2.5+2*p), y=25-Math.sin(p*Math.PI)*(5+i%3*3)-(i%2)*2;
        const x=16+dx, r=2+i%3;
        polygon([[x-r,y],[x-2,y-r],[x+r,y-r+2],[x+r,y+1],[x,y+2]],c[0]);
        ray(x-r+1,y-1,x+r-1,y-r+1,c[2],2);
        box(x-1,y-r+1,2,1,c[3]);
      }
      return;
  }
}

export function makePixelEffects() {
  const cache=new Map();
  function frame(name,phase) {
    const step=Math.round(clamp(phase)*(FRAMES-1));
    const key=name+':'+step;
    let image=cache.get(key);
    if(!image) {
      image=document.createElement('canvas');
      image.width=SIZE; image.height=SIZE;
      geometry(raster(image.getContext('2d')),step/(FRAMES-1),ink[tones[name]??'gold'],name);
      cache.set(key,image);
    }
    return image;
  }
  return {frame};
}
