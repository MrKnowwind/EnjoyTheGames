import { loadSprites, makeArena } from './arena.mjs?v=arena-motion';

const byId = id => document.getElementById(id);
const faction = ['科技军团', '魔法议会'];
const rank = ['士兵','精英','首领'];
const skills = {
  FROST: ['磁脉冲', '向目标发射磁脉冲，伤害附近敌人并降低它们的移速。'],
  ASH_WHEEL: ['合金横扫', '用液压撞锤扫击主目标，并伤害其周围敌人。'],
  QUAKE: ['重力震荡', '重击引发大范围冲击波，伤害并减速敌人。'],
  VOLLEY: ['轨道火力', '对主目标开火，同时向射程内最多两个其他敌人发射副弹。'],
  ECLIPSE: ['月蚀印记', '对目标施加印记，在短时间内降低其伤害。'],
  ROSE_GUARD: ['花冠护佑', '优先治疗受伤的友军并授予一层护盾。友军健康时也可预先施盾。'],
  WILDFIRE: ['日蚀炎柱', '在目标脚下引发炎柱，对其周围的敌人造成大范围伤害。'],
  NIGHTFALL: ['影界穿行', '闪到目标身后发动斩击，对低血量敌人造成额外伤害。'],
  MENDER: ['纳米修复', '治疗最多两名友军，并清除减速。技能就绪后会等待合适的修复目标。'],
  DUSK_SHOT: ['磁轨穿刺', '优先狙击射程内生命比例最低的敌方远程单位，造成额外伤害。'],
  BULWARK: ['矩阵屏障', '重击后补充吸收下一击伤害的护盾，装甲还能降低受到的伤害。'],
  RAGE: ['链式电弧', '脉冲会跳跃至目标附近的另一名敌人。生命低于一半后，出手更频繁。'],
  RIME_GUARD: ['霜晶壁垒', '攻击后补充护盾。护盾抵挡伤害时，降低攻击者的移动速度。'],
  VENOM: ['蛇毒刻印', '给目标施加刻印，随后追加两次毒伤。'],
  BLOODAXE: ['血月突袭', '突进并横扫附近敌人。自身生命低于一半后，攻击会回复生命。'],
  EXECUTE: ['晨辉裁决', '突进斩击敌人，对生命低于四成的目标造成额外伤害。'],
};
const dialog = document.querySelector('dialog');
const content = byId('dialog-content');
const teams = byId('teams');
const fight = byId('fight');
const stakes = byId('stakes');
const ledger = byId('ledger').querySelector('ol');
const callouts = document.querySelectorAll('.skill-callouts span');
const verdict = byId('verdict');
const number = new Intl.NumberFormat('zh-CN');
const sign = value => value > 0 ? '+'+number.format(value) : number.format(value);
let api, arena, sprites, state, frame=0, last=0, scoutFrame=-1, pending=0, selectedSide=-1, selectedStake=0;
let advancing=false;
let consent = false;
try { consent = localStorage.getItem('arc-mech-duel:consent') === '1'; } catch {}
const motion = matchMedia('(prefers-reduced-motion: reduce)');

function popup(title, body, view='') {
  dialog.dataset.view = view;
  content.innerHTML = '<h2 id="dialog-title">'+title+'</h2>'+body;
  if (!dialog.open) dialog.showModal();
}

function showConsent() {
  popup('开始前请确认',
    '<p>本游戏使用虚拟筹码，不提供真钱交易、提现或具有现实价值的奖品。</p>'+
    '<label><input id="age" type="checkbox">我已达到居住地的法定博彩年龄。</label>'+
    '<label><input id="terms" type="checkbox">我同意仅使用游戏内虚拟筹码参与模拟竞猜。</label>'+
    '<div><button data-close>返回</button><button id="accept" class="primary" disabled>进入竞技场</button></div>');
  content.onchange = () => { byId('accept').disabled = !byId('age').checked || !byId('terms').checked; };
  byId('accept').onclick = () => {
    consent = true;
    try { localStorage.setItem('arc-mech-duel:consent','1'); } catch {}
    dialog.close();
    enter();
  };
}

function enter() {
  if (!consent) { showConsent(); return; }
  byId('home').hidden = true;
  byId('game').hidden = false;
  if (!state) arena.marchIn();
  update();
}

function showHelp() {
  popup('如何观战',
    '<ol><li>观察双方随机抽出的阵容。点按精英或首领，可以查看专属技能。</li>'+
    '<li>分配虚拟筹码后观战。单位自动移动和施放技能。</li>'+
    '<li>猜中返还两倍投入（含本金），猜错损失投入，平局退回本金。连中三次解锁一次全押。</li>'+
    '<li>一轮挑战有十场比赛，最后以剩余筹码计分。</li></ol>'+
    '<div><button class="primary" data-close>了解了</button></div>');
}

function showPause() {
  popup('观战暂停',
    '<div class="pause-stats"><span>回合 <b>'+state.round+' / 10</b></span><span>筹码 <b>'+number.format(state.chips)+'</b></span></div>'+
    '<div class="pause-actions">'+
      '<button data-close class="primary" autofocus><span class="pixel-icon icon-resume" aria-hidden="true"></span>继续</button>'+
      '<button id="restart"><span class="pixel-icon icon-restart" aria-hidden="true"></span>重新开局</button>'+
      '<button id="leave"><span class="pixel-icon icon-home" aria-hidden="true"></span>返回主页</button></div>', 'pause');
  content.querySelector('[data-close]').focus();
  byId('restart').onclick = showRestart;
  byId('leave').onclick = () => {
    byId('game').hidden = true;
    byId('home').hidden = false;
    dialog.close();
  };
}

function showRestart() {
  popup('重新开始挑战？',
    '<p>本局回合记录将清空，从第 1 场和 500 筹码重新开始。</p>'+
    '<div class="restart-actions"><button id="cancel-restart">返回暂停</button><button id="confirm-restart" class="primary">确认重开</button></div>',
    'restart');
  byId('cancel-restart').focus();
  byId('cancel-restart').onclick = showPause;
  byId('confirm-restart').onclick = () => {
    api.reset();
    selectedSide=-1;
    selectedStake=0;
    resetBattleView();
    arena.marchIn();
    dialog.close();
    update();
    byId('pause').focus();
  };
}

function showSkill(unit, side) {
  const [name, detail] = skills[unit.talent];
  const timing = unit.tier===2 || unit.talent==='ROSE_GUARD' ? '首次出手' : '第二次出手';
  popup(unit.name, '<div class="skill-card"><div><small></small><h3></h3></div></div>'+
    '<p class="skill-description"></p><p class="skill-timing"></p>'+
    '<div><button class="primary" data-close>关闭</button></div>', side===0?'tech-skill':'magic-skill');
  const card = content.querySelector('.skill-card');
  card.prepend(sprites.portrait(side,unit.art,side===1));
  card.querySelector('small').textContent = faction[side]+' · '+rank[unit.tier];
  card.querySelector('h3').textContent = name;
  content.querySelector('.skill-description').textContent = detail;
  content.querySelector('.skill-timing').textContent = unit.talent==='MENDER'
    ? '第二次出手起就绪，有受伤或被减速的友军进入范围时施放。'
    : timing+'施放，随后每三次出手施放一次。';
}

function update() {
  state = api.state();
  byId('round').textContent = state.round+' / 10';
  byId('chips').textContent = number.format(state.chips);
  const scouting = state.phase==='SCOUT';
  const watching = state.phase==='FIGHT';
  const complete = state.phase==='FINAL';
  document.querySelector('.choice').hidden = !scouting || !state.chips;
  syncFight();
  fight.textContent = watching?'战斗进行中':complete?'开启新挑战':!scouting?'继续下一场':state.chips?'锁定并开战':'无筹码 · 仅观战';
  const locked = byId('locked-stake');
  locked.hidden = scouting || !state.stake;
  if (!locked.hidden) locked.textContent = '本场'+(state.stakeAll?'全押':'投入')+' '+number.format(state.stake)+' 筹码'+
    (watching?' · 已锁定':' · 返还 '+number.format(state.returned));
  teams.replaceChildren(...state.teams.map((team,side) => {
    const card = byId('team').content.firstElementChild.cloneNode(true);
    card.classList.toggle('magic',side===1);
    card.querySelector('header b').textContent = faction[side];
    const roster = card.querySelector('.roster');
    for (const unit of team.roster) {
      const row = document.createElement('li');
      const label = document.createElement('span');
      const count = document.createElement('b');
      label.textContent = unit.name;
      count.textContent = '×'+unit.count;
      const parts = [sprites.portrait(side,unit.art,side===1),label,count];
      if (skills[unit.talent]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'unit-skill';
        button.setAttribute('aria-haspopup','dialog');
        button.setAttribute('aria-label',unit.name+' · '+rank[unit.tier]+' · '+skills[unit.talent][0]);
        const tier = document.createElement('small');
        tier.className = unit.tier===2?'boss-tier':'';
        tier.textContent = rank[unit.tier];
        label.append(tier);
        button.append(...parts);
        button.onclick = () => showSkill(unit,side);
        row.append(button);
      } else row.append(...parts);
      roster.append(row);
    }
    const support = card.querySelector('.support');
    support.hidden = !scouting || !state.chips;
    support.textContent = side?'支持魔法':'支持科技';
    support.setAttribute('aria-pressed',String(side===selectedSide));
    support.onclick = () => {
      selectedSide=side;
      for (const [index, button] of Array.from(teams.querySelectorAll('.support')).entries()) {
        button.setAttribute('aria-pressed',String(index===side));
      }
      syncFight();
    };
    return card;
  }));
  stakes.replaceChildren(...['10%','25%','50%','全押'].map((label,index)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=label;
    button.disabled=index===3&&!state.allIn;
    button.title=button.disabled?'连续猜中三场后解锁':'';
    button.setAttribute('aria-pressed',String(selectedStake===index));
    button.onclick=()=>{
      selectedStake=index;
      for (const [i, control] of Array.from(stakes.children).entries()) control.setAttribute('aria-pressed',String(index===i));
    };
    return button;
  }));
  ledger.replaceChildren(...state.results.map(([round,winner,pick,net])=>{
    const entry=document.createElement('li');
    entry.textContent='第 '+round+' 场 · '+(winner<0?'平局':faction[winner]+'获胜')+
      ' · '+(pick<0?'仅观战':sign(net)+' 筹码');
    return entry;
  }));
  verdict.hidden=scouting||watching;
  if (!verdict.hidden) {
    verdict.dataset.tone=state.net>0?'win':state.net<0?'loss':'draw';
    byId('verdict-title').textContent=state.busted?'全押失败':complete?'挑战结束':
      state.winner<0?'平局':faction[state.winner]+'获胜';
    byId('verdict-detail').textContent=(state.stake?(state.net===0?'退回本金 '+number.format(state.returned):'净收益 '+sign(state.net))+' · ':'')+
      '剩余 '+number.format(state.chips)+' 筹码';
    if (!verdict.classList.contains('arriving')) verdict.classList.add('arriving');
  } else {
    verdict.classList.remove('arriving','leaving');
  }
  paint();
  queue();
}

function syncFight() {
  fight.disabled = advancing || arena.marching || state.phase==='FIGHT' ||
    (state.phase==='SCOUT' && state.chips>0 && selectedSide<0);
}

function paint() {
  for (const [i, id] of ['tech-hp','magic-hp'].entries()) byId(id).value=state.hp[i];
  const timer=state.phase==='SCOUT'?'VS':state.phase==='FIGHT'?Math.max(0,Math.ceil(24-state.time))+'秒':'结束';
  const clock=byId('clock');
  if (clock.textContent!==timer) clock.textContent=timer;
  arena.draw(state,performance.now()/1000);
  for (const [side, element] of callouts.entries()) {
    const cast = arena.casts[side];
    const name = cast ? skills[cast.talent]?.[0] : '';
    const message = name ? (cast.charging?'蓄力 · ':'')+name : '';
    element.hidden = !message;
    element.classList.toggle('casting',Boolean(message && !cast.charging));
    if (element.textContent!==message) element.textContent = message;
  }
}

function queue() {
  if (!frame && !dialog.open && !document.hidden && !byId('game').hidden &&
      (state.phase==='FIGHT' || arena.active || (state.phase==='SCOUT' && !motion.matches))) {
    frame=requestAnimationFrame(step);
  }
}

function step(now) {
  frame=0;
  if (dialog.open || document.hidden || byId('game').hidden) { last=0; return; }
  const dt=last?Math.min(.08,(now-last)/1000):0;
  last=now;
  const wasMarching=arena.marching;
  const wasStopped=arena.stopped;
  arena.tick(dt);
  if (wasMarching && !arena.marching) {
    if (advancing) { nextMatch(); return; }
    syncFight();
    paint();
  }
  if (state.phase==='SCOUT') {
    const tick=Math.floor(now/125);
    if (arena.marching || tick!==scoutFrame) {
      scoutFrame=tick;
      arena.draw(state,now/1000);
    }
    queue();
    return;
  }
  const previousPhase=state.phase;
  if (!wasStopped) pending+=dt;
  while(pending>=1/60) {
    api.step(1/60, arena.emit);
    pending-=1/60;
    if (arena.stopped) { pending=0; break; }
  }
  state=api.state();
  if (state.phase!==previousPhase) {
    arena.celebrate(state.winner, state.net);
    update();
    return;
  }
  paint();
  if (state.phase!=='FIGHT' && !arena.active) last=0;
  queue();
}

function resetBattleView() {
  last=0;
  pending=0;
  advancing=false;
  verdict.classList.remove('arriving','leaving');
  arena.clear();
}

function nextMatch() {
  if (state.phase==='FINAL') api.reset();
  else api.advance();
  selectedSide=-1;
  selectedStake=0;
  resetBattleView();
  if (api.state().phase==='SCOUT') arena.marchIn();
  update();
}

fight.onclick = () => {
  if (state.phase==='SCOUT') {
    if (!api.start(Math.max(0,selectedSide),selectedStake)) return;
    resetBattleView();
    update();
  } else if (!motion.matches && (state.phase==='FINAL' || state.round<10)) {
    advancing=true;
    syncFight();
    verdict.classList.remove('arriving');
    verdict.classList.add('leaving');
    arena.marchOut();
    last=0;
    queue();
  } else {
    nextMatch();
  }
};
byId('pause').onclick=showPause;
byId('play').onclick=enter;
byId('help').onclick=showHelp;
byId('retry').onclick=()=>location.reload();
dialog.addEventListener('close',()=>{ content.onchange=null; last=0; if(state)queue(); });
dialog.addEventListener('cancel',event=>{
  if (dialog.dataset.view==='restart') {
    event.preventDefault();
    showPause();
  }
});
content.addEventListener('click',e=>{ if(e.target.hasAttribute('data-close'))dialog.close(); });
document.addEventListener('visibilitychange',()=>{ last=0; if(state)queue(); });
motion.addEventListener('change',()=>{ if (state) queue(); });

async function decode(path) {
  const image = new Image();
  image.src = path;
  await image.decode();
  return image;
}

try {
  const [{setup}, background, atlas] = await Promise.all([
    import('./engine.mjs?v=arena-motion'), decode('./assets/arena-pixel.webp'), decode('./assets/fighters-expanded.webp'), decode('./assets/logo.webp'),
  ]);
  api=setup();
  sprites=loadSprites(atlas);
  arena=makeArena(document.querySelector('.arena canvas'),background,sprites,motion);
  const showcase=byId('showcase');
  showcase.prepend(sprites.portrait(0,4));
  showcase.append(sprites.portrait(1,4,true));
  byId('loading').hidden=true;
  byId('home').hidden=false;
} catch(error) {
  console.error(error);
  byId('loading').querySelector('p').textContent='战场资源加载失败，请重试。';
  byId('retry').hidden=false;
}
