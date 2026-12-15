import {expedition} from './engine.mjs';
import {ctx,button,controls,modal,pause,read,save,box,label,bar,background,picture,pointer,run} from '../../assets/studio.mjs';

const title=await picture('title');
const species='三角龙 霸王龙 剑龙 腕龙 甲龙 副栉龙 棘龙 肿头龙 迅猛龙 梁龙 食肉牛龙 戟龙 双冠龙 肯氏龙 镰刀龙 冠龙'.split(' ');
const sites='琥珀峡谷 蕨叶谷 珊瑚岭 迷雾泻湖 巨石隘口 回声丘陵 日落三角洲 蛋白石峰 沙丘洼地 柳树盆地 余烬崖 石英滩 双瀑谷 荆棘林 雪松溪 月光湾'.split(' ');
const book=read('relic-scruboria',{counts:Array(16).fill(0),visited:[]});
const layer=document.createElement('canvas');
layer.width=200;layer.height=256;
const dirt=layer.getContext('2d'),pixels=dirt.createImageData(200,256);
const silhouette=document.createElement('canvas');
silhouette.width=200;silhouette.height=256;
const shape=silhouette.getContext('2d');
for(let i=0;i<pixels.data.length;i+=4){
  const g=Math.random()*52;
  pixels.data.set([128+g,65+g,28+g*.72,255],i);
}
let site,e,mode,drag,prev,dirty,slots,parts;
function bone(c,[x,y,z,a,b,d,angle,color],width=a){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(width,b);
  const grad=c.createRadialGradient(-.3,-.4,.1,0,0,1);
  grad.addColorStop(0,'#fffce2');grad.addColorStop(.58,'#'+(color&0xffffff).toString(16).padStart(6,'0'));grad.addColorStop(1,'#95653b');
  c.fillStyle=grad;c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.fill();c.restore();
}
function setup(id,next){
  site=id;e=expedition(site);mode=next;controls();drag=prev=null;dirty=true;
  parts=e.parts.map(p=>{
    const img=document.createElement('canvas');
    img.width=img.height=400;
    const c=img.getContext('2d');c.scale(2,2);c.translate(100,100);
    p.bones.sort((a,b)=>a[2]-b[2]).forEach(b=>bone(c,b));
    return img;
  });
  shape.clearRect(0,0,200,256);
  e.parts.forEach((p,i)=>shape.drawImage(parts[i],(p.sx-100)/2,(p.sy-210)/2,100,100));
  const n=e.tray.length,cols=Math.ceil(n/2);
  slots=Array.from(e.tray,(id,i)=>{
    const p=e.parts[id],num=i<cols?cols:n-cols;
    return {id,x:200+(i%cols-(num-1)/2)*348/num,y:i<cols?475:565,s:Math.min(.89,164/num/p.rx,37/p.ry)};
  });
}
function home(){
  setup(0,'home');
  button('图鉴',54,43,()=>album(0),78);
  button('？',351,43,()=>modal('探险指南','在泥土上来回滑动，挖出化石，再刷掉骨骼上的沙粒。\n\n把下方的骨骼拖到对应的轮廓上，拼出完整恐龙。每次复原的恐龙都会收进图鉴。'));
  button('出发挖掘',200,607,start,246,'big gold');
}
function album(id){
  setup(id,'album');button('主页',54,43,home,78);
  for(const d of [-1,1])button(d<0?'◀':'▶',200+d*130,618,()=>album((site+d+16)%16));
}
function start(){
  if(book.visited.length===16)book.visited=[];
  const pool=species.flatMap((_,i)=>book.visited.includes(i)?[]:Array(book.counts[i]?10:11).fill(i));
  play(pool[Math.floor(Math.random()*pool.length)]);
}
function play(id){
  setup(id,'play');pause(home,()=>play(site));
}
function brush(x,y){
  if(!prev||e.stage()!==prev.stage)return;
  const steps=Math.max(1,Math.ceil(Math.hypot(x-prev.x,y-prev.y)/7));
  for(let i=1;i<=steps&&e.stage()===prev.stage;i++)
    e.stroke(Math.round(prev.x+(x-prev.x)*i/steps),Math.round(prev.y+(y-prev.y)*i/steps));
  prev={x,y,stage:prev.stage};dirty=true;
}
pointer((x,y)=>{
  if(mode!=='play')return;
  if(e.stage()<2){
    prev={x,y,stage:e.stage()};brush(x,y);
  }else if(e.stage()===2){
    drag=slots.find(s=>!e.placed[s.id]&&Math.abs(x-s.x)<49&&Math.abs(y-s.y)<45);
    if(drag)drag={id:drag.id,x,y};
  }
},(x,y)=>{
  if(drag){drag.x=x;drag.y=y}else brush(x,y);
},(x,y,cancel)=>{
  prev=null;
  if(!cancel&&drag&&e.place(drag.id,x,y)&&e.stage()===3){
    book.counts[site]++;book.visited.push(site);save('relic-scruboria',book);
    controls();button('主页',54,43,home,78);
    button('图鉴',95,615,()=>album(site),118);
    button('继续探险',263,615,start,178,'gold');
  }
  drag=null;
});
function display(t,locked){
  const yaw=.52*Math.sin(t*.96),cos=Math.cos(yaw),sin=Math.sin(yaw);
  const bones=e.parts.flatMap(p=>p.bones.map(([x,y,z,...rest])=>{
    const dx=p.x+x-200;
    return [200+dx*cos+z*sin,p.y+y+68,z*cos-dx*sin,...rest];
  }));
  ctx.save();
  if(locked)ctx.filter='brightness(.23)';
  bones.sort((a,b)=>a[2]-b[2]).forEach(b=>bone(ctx,b,Math.hypot(b[3]*cos,b[5]*sin)));
  ctx.restore();
  if(locked)label('?',200,381,68,'#ffce51');
}
function field(stage){
  const build=stage===2;
  box(0,110,400,512,25,build?'#153c43':'#805134');
  if(build)box(10,429,380,185,23,'#39726a');
  function piece(i,x,y,s=1){ctx.drawImage(parts[i],x-s*100,y-s*100,200*s,200*s)}
  e.parts.forEach((p,i)=>{
    if(build&&!e.placed[i])ctx.globalAlpha=.24;
    piece(i,build?p.x:p.sx,build?p.y:p.sy);ctx.globalAlpha=1;
  });
  if(build){
    for(const s of slots)if(!e.placed[s.id]&&drag?.id!==s.id)piece(s.id,s.x,s.y,s.s);
    if(drag)piece(drag.id,drag.x,drag.y);
    return;
  }
  if(dirty){
    for(let i=0;i<e.mask.length;i++)pixels.data[4*i+3]=e.mask[i]&255;
    dirt.putImageData(pixels,0,0);
    if(stage===1){
      dirt.save();dirt.globalCompositeOperation='destination-in';
      dirt.drawImage(silhouette,0,0);dirt.restore();
    }
    dirty=false;
  }
  ctx.save();ctx.beginPath();ctx.roundRect(0,110,400,512,25);ctx.clip();
  ctx.drawImage(layer,0,110,400,512);ctx.restore();
  if(prev&&prev.stage===stage){
    ctx.beginPath();ctx.arc(prev.x,prev.y,38,0,Math.PI*2);
    ctx.lineWidth=2;ctx.strokeStyle='#fff9';ctx.stroke();
  }
}
home();
run(t=>{
  background('#124455','#39ac85');
  for(let i=0;i<8;i++){
    ctx.fillStyle=i%2?'#1b7561':'#155258';
    ctx.beginPath();ctx.ellipse(i%2?413:-13,720,30,170+i*20,(i%2?-1:1)*(.15+i*.13),0,Math.PI*2);ctx.fill();
  }
  if(mode==='play'&&e.stage()<3){
    const stage=e.stage();
    label(sites[site],103,42,22);
    const progress=stage===2?Array.from(e.placed).filter(Boolean).length/e.parts.length:e.progress()/100;
    bar(22,80,356,progress);
    field(stage);
    label(['滑动挖开泥土','轻刷骨骼上的浮沙','将骨骼拖到上方轮廓'][stage],200,662,21);
    return;
  }
  const locked=mode==='home'||!book.counts[site];
  ctx.fillStyle='#112d3ede';ctx.beginPath();ctx.ellipse(200,503,157,23,0,0,7);ctx.fill();
  display(t,locked);
  if(mode==='home'){
    ctx.drawImage(title,20,75,360,165);
    label('已收集 '+book.counts.filter(Boolean).length+' / 16',200,676,17);
  }else{
    label(mode==='album'?'化石图鉴':'复原成功！',200,114,29,'#ffda65');
    label(locked?'尚未发现':species[site],200,176,26);
    label(sites[site]+' · 复原 '+book.counts[site]+' 次',200,542,18);
    if(mode==='album')label((site+1)+' / 16',200,618);
  }
});
