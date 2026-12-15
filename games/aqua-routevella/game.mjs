import {route} from './engine.mjs';
import {ctx,button,controls,modal,pause,read,save,box,label,background,picture,pointer,run} from '../../assets/studio.mjs';

const logo=await picture('title'), stats=read('aqua-routevella',{best:0,last:0,wins:0});
let board,seed,preview,turns,spin,path,flow,fill,running,release,unit,left,top;
function setup(key,demo){
  controls();
  seed=key;preview=demo;board=route(key);
  turns=flow=fill=0;running=false;path=[];spin=new Float32Array(board.cells.length);
  unit=Math.min((demo?270:366)/board.cols,(demo?296:450)/(.86*board.rows));
  left=200-board.cols*unit/2;top=(demo?389:339)-board.rows*unit*.43;
}
function home(){
  setup(42,true);
  button('记录',53,43,()=>modal('航海记录','通关岛屿　'+stats.wins+' 座\n最佳得分　'+stats.best+'\n上次得分　'+stats.last),78);
  button('？',350,43,()=>modal('玩法说明','点击水渠让它顺时针旋转，将蓝色泉眼和橙色蓄水池连起来。\n\n点击放水检验路线。水流中断时，沿着蓝色水迹找到断点，调整方向再试一次。旋转次数越少，得分越高。'));
  button('开始探岛',200,627,newIsland,246,'big gold');
}
function newIsland(){play(Math.floor(Math.random()*2147483647))}
function play(key){
  setup(key,false);
  pause(home,()=>play(key));
  button('换岛',62,659,newIsland,90);
  button('重置',338,659,()=>play(seed),90);
  release=button('放水',200,659,()=>{
    path=board.path();flow=fill=0;running=true;release.disabled=true;
  },152,'big gold');
}
pointer((x,y)=>{
  if(preview||running)return;
  const c=Math.floor((x-left)/unit),r=Math.floor((y-top)/(.86*unit));
  if(c<0||r<0||c>=board.cols||r>=board.rows)return;
  const i=r*board.cols+c;
  if(i===board.source||i===board.target||!board.cells[i])return;
  turns=board.turn(i);spin[i]=1;path=[];flow=fill=0;
});
function disc(x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function tile(i,mask,wet,t){
  const source=i===board.source,tank=i===board.target;
  if(!mask){
    disc(0,4,13,'#cc9655');
    for(let j=0;j<5;j++){
      ctx.rotate(1.257);ctx.fillStyle=j%2?'#26885e':'#64bc55';
      ctx.beginPath();ctx.ellipse(0,8,6,13,.25,0,Math.PI*2);ctx.fill();
    }
    disc(0,0,5,'#ffdf70');return;
  }
  disc(0,4,29,'#994f39');disc(0,1,29,'#db9051');disc(0,-1,28,'#fff5b9');disc(0,0,25,'#f6cc7c');
  ctx.save();ctx.rotate(-(spin[i]**2)*Math.PI/2);
  for(const [w,color] of [[23,'#fff5c6'],[18,'#204364'],[12,wet?'#13d9ff':'#396482'],[4,wet?'#afffff':'#447596']]){
    ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();
    for(let d=0;d<4;d++)if(mask&(1<<d)){
      ctx.moveTo(0,0);ctx.lineTo([0,29,0,-29][d],[-29,0,29,0][d]);
    }
    ctx.stroke();
  }
  ctx.restore();
  if(source||tank){
    disc(0,0,22,'#613e37');disc(0,-2,20,source?'#63fffb':'#ff982d');disc(0,-2,15,'#174166');
    disc(0,-2,13*(source?1:fill),'#18cfff');
    label(source?'泉':'池',0,-3,17);
    ctx.save();ctx.rotate(Math.log2(mask)*Math.PI/2);
    ctx.fillStyle=source?'#bfffff':'#ffbe57';ctx.beginPath();
    ctx.moveTo(0,-31);ctx.lineTo(-6,-21);ctx.lineTo(6,-21);ctx.fill();ctx.restore();
  }else if(i===board.wheel){
    ctx.rotate(wet?t*3:0);
    for(let j=0;j<6;j++){ctx.rotate(Math.PI/3);box(-4,0,8,21,2,'#904537');box(-2,4,5,15,2,'#ffb23d')}
    disc(0,0,6,'#fff5ac');
  }
}
home();
run((t,dt)=>{
  background('#0679bd','#33ded7');
  for(let i=0;i<80;i++){
    const x=i*157%430-16+6*Math.sin(t+i),y=i*83%720;
    box(x,y,8+8*(1+Math.sin(t+i)),3,2,'#a7ffff69');
  }
  if(preview){
    ctx.drawImage(logo,31,62,338,155);flow=t*4;path=board.solution;fill=1;
  }else{
    box(16,20,156,46,23,'#06477acc');label('旋转 '+turns+' 次',94,42);
    label(running?'水流前进中…':path.length?'水流中断，检查连接处':'旋转水渠，连接泉眼与水池',200,595,17);
  }
  const w=400-left*2,h=board.rows*unit*.86;
  for(const [dy,color] of [[17,'#09699e'],[11,'#a96142'],[6,'#e4a258'],[0,'#ffe195']])
    box(left-10,top-10+dy,w+20,h+20,25,color);
  const wetTiles=preview?null:new Set(path.slice(0,Math.floor(flow)));
  board.cells.forEach((m,i)=>{
    spin[i]=Math.max(0,spin[i]-dt*6);
    ctx.save();ctx.translate(left+(i%board.cols+.5)*unit,top+(Math.floor(i/board.cols)+.5)*unit*.86);
    ctx.scale(unit/60,unit*.86/60);
    tile(i,preview&&path[i]?path[i]:m,preview?!!path[i]:i===board.source||wetTiles.has(i),t);
    ctx.restore();
  });
  if(!running)return;
  flow+=dt*4;
  if(flow<path.length)return;
  if(path.at(-1)!==board.target){running=false;release.disabled=false;return}
  fill+=dt*.75;
  if(fill<1)return;
  running=false;
  stats.last=Math.max(10,1000-turns*10);stats.best=Math.max(stats.best,stats.last);stats.wins++;
  save('aqua-routevella',stats);
  modal('水池蓄满了！','旋转 '+turns+' 次，获得 '+stats.last+' 分。',[['主页',home],['下一座岛',newIsland]],false);
});
