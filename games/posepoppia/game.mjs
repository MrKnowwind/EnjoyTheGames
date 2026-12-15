import {pose} from './engine.mjs';
import {canvas,ctx,button,controls,modal,pause,read,save,box,label,bar,background,picture,pointer,run} from '../../assets/studio.mjs';

const data=read('posepoppia',{skin:0,best:0,wins:0,history:[]});
const toys={};
const names=['title','oak','mitt','pin'];
for(let i=0;i<6;i++){
  names.push('head'+i,'coat'+i);
  if(i<3)names.push('shoe'+i,'arm'+i);
}
await Promise.all(names.map(async name=>{toys[name]=await picture(name)}));
let mode,actor,goal,selected,confirm,mid,zoom;
const ink='#342756';
function toy(p,x,y,scale,ghost=false,handles=false){
  const pts=p.points(), skin=data.skin, style=skin%3;
  ctx.save();
  ctx.translate(x,y);ctx.scale(scale,scale);
  function sprite(name,x,y,angle=0){
    const img=toys[name];
    let w=img.width/5,h=img.height/5;
    if(name.startsWith('head')){
      if(skin<3){w=108;h=120}
      else {w=100;h=100;y+=8}
    }
    if(skin>=3&&name.startsWith('coat')){w=75;h=82}
    ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);
    if(ghost)ctx.filter='brightness(0.18)';
    ctx.drawImage(img,-w/2,-h/2,w,h);ctx.restore();
  }
  function limb(i){
    const [x,y]=pts[9+i/2], [u,v]=pts[i], [a,b]=pts[i+1];
    const sign=i%4<2?1:-1;
    sprite('arm'+style,(x+u)/2,(y+v)/2,p.angles[i]*sign);
    sprite('oak',(a+u)/2,(b+v)/2,p.angles[i+1]*sign);
    sprite('pin',x,y);sprite('pin',u,v);
    sprite(i<4?'mitt':'shoe'+style,a,b,i<4?p.angles[i+1]*sign:0);
  }
  limb(4);limb(6);
  ctx.save();ctx.translate(0,28);ctx.rotate(p.angles[8]*Math.PI/180);
  sprite('coat'+skin,0,-27);sprite('head'+skin,0,-108);
  ctx.restore();
  limb(0);limb(2);
  if(handles)pts.slice(0,9).forEach(([x,y],i)=>{
    const near=mode==='match'&&Math.abs(p.angles[i]-goal.angles[i])<=8;
    ctx.beginPath();ctx.arc(x,y,selected===i?16:12,0,Math.PI*2);
    ctx.lineWidth=5;ctx.strokeStyle=ink;ctx.stroke();
    ctx.lineWidth=2.5;ctx.strokeStyle=near?'#62ffb3':'white';ctx.stroke();
    if(i===8)label('★',x,y,18,'#ffdf55');
  });
  ctx.restore();
}
function sky(t){
  background('#6734c4','#ec8cca');
  for(let i=0;i<38;i++){
    const x=(i*153.8)%400,y=(i*87.7+t*5)%720;
    label(i%4?'·':'✦',x,y,14+i%3*6,'#ffeaff80',false);
  }
}
function platform(y){
  for(const [offset,color] of [[17,'#352266'],[11,'#ee568f'],[5,'#ffb251'],[0,'#fff3bd']]){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(200,y+offset,147,26,0,0,Math.PI*2);ctx.fill();
  }
}
function home(){
  mode='home';actor=pose(false);controls();selected=-1;
  button('记录',52,43,()=>modal('造型记录','最佳相似度　'+data.best+'%\n完成挑战　'+data.wins+' 次\n最近五次　'+(data.history.join('  ')||'暂无')),76,'gold');
  button('？',353,43,()=>modal('玩法说明','拖动圆环调整手脚，拖动胸口的星星倾斜身体。和目标接近时，圆环会变绿。\n\n相似度达到 90% 即可确认。自由造型模式能把作品保存为图片。'));
  for(const dir of [-1,1])button(dir<0?'◀':'▶',200+dir*155,381,()=>{
    data.skin=(data.skin+dir+6)%6;save('posepoppia',data);
  });
  button('造型挑战',200,595,()=>play('match'),280,'big gold');
  button('自由造型',200,671,()=>play('free'),245,'mint');
}
function photo(){
  const output=document.createElement('canvas');
  output.width=800;output.height=800;
  const old=ctx.getImageData(0,0,800,1440);
  sky(0);platform(328);toy(actor,200,192,1.2);
  label('木偶造型屋',200,375,20);
  output.getContext('2d').drawImage(canvas,0,0);
  ctx.putImageData(old,0,0);
  const link=document.createElement('a');
  link.download='木偶造型屋-'+Date.now()+'.png';link.href=output.toDataURL();link.click();
}
function play(next,fresh=true){
  mode=next;actor=pose(false);selected=-1;controls();
  if(fresh)goal=pose(true);
  const match=mode==='match';
  mid=match?402:347;zoom=match?1.39:1.52;
  button('主页',49,43,home,76);
  pause(home,()=>play(mode,false));
  button('重置',match?77:119,668,()=>play(mode,false),94);
  if(!match){button('保存照片',266,668,photo,148,'gold');return}
  confirm=button('确认',200,668,()=>{
    const score=actor.score(goal.angles);
    if(score<90)return;
    data.best=Math.max(score,data.best);data.wins++;
    data.history=[score+'%',...data.history].slice(0,5);
    save('posepoppia',data);
    modal('造型成功！','相似度 '+score+'%',[['主页',home],['再挑战',()=>play('match')]],false);
  },116,'mint');
  confirm.disabled=true;
  button('换一个',323,668,()=>play('match'),96,'gold');
}
pointer((x,y)=>{
  if(mode==='home')return;
  let best=26;
  actor.points().slice(0,9).forEach(([u,v],i)=>{
    const dist=Math.hypot((x-200)/zoom-u,(y-mid)/zoom-v);
    if(dist<best){selected=i;best=dist}
  });
},(x,y)=>{
  if(selected>=0)actor.drag(selected,(x-200)/zoom,(y-mid)/zoom);
},()=>{selected=-1});
home();
run(t=>{
  sky(t);
  if(mode==='home'){
    label('最佳 '+data.best+'%',200,43);
    ctx.drawImage(toys.title,26,76,348,160);
    platform(509);
    actor.angles[0]=65+20*Math.sin(2*t);actor.angles[1]=140+25*Math.cos(3*t);
    actor.angles[8]=Math.sin(2*t)*6;
    toy(actor,200,374+Math.sin(t*3)*3,1.16);
    label((data.skin+1)+' / 6',200,548,17);
    return;
  }
  const match=mode==='match';
  label(match?'造型挑战':'自由造型',200,43,24);
  platform(mid+zoom*114);
  if(match){
    const score=actor.score(goal.angles);
    confirm.disabled=score<90;
    box(30,86,340,113,26,ink);box(33,89,334,106,23,'#fff6ed');
    toy(goal,106,144,.39,true);
    label('目标 90%',261,112,16,ink,false);
    label(score+'%',261,145,29,ink,false);
    bar(184,169,154,score/100);
    ctx.globalAlpha=.32;toy(goal,200,mid,zoom,true);ctx.globalAlpha=1;
  }
  toy(actor,200,mid,zoom,false,true);
});
