export const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
ctx.scale(2,2);
const nav=document.querySelector('nav'), dialog=document.querySelector('dialog');
export function save(key,value){
  try {localStorage.setItem(key,JSON.stringify(value))} catch {}
}
export function read(key,fallback){
  try {return JSON.parse(localStorage.getItem(key))??fallback} catch {return fallback}
}
export async function picture(name){
  const img=new Image();
  img.src=name+'.webp';
  await img.decode();
  return img;
}
export function controls(){
  nav.replaceChildren();
}
export function button(title,x,y,action,width=52,style=''){
  const el=document.createElement('button');
  el.textContent=title;
  el.className=style;
  el.style.cssText='left:'+x/4+'%;top:'+y/7.2+'%;width:'+width/4+'%';
  el.onclick=action;
  nav.append(el);
  return el;
}
export function modal(title,body,actions=[],closable=true){
  const section=dialog.querySelector('section');
  section.replaceChildren();
  function option(parent,label,action,style){
    const el=document.createElement('button');
    el.textContent=label;
    el.className=style;
    el.onclick=()=>{dialog.close();action?.()};
    parent.append(el);
  }
  if(closable) option(section,'×',null,'close');
  dialog.oncancel=e=>{if(!closable)e.preventDefault()};
  const heading=document.createElement('h2'), text=document.createElement('p'), footer=document.createElement('footer');
  heading.textContent=title;
  text.textContent=body;
  section.append(heading,text,footer);
  actions.forEach(([label,fn],i)=>option(footer,label,fn,i===actions.length-1?'mint':''));
  dialog.showModal();
}
export function pause(home,retry){
  const stop=()=>modal('暂停','',[['主页',home],['重来',retry],['继续']]);
  button('暂停',349,43,stop,76);
  document.onvisibilitychange=()=>{if(document.hidden&&!dialog.open&&nav.contains(nav.querySelector('button'))&&nav.innerText.includes('暂停'))stop()};
}
export function box(x,y,w,h,r,color){
  ctx.fillStyle=color;
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
}
export function label(text,x,y,size=20,color='#fff8de',outline=true){
  ctx.font='900 '+size+'px system-ui,sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  if(outline){ctx.strokeStyle='#26213c';ctx.lineWidth=4;ctx.strokeText(text,x,y)}
  ctx.fillStyle=color;ctx.fillText(text,x,y);
}
export function bar(x,y,width,fraction){
  box(x,y,width,16,8,'#292344');
  if(fraction>0)box(x+3,y+3,(width-6)*fraction,10,5,'#47ecd0');
}
export function background(top,bottom){
  const gradient=ctx.createLinearGradient(0,0,0,720);
  gradient.addColorStop(0,top);gradient.addColorStop(1,bottom);
  ctx.fillStyle=gradient;ctx.fillRect(0,0,400,720);
}
export function pointer(start,move,end){
  let id;
  function pos(e){
    const rect=canvas.getBoundingClientRect();
    return [(e.clientX-rect.left)*400/rect.width,(e.clientY-rect.top)*720/rect.height];
  }
  canvas.onpointerdown=e=>{
    if(id!=null||dialog.open)return;
    id=e.pointerId;
    canvas.setPointerCapture(id);
    start(...pos(e));
  };
  canvas.onpointermove=e=>{if(e.pointerId===id)move?.(...pos(e))};
  canvas.onpointerup=canvas.onpointercancel=e=>{
    if(e.pointerId!==id)return;
    id=null;end?.(...pos(e),e.type==='pointercancel');
  };
}
export function run(draw){
  let last=0,time=0;
  function tick(now){
    const dt=Math.min(.05,(now-last)/1000);
    last=now;
    if(!dialog.open&&!document.hidden){ time+=dt;draw(time,dt) }
    requestAnimationFrame(tick);
  }
  draw(0,0);
  document.querySelector('#loading').remove();
  requestAnimationFrame(tick);
}
