const rad=Math.PI/180;
const css=n=>'#'+((n<<8|n>>>24)>>>0).toString(16).padStart(8,'0');
const measure=document.createElement('canvas').getContext('2d');
class StudioPaint{
  textSize=16;
  set color(c){this.argb=c;this.alpha=c>>>24}
  get color(){return this.argb}
  get font(){return (this.typeface==='sans-serif-medium'?500:900)+' '+this.textSize+'px system-ui,sans-serif'}
  measureText(s){measure.font=this.font;return measure.measureText(s).width}
  ascent(){return -.87*this.textSize}
  descent(){return .23*this.textSize}
}
class StudioPath extends Path2D{close(){this.closePath()}}
const ghosts=new WeakMap();
class StudioCanvas{
  constructor(canvas){this.g=canvas.getContext('2d')}
  save(){this.g.save()}
  restore(){this.g.restore()}
  scale(x,y){this.g.scale(x,y)}
  rotate(a){this.g.rotate(a*rad)}
  translate(x,y){this.g.translate(x,y)}
  saveLayerAlpha(l,t,r,b,alpha){
    const g=this.base=this.g;
    if(!this.layer){
      const canvas=document.createElement('canvas');
      canvas.width=g.canvas.width;canvas.height=g.canvas.height;
      this.layer=canvas.getContext('2d');
    }
    this.g=this.layer;
    this.layer.resetTransform();
    this.layer.clearRect(0,0,g.canvas.width,g.canvas.height);
    this.layer.setTransform(g.getTransform());
    this.opacity=alpha/255;
    return 1;
  }
  restoreToCount(){
    const g=this.g=this.base;
    g.save();g.resetTransform();g.globalAlpha=this.opacity;
    g.drawImage(this.layer.canvas,0,0);g.restore();
  }
  bitmap(img,l,t,r,b,p){
    if(p.colorFilter!=null){
      if(!ghosts.has(img)){
        const mask=document.createElement('canvas');
        mask.width=img.width;mask.height=img.height;
        const g=mask.getContext('2d');
        g.drawImage(img,0,0);g.globalCompositeOperation='source-in';
        g.fillStyle=css(p.colorFilter);g.fillRect(0,0,img.width,img.height);
        ghosts.set(img,mask);
      }
      img=ghosts.get(img);
    }
    this.g.drawImage(img,l,t,r-l,b-t);
  }
  style(p){
    const g=this.g;
    let color=css((p.color&0xffffff)|(p.alpha<<24));
    if(p.shader){
      const [x,y,u,v,a,b]=p.shader;
      color=g.createLinearGradient(x,y,u,v);
      if(typeof a==='number'){color.addColorStop(0,css(a));color.addColorStop(1,css(b))}
      else a.forEach((c,i)=>color.addColorStop(b[i],css(c)));
    }
    g.fillStyle=g.strokeStyle=color;
    g.lineWidth=p.strokeWidth||1;g.lineCap=g.lineJoin='round';
    return g;
  }
  drawPath(path,p){
    const g=this.style(p);
    if(p.style)g.stroke(path);
    else g.fill(path,path.fillType?'evenodd':'nonzero');
  }
  drawRoundRect(l,t,r,b,x,y,p){
    const path=new Path2D();path.roundRect(l,t,r-l,b-t,x);this.drawPath(path,p);
  }
  drawRect(l,t,r,b,p){this.style(p).fillRect(l,t,r-l,b-t)}
  drawCircle(x,y,r,p){
    const path=new Path2D();path.arc(x,y,r,0,Math.PI*2);this.drawPath(path,p);
  }
  drawArc(l,t,r,b,start,sweep,center,p){
    const path=new Path2D();
    if(center)path.moveTo((l+r)/2,(t+b)/2);
    path.ellipse((l+r)/2,(t+b)/2,(r-l)/2,(b-t)/2,0,start*rad,(start+sweep)*rad);
    this.drawPath(path,p);
  }
  drawOval(l,t,r,b,p){this.drawArc(l,t,r,b,0,360,false,p)}
  drawColor(n){this.drawPaint({color:n,alpha:n>>>24})}
  drawPaint(p){
    const g=this.style(p);g.save();g.resetTransform();
    g.fillRect(0,0,g.canvas.width,g.canvas.height);g.restore();
  }
  drawText(s,x,y,p){
    const g=this.style(p);g.textAlign='center';g.font=p.font;
    if(p.style)g.strokeText(s,x,y);else g.fillText(s,x,y);
  }
}
Object.assign(globalThis,{StudioCanvas,StudioPaint,StudioPath});

// Keep the Android save keys while importing the first web release's records.
function stateFor(id){
  let data={};
  try{data=JSON.parse(localStorage.getItem(id))||{}}catch{}
  if(data.skin!=null){
    data.actor=data.skin;delete data.skin;
    if(Array.isArray(data.history))data.history=data.history.join(',');
  }
  if(data.counts){
    data.counts.forEach((n,i)=>data['count'+i]=n);
    data.round=data.counts.map((_,i)=>i).filter(i=>!data.visited.includes(i)).join(',');
    if(!data.round)delete data.round;
    delete data.counts;delete data.visited;
  }
  return data;
}
function random437(){
  let n=437n^0x5deece66dn;
  return {nextFloat(){
    n=(n*0x5deece66dn+11n)&0xffffffffffffn;
    return Number(n>>24n)/16777216;
  }};
}
export async function start(id,mount,version){
  const canvas=document.querySelector('canvas'),{width,height}=canvas;
  const ui=new StudioCanvas(canvas);
  const images={};
  const keys=version?['title']:['oak','pin','mitt',...Array.from({length:6},(_,i)=>['head'+i,'coat'+i,'arm'+i,'shoe'+i]).flat()];
  await Promise.all(keys.map(async key=>{
    const img=new Image();
    img.src=key.replace(/^(arm|shoe)([3-5])$/,(_,name,i)=>name+(i%3))+'.webp';
    await img.decode();images[key]=img;
  }));
  const studio=globalThis.Studio={
    width,height,canvas:ui,time:0,images,state:stateFor(id),redraw:true,
    saveState(){try{localStorage.setItem(id,JSON.stringify(this.state))}catch{}},
    path:s=>new StudioPath(s),gradient:v=>v,rng:random437,
    haptic(ms){if(navigator.userActivation?.hasBeenActive)navigator.vibrate?.(ms)},
    download(){
      this.output=document.createElement('canvas');
      this.output.width=1440;this.output.height=1600;
      this.photo();
      const a=document.createElement('a');
      a.href=this.output.toDataURL();a.download='木偶造型屋-'+Date.now()+'.png';a.click();
      this.output=null;
    }
  };
  if(version){
    const layer=canvas.cloneNode(false);
    layer.setAttribute('aria-hidden','true');canvas.before(layer);
    const {graphics,NativeBuffer}=await import('./studio-gl.mjs');
    studio.buffer=size=>new NativeBuffer(size);
    studio.gl=graphics(layer,version);
    layer.addEventListener('webglcontextrestored',()=>location.reload());
  }
  const game=mount();
  let last=performance.now(),pointer;
  function draw(){
    if(!studio.redraw)return;
    studio.redraw=false;
    const g=ui.g;
    g.clearRect(0,0,width,height);g.save();game.draw();g.restore();
  }
  function frame(now){
    if(!document.hidden){
      studio.time+=Math.max(0,now-last);
      draw();
    }
    last=now;requestAnimationFrame(frame);
  }
  document.onvisibilitychange=()=>{
    last=performance.now();
    if(document.hidden)game.pause();
    studio.redraw=true;
  };
  for(const [type,action] of [['pointerdown',0],['pointermove',2],['pointerup',1],['pointercancel',3]]){
    canvas.addEventListener(type,e=>{
      if(action===0&&pointer==null){pointer=e.pointerId;canvas.setPointerCapture(pointer)}
      if(e.pointerId!==pointer)return;
      const r=canvas.getBoundingClientRect();
      game.touch(action,(e.clientX-r.left)*width/r.width,(e.clientY-r.top)*height/r.height);
      if(action===1||action===3)pointer=null;
      studio.redraw=true;
    });
  }
  draw();document.querySelector('#loading').remove();
  requestAnimationFrame(frame);
}
