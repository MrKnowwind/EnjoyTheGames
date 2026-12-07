import { loadSprites, makeArena } from './arena.mjs?v=prayer-pulse';

const byId = id => document.getElementById(id);
const faction = ['科技军团', '魔法议会'];
const rank = ['士兵','精英','首领'];
const skills = {
  FROST: ['磁脉冲', '磁脉冲击退敌人，伤害并减速目标附近的敌人。'],
  ASH_WHEEL: ['合金横扫', '撞锤横扫并击退主目标。生命降到 45% 后狂暴。'],
  QUAKE: ['重力震荡', '冲击波伤害、减速并击退周围敌人。'],
  VOLLEY: ['轨道火力', '技能至多额外发射两枚副弹，在主目标位置留下 4.3 秒的持续伤害区。'],
  ECLIPSE: ['月蚀印记', '伤害并削弱命中点附近的敌人。主目标沉默 2.55 秒，周围敌人沉默 1.6 秒。'],
  ROSE_GUARD: ['花冠护佑', '技力满时治疗一名友军，并为其提供相当于最大生命 18% 的护盾。自身获得两枚环绕花苞，受治疗的另一名友军获得一枚。花苞持续 6.4 秒，触碰敌人时造成伤害。'],
  WILDFIRE: ['日蚀炎柱', '锁定前方十字区域。从中心起，火柱依次沿四个方向升起。一次施法最多伤害同一敌人一次。'],
  SOLAR_FIREBALL: ['火球术', '普攻积攒技力。凝聚日焰火球攻击目标，附近敌人承受主目标伤害的 52%。'],
  SOLAR_WILDFIRE: ['燎原', '进入二阶段时点燃全场，持续 5 秒灼烧敌人。重叠的燎原会刷新时长。'],
  NIGHTFALL: ['影界穿行', '闪到目标身后，斩击并沉默。对低血量敌人造成更高伤害。'],
  MENDER: ['纳米修复', '普攻向敌人发射能量弹。技力满时为一名友军大量回血，并修复附近另一名伤员。主目标解除减速和沉默。'],
  DUSK_SHOT: ['磁轨穿刺', '优先朝射程内生命比例最低的敌方远程单位瞄准。锁定射线，蓄力 0.76 秒后贯穿蓝色直线内的所有敌人。'],
  BULWARK: ['矩阵屏障', '撞退主目标，并为自己和附近一名友军补充护盾。装甲降低受伤。'],
  MATRIX_WAVE: ['扩散矩阵', '普攻积攒技力。以自己为中心连续释放三道伤害波，并推开波及的敌人。最后一道蓝色波纹的半径接近半场。'],
  ORBITAL_BOMB: ['轨道轰炸', '技力随时间回复。锁定四个随机敌方位置并短暂吟唱，随后依次轰炸蓝圈。可以走位闪避，同一敌人每次最多承受两发。'],
  RAGE: ['链式电弧', '电弧最多再弹射三次，后续弹射伤害逐步降低。'],
  RIME_GUARD: ['霜晶壁垒', '攻击后补充护盾。护盾抵挡伤害时，降低攻击者的移动速度。'],
  VENOM: ['蛇毒刻印', '给目标施加两跳毒伤。阵亡后留下短时毒雾。'],
  BLOODAXE: ['血月突袭', '向敌人突进并横扫，伤害主目标周围的敌人并击退主目标。'],
  BLOOD_RAM: ['血怒冲撞', '锁定紫色路径后向前冲锋，伤害沿途敌人并击飞，短暂打断行动。'],
  EXECUTE: ['晨辉裁决', '普攻积攒技力。蓄力后横扫前方紫色扇形，对低于 40% 生命的敌人造成额外伤害。'],
  DAWN_LEAP: ['破晓天坠', '锁定能覆盖最多敌人的区域，跃起 1.36 秒。空中无法被选中。紫色落点随蓄力移动并填满，落地重击圈内敌人。'],
  WARD: ['护卫姿态', '为自己和附近一名友军补充护盾。'],
  RAM: ['撞击', '击退主目标并波及周围敌人。'],
  PIERCE: ['弹射', '强化射击，并向主目标附近另一名敌人弹射。'],
  EMBER: ['灼痕', '在主目标脚下留下小范围持续伤害区。'],
  AID: ['战地急救', '普攻向敌人发射法术。技力满时治疗一名友军，清除其减速和沉默。'],
  JAM: ['干扰斩', '沉默敌人 1.6 秒，打断其正在蓄力的技能。'],
  ANCHOR: ['锚定力场', '伤害并长时间减速周围敌人。'],
  SCAN: ['目标标记', '优先标记生命比例最低的后排单位，造成伤害并沉默 1.8 秒。'],
  MISSILE_SALVO: ['九联导弹齐射', '原地蓄力 1.25 秒，立刻获得 3 层挡伤护盾，每层完全挡下 1 次伤害。蓄力后分 3 波发射共 9 枚范围导弹。'],
  BULKHEAD: ['展开隔舱', '为附近生命比例最低、没有数值护盾的至多三名友军提供相当于各自最大生命 18% 的护盾。'],
  OVERLOAD: ['过载电场', '在敌人脚下留下持续放电区。'],
  PYRE: ['日冕封印', '点燃敌人脚下的大范围场地，二阶段持续更久。'],
  SHROUD: ['影缚印记', '优先锁定后排，造成伤害并沉默 2.8 秒。可移动时闪到目标身旁，毒圈接近闭合时留在原位。'],
  BLOOD_MOON: ['血月引力', '把附近敌人拉向自己并造成伤害。'],
  DAWN: ['破晓誓言', '治疗目标并清除减速和沉默。为自身施放时护盾为最大生命的 14%，为其他友军施放时为 22%。'],
  FUSE: ['熔芯倒计时', '生命降到 38% 时加速，2.3 秒后自爆。先击碎范围内敌人的数值护盾和全部挡伤层，再造成伤害并击退。提前被击毁时会中断。'],
  SAWBLADE: ['赤芯过载', '生命低于 50% 时，攻击间隔缩短 36%，同时逐渐消耗生命。'],
  CLOAK: ['幽频闪遁', '开场隐身 4.8 秒。技力充满后受击，会随机闪到至少 44 距离外并隐身 2 秒，同时重置攻击冷却，下一枪伤害提高 55%。隐身时可以开火，仍会受到范围伤害。禁锢期间保留技力。'],
  GALE: ['疾风圆斩', '优先追击远程敌人。普攻向前踏步挥斩，对上近战时会绕开再贴近。普攻积攒技力，蓄满后旋斩周围的敌人。'],
  DRONE: ['放出巡猎小械', '部署一台会追击并近战的巡猎小械，最多持续 8.5 秒。首次部署需要 100 技力，之后每次需要 156。小械在场时也会积攒技力。'],
  BIND: ['锁足咒', '开场即可释放一次。命中后禁锢目标 2.35 秒，目标仍可以攻击和施法。'],
  CHAIN: ['星弧接力', '雷光至多额外弹射两次，每跳伤害递减。每名被击中的敌人随后各承受一次落雷。'],
  METEOR: ['落星轰击', '约每 3.1 秒发射一枚重型星弹，落地时对主目标造成高额伤害，并波及附近敌人。'],
  PRAYER: ['持灯祈祷', '开始时获得相当于自身最大生命 54% 的护盾。附近有队友时，原地祈祷 4.8 秒，每 0.5 秒为周围友军增加相当于圣徒最大生命 3% 的护盾，最多累积到 11%。祈祷护盾破碎时伤害持有者周围的敌人，每个持有者每 2 秒最多触发一次。独自存活时，获得护盾后立刻恢复行动。'],
  CARBINE: ['战术点射', '每次普攻连续精确发射三枪。'],
  BUCKSHOT: ['近距霰弹', '向前方扇形喷射霰弹。敌人离枪口越近，承受的伤害越高。'],
  ENGINEER: ['架设连射炮塔', '开场自带 50 技力，首座炮塔需要 100，之后每座需要 182。炮塔持续 10 秒，在场时也会积攒技力。工程师没有普攻，在敌人未贴身时会优先维修自己的炮塔。'],
  GRAPPLE: ['翻滚投雷', '往侧后方翻滚，闪避直射弹丸，同时朝敌人投掷手雷。地面爆炸仍能命中翻滚中的步兵。'],
  LASER_BLADE: ['能量过载', '以较长的近战距离斩击。技力充满后为自己提供 27% 最大生命护盾，并在 4.5 秒内缩短攻击间隔。'],
  EXOSUIT: ['协同火力信标', '普攻在机炮单发和五发机枪扫射之间切换。信标持续 6 秒，站在信标范围内的其他友军攻击时，外骨骼兵会发射协同导弹。'],
  GARGOYLE: ['石化坠击', '在敌人附近盘旋，攻击时飞到目标正上方，短暂石化后垂直落下。悬浮时地面近战打不到它，落地后有 1.6 秒可以被近战攻击。'],
  MAGIC_GLOVE: ['捏握把戏', '普攻拍击，技力满后抓住附近一名敌人并持续造成伤害。首领被抓住的时间更短。'],
  GRIFFIN: ['掠阵俯冲', '开局垂直升空，在最高点锁定远程敌人最密集的区域，再斜向俯冲。落地后用爪击牵制敌人。'],
  HORN_RABBIT: ['角痕围猎', '以双倍数量登场。普攻留下持续 6 秒的角痕，所有独角兔对同一目标每层多造成 9% 伤害，最多 10 层。'],
  DEVOUR: ['吞食与消化', '扎根原地，藤蔓可延伸到全场，反复刺击尖端附近的敌人。清空后继续追击，或缩回换方向。技力满时秒杀身边一个非首领，或重创首领。随后消化 15 秒，期间停止攻击和回技力，缓慢回血。'],
  VOID_JELLY: ['虚空潮汐', '触须能伸到普通近战够不到的位置，受击目标会短暂随机移动。施放后随身携带大范围伤害光环，持续 5.4 秒。'],
  FIELD_TURRET: ['连射', '工程师架设的自动炮塔。'],
};
const traits={
  PHASE_GUARD:['折跃护幕','首次折跃时获得一层护幕，可抵挡下一次战斗伤害。'],
  QUAKE:['重型装甲','开场获得相当于最大生命 16% 的护盾。进入二阶段后，近战普攻追加一记较轻的打击。'],
  VOLLEY:['协同火力','普攻可向另一名敌人发射一枚副弹。'],
  BULWARK:['矩阵装甲','开场获得相当于最大生命 16% 的护盾，战斗伤害减轻 18%。'],
  RAGE:['临界过载','生命降到 45% 时狂暴，攻击间隔缩短，攻击伤害提高并立即补充技力。阵亡后留下持续电场。'],
  WILDFIRE:skills.SOLAR_WILDFIRE,
  NIGHTFALL:['影袭步法','开战时可主动绕到敌人身后两次，进入第二阶段后刷新次数。影界穿行的技力随时间回复。'],
  BLOODAXE:['血月狂暴','生命降到 45% 时狂暴，攻击加快、伤害提高并补充技力。狂暴后的攻击会回复生命。'],
  EXECUTE:['审判护甲','开场获得相当于最大生命 10% 的护盾。攻击对低于 40% 生命的敌人有额外伤害。'],
};
const backgrounds = [
  {
    0:'盾卫机兵原本守在工坊闸门口，后来跟随军团保护远征队。',
    1:'脉冲无人机是从矿区巡检机改装来的，擅长在障碍物间寻找射击窗口。',
    6:'这名受雇的边境佣兵换上了轻型外骨骼，负责近身护送。',
    7:'液压工兵平时切割废旧装甲，上战场时沿用那套履带和锯具。',
    8:'电弧步兵背着便携电容，专门穿过狭窄工事开辟路线。',
    9:'潜跃斥候总在巡逻队之前出发，靠轻型装甲快速穿过战线。',
    14:'旧矿场把这种爆破车派去清除坍方，军团只更换了它的调速器。',
    15:'赤芯锯兵的锯盘原是拆船工具，过载时会连自身的冷却液一起烧掉。',
    16:'幽频狙击手靠低热装甲维持伪装，常在敌人发现它之前就射出第一发子弹。',
    17:'蜂巢机师背着巡猎小械的收纳舱，平日靠它们寻找受损管线。',
  },
  {
    0:'符文侍卫守过许多旧法塔，盾面记着他们巡守过的道路。',
    1:'星火弓手在暮色山道巡逻，习惯从移动的火把间辨认目标。',
    6:'这名受雇的边境佣兵带着磨旧的皮盾，替议会护送学徒。',
    7:'烈焰学徒从炉房学习控火，出战时仍带着那根旧木杖。',
    8:'林语医士沿林缘村落行医，战袍里缝着从故乡带出的草药。',
    9:'疾风剑客曾在峡谷驿道送信，过招时仍像避开迎面乱石那样灵巧。',
    14:'缚纹法师看守过旧塔的咒锁，擅长把符文链钉进地面。',
    15:'风暴导灵者曾在高塔引雷，知道怎样让一道闪电越过多枚导石。',
    16:'落星咒师把陨石碎片装进匣石，只有法阵稳定后才敢释放。',
    17:'守祷圣徒在关隘为行旅守夜，祈祷时会把一道庇护分给身边的人。',
  },
];
const dialog = document.querySelector('dialog');
const content = byId('dialog-content');
const teams = byId('teams');
const fight = byId('fight');
const stakes = byId('stakes');
const ledger = byId('ledger').querySelector('ol');
const callouts = document.querySelector('.skill-callouts');
const calloutRows = new Map();
const speedButton = byId('battle-speed');
const verdict = byId('verdict');
const alert = byId('arena-alert');
const number = new Intl.NumberFormat('zh-CN');
const sign = value => value > 0 ? '+'+number.format(value) : number.format(value);
let api, arena, sprites, state, frame=0, last=0, scoutFrame=-1, pending=0, selectedSide=-1, selectedStake=0;
let advancing=false, battleSpeed=1;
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
    '<ol><li>观察双方随机抽出的阵容，点按兵种查看详情。有主动技能的单位，生命条下方会显示技力条。</li>'+
    '<li>分配虚拟筹码后观战。单位自动行动，点按暂停键旁的倍率可切换观战速度。</li>'+
    '<li>技力会通过普攻或随时间积攒。满条后择机施放小技能。首领的追加技能使用独立冷却。</li>'+
    '<li>30 秒后双方攻击上升，45 秒后毒圈开始收缩，圈外持续掉血。</li>'+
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

function showUnit(unit, side) {
  const [name, detail] = skills[unit.talent] ?? (unit.passive
    ? ['开场护盾','入场时获得相当于最大生命 16% 的护盾。受伤时先扣护盾，再扣生命。']
    : ['基础攻击',unit.role===2?'远距离射击单个敌人。':'用电弧攻击单个敌人。']);
  popup(unit.name, '<div class="skill-card"><div><small></small><h3></h3></div></div>'+
    '<p class="unit-background" hidden></p><p class="skill-description"></p><p class="skill-timing" hidden></p>'+
    '<div class="boss-details"></div>'+
    '<div><button class="primary" data-close>关闭</button></div>', side===0?'tech-skill':'magic-skill');
  const card = content.querySelector('.skill-card');
  card.prepend(sprites.portrait(side,unit.art,side===1));
  card.querySelector('small').textContent = faction[side]+' · '+rank[unit.tier];
  card.querySelector('h3').textContent = name;
  content.querySelector('.skill-description').textContent = detail;
  const bio = content.querySelector('.unit-background');
  const background = backgrounds[side][unit.art];
  if (background) {
    bio.hidden = false;
    bio.textContent = background;
  }
  if (unit.phases>1) {
    const timing = content.querySelector('.skill-timing');
    timing.hidden = false;
    timing.textContent = '第二阶段 · 首次生命归零时恢复 40% 最大生命，获得护盾并进入狂暴。'+
      (unit.identity==='WILDFIRE'?'触发燎原。':'释放持续伤害领域。');
  }
  const list = content.querySelector('.boss-details');
  const extras = [unit.leap,unit.salvo,unit.extra && {talent:unit.extra,initial:unit.initial,cooldown:unit.cooldown},unit.technique].filter(Boolean);
  function addEntry(heading,detail,core=false) {
    const entry=document.createElement('section');
    entry.className='extra-skill';
    if(core) entry.dataset.core='';
    const title=document.createElement('h3'), description=document.createElement('p');
    title.textContent=heading;
    description.textContent=detail;
    entry.append(title,description);
    list.append(entry);
  }
  for (const move of extras) {
    const [name,detail] = skills[move.talent];
    const core=move.talent===unit.coreTalent;
    addEntry(name+(core?' · 核心技能':' · 独立冷却'),
      '初动 '+move.initial+' 秒，冷却 '+move.cooldown+' 秒。'+detail,core);
  }
  if (traits[unit.identity]) {
    const [heading,detail]=traits[unit.identity];
    addEntry(heading+' · 被动',detail);
  }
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
      if (unit.tier>0) {
        const tier = document.createElement('small');
        tier.className = unit.tier===2?'boss-tier':'';
        tier.textContent = rank[unit.tier];
        label.append(tier);
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'unit-skill';
      button.setAttribute('aria-haspopup','dialog');
      button.setAttribute('aria-label',unit.name+' · '+rank[unit.tier]);
      button.append(sprites.portrait(side,unit.art,side===1),label,count);
      button.onclick = () => showUnit(unit,side);
      row.append(button);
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
  const timer=state.phase==='SCOUT'?'VS':state.phase==='FIGHT'?Math.floor(state.time)+'秒':'结束';
  const clock=byId('clock');
  if (clock.textContent!==timer) clock.textContent=timer;
  const zone = state.phase==='FIGHT'
    ? state.time>=45?'ring':state.attackBoost>1?'frenzy':'' : '';
  if (alert.dataset.zone!==zone) {
    alert.dataset.zone = zone;
    alert.hidden = !zone;
    alert.textContent = zone==='ring'?'毒圈收缩 · 圈外持续伤害':zone==='frenzy'?'双方攻击提升':'';
  }
  arena.draw(state,performance.now()/1000);
  const casts = arena.casts;
  for (const [cast, row] of calloutRows) {
    if (!casts.includes(cast)) {
      row.remove();
      calloutRows.delete(cast);
    }
  }
  const slotsBySide = [0,0];
  for (const cast of casts) slotsBySide[cast.side]++;
  for (const cast of casts) {
    let row = calloutRows.get(cast);
    if (!row) {
      row = document.createElement('div');
      row.dataset.faction = cast.side===0?'tech':'magic';
      const name = document.createElement('span');
      if (cast.actor>=0) row.append(sprites.portrait(cast.side,cast.actor,cast.side===1));
      row.append(name);
      calloutRows.set(cast,row);
      callouts.append(row);
    }
    if(row.dataset.count!==String(cast.count)) {
      row.dataset.count=cast.count;
      row.lastElementChild.textContent=(cast.label?cast.label+' · ':'')+skills[cast.talent][0]+(cast.count>1?' ×'+cast.count:'');
    }
    row.style.setProperty('--slot',--slotsBySide[cast.side]);
    row.classList.toggle('leaving',cast.leaving);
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
  if (!wasStopped) pending+=dt*(previousPhase==='FIGHT'?battleSpeed:1);
  while(pending>=1/60) {
    arena.tickCombat(1/60);
    api.step(1/60, arena.emit);
    pending-=1/60;
    if (arena.stopped) { pending=0; break; }
  }
  state=api.state();
  if (state.phase!==previousPhase) {
    arena.celebrate(state.net);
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
speedButton.onclick=()=>{
  battleSpeed=battleSpeed===1?2:1;
  speedButton.textContent=battleSpeed+'×';
  speedButton.setAttribute('aria-pressed',String(battleSpeed===2));
};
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
  const [{setup}, background, atlas, specialists, reinforcements, motionAtlas, beacon, swordAtlas] = await Promise.all([
    import('./engine.mjs?v=prayer-pulse'), decode('./assets/arena-pixel.webp'), decode('./assets/fighters-expanded.webp'),
    decode('./assets/specialists.webp'), decode('./assets/reinforcements.webp'), decode('./assets/reinforcement-motion.webp?v=countershot'),
    decode('./assets/fire-control-beacon.webp'), decode('./assets/sword-motion.webp').catch(()=>null),
    decode('./assets/logo-pixel.webp'),
  ]);
  api=setup();
  sprites=loadSprites(atlas,specialists,reinforcements,motionAtlas,beacon,swordAtlas);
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
