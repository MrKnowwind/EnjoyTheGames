import { setup } from './engine.mjs';

const byId = id => document.getElementById(id);
const loading = byId('loading'), home = byId('home'), game = byId('game');
const modal = document.querySelector('dialog'), panel = byId('panel');
const logo = './assets/fortune_logo.webp';
const treasure = ['coin','pouch','ruby','sapphire','emerald','crown','chest','seven'];
const values = [8,12,16,20,24,32,42,100];
const blocks = ['ruby','sapphire','emerald','amethyst','gold','amber','aqua','silver'];
const reel = byId('reel'), arena = byId('arena');
const reels = reel.getContext('2d'), board = arena.getContext('2d');
const img = (src, alt='') => '<img src="./assets/'+src+'" alt="'+alt+'">';
const button = (action, text, icon, kind='', disabled=false) => '<button type="button" class="'+kind+'" data-act="'+action+'" '+(icon?'data-icon="'+icon+'" aria-label="'+text+'"':'')+(disabled?' disabled':'')+'>'+(icon?'':text)+'</button>';
let api, state, frame, last=0, helpPage=0, pointer=null, overlay=null;

function stats(data, labels) {
  return labels.map((label,i)=>'<span><b>'+data[i]+'</b>'+label+'</span>').join('');
}
function glyphs(container=document) {
  for (const control of container.querySelectorAll('[data-icon]:empty')) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=64;
    canvas.setAttribute('aria-hidden','true');
    control.append(canvas);
    api.glyph(canvas.getContext('2d'),control.dataset.icon,64,control.matches('.gold,.teal'));
  }
}
const rule = (id,title,text) => '<article class="rule">'+img(id)+'<div><b>'+title+'</b><p>'+text+'</p></div></article>';
function help() {
  const sections = [
    rule('treasure_coin.png','转动 · 10 金币','三个方块都能放下。全部放完后才能再次转动。')+
    rule('block_aqua.png','拖动与旋转','拖到空格上。轻点托盘方块可旋转。')+
    rule('block_gold.png','消除行列','填满一行或一列即可消除。普通方块每格奖励 1 金币。'),
    rule('treasure_crown.png','匹配宝物','两枚相同会标记一个方块，三枚相同会标记全部三个。')+
    '<b>每格宝物奖励</b><div class="payout">'+treasure.map((item,i)=>'<div>'+img('treasure_'+item+'.png')+'+'+values[i]+'</div>').join('')+'</div><p>一次消除两条线获得双倍奖励，三条则是三倍，以此类推。</p>',
    rule('block_silver.png','凿除 · 14 金币','移除一个方块，这格不会发放奖励。')+
    rule('block_amber.png','刷新 · 18 金币','变换托盘剩余方块的形状，保留附带宝物。')+
    rule('treasure_chest.png','连续消除','连续数次放置都能消除时，连消数会增加。'),
  ];
  return sections[helpPage]+'<nav class="pages" aria-label="玩法说明分页">'+
    button('previous','上一页','PREVIOUS','',helpPage===0)+'<span>'+(helpPage+1)+' / 3</span>'+
    button('next','下一页','NEXT','gold',helpPage===2)+'</nav>';
}
function showOverlay(next) {
  if (!next) { if(modal.open) modal.close(); return; }
  const titles={CONSENT:'开始前请确认',HELP:'玩法说明',PAUSE:'已暂停',RESTART:'重新开始？',RESULTS:'本局结束'};
  let body;
  if(next==='CONSENT') {
    body='<div class="consent"><strong>本游戏仅面向达到当地法定博彩年龄的用户，未成年人请勿游玩。</strong>'+
      '<p>本游戏仅为模拟体验，不提供或推广真钱博彩，也不发放具有现实价值的奖品。</p>'+
      '<label><input id="age" type="checkbox">我已达到居住地的法定博彩年龄。</label>'+
      '<label><input id="terms" type="checkbox">我接受模拟游戏条款。</label></div><div class="actions">'+
      button('back','退出')+button('consent','继续','','gold',true)+'</div>';
  } else if(next==='HELP') {body=help();}
  else if(next==='PAUSE') {body='<div class="actions">'+button('reset','重新开始','RESTART')+button('back','继续游戏','PLAY','gold')+button('home','返回主页','HOME')+'</div>';}
  else if(next==='RESTART') {body='<p>要重置棋盘和金币余额吗？</p><div class="actions">'+button('back','取消','CLOSE')+button('restart','确认','CHECK','gold')+'</div>';}
  else {body='<p>'+state.end+'</p><div class="net">'+img('treasure_chest.png')+'<span><b>'+(state.stats[5]>=0?'+':'')+state.stats[5]+'</b><br>净收益</span></div><div class="stats">'+stats(state.stats,['消除方块','消除行列','花费','获得','最高连消'])+'</div><div class="actions">'+button('restart','再玩一次','RESTART','gold')+button('home','返回主页','HOME')+'</div>';}
  panel.innerHTML='<header class="panel-title"><h2 id="heading">'+titles[next]+'</h2>'+(next==='HELP'?button('back','关闭说明','CLOSE'):'')+'</header>'+body;
  glyphs(panel);
  if (!modal.open) modal.showModal();
}

function dimensions(canvas,ctx) {
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
  const bw=Math.round(w*dpr),bh=Math.round(h*dpr);
  if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);
  return [w,h];
}
function label(element,value) {if(element.textContent!==String(value))element.textContent=value;}
function render() {
  state=api.snapshot();
  loading.hidden=state.screen!=='LOADING';
  home.hidden=state.screen!=='HOME';
  game.hidden=state.screen!=='GAME';
  if(state.screen==='LOADING') {loading.querySelector('progress').value=state.progress;return;}
  if(state.screen==='HOME') {
    const best=stats(state.best,['消除方块','获得金币','最高连消']);
    if(byId('bests').innerHTML!==best)byId('bests').innerHTML=best;
    home.querySelector('.start').setAttribute('aria-label',state.resume?'继续游戏':'开始游戏');
  } else {
    label(byId('wallet').lastElementChild,state.coins);
    label(byId('line'),state.line);
    label(byId('status'),state.status);
    for(const key of ['spin','chisel','refresh'])byId(key).disabled=!state[key];
    byId('chisel').setAttribute('aria-pressed',String(state.erasing));
    api.draw(reels,...dimensions(reel,reels),board,...dimensions(arena,board));
  }
  if(state.overlay!==overlay) {
    overlay=state.overlay;
    showOverlay(overlay);
  }
}
function schedule(){if(!frame&&!document.hidden)frame=requestAnimationFrame(loop);}
function loop(time){
  frame=0;
  if(last && state?.animate)api.advance(Math.min(.05,(time-last)/1000));
  last=time;
  render();
  if(state.animate)schedule(); else last=0;
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button[data-act]');
  if(!el)return;
  const action=el.dataset.act;
  if (action==='reload') {location.reload();return;}
  if (!api) return;
  if(action==='join')return;
  if(action==='previous'||action==='next'){
    helpPage+=action==='next'?1:-1;
    showOverlay('HELP');
  } else {if(action==='help')helpPage=0;api.press(action);schedule();}
});
modal.addEventListener('change',()=>{
  if(overlay==='CONSENT')panel.querySelector('[data-act=consent]').disabled=!(byId('age').checked&&byId('terms').checked);
});
modal.addEventListener('cancel',e=>{e.preventDefault();api?.press('back');schedule();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open&&state?.screen==='GAME'){api.press('back');schedule();}});
function contact(event,mode) {
  const rect=arena.getBoundingClientRect();
  api.touch(mode,event.clientX-rect.left,event.clientY-rect.top);
  schedule();
}
arena.addEventListener('pointerdown',e=>{
  if(pointer!==null||e.button!==0)return;
  pointer=e.pointerId;arena.setPointerCapture(pointer);contact(e,0);
});
arena.addEventListener('pointermove',e=>{if(pointer===e.pointerId)contact(e,1);});
for(const [type,mode] of [['pointerup',2],['pointercancel',3],['lostpointercapture',3]]) {
  arena.addEventListener(type,e=>{if(pointer===e.pointerId){pointer=null;contact(e,mode);}});
}
document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden)schedule();});
const host={
  images:{},
  read(key){try{return JSON.parse(localStorage.getItem('tesselloot:'+key))??{};}catch{return{};}},
  save(key,value){try{localStorage.setItem('tesselloot:'+key,JSON.stringify(value));}catch{}},
  exit(){const url=new URL('../../#library',location.href);try{window.top.location.href=url.href;}catch{location.href=url.href;}},
};
try {
  const resources=[...treasure.map(x=>'treasure_'+x+'.png'),...blocks.map(x=>'block_'+x+'.png'),'reel_frame.webp','palace_background.webp'];
  await Promise.all(resources.map(async path=>{
    const image=new Image();
    image.src='./assets/'+path;
    await image.decode();
    host.images[path]=image;
  }));
  api=setup(host);
  glyphs();
  new ResizeObserver(schedule).observe(document.body);
  schedule();
} catch (error) {
  console.error(error);
  loading.querySelector('p').textContent='游戏资源加载失败，请重试。';
  loading.querySelector('button').hidden=false;
}
