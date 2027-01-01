import {preparePack} from './pack-art.mjs?v=1.4.0';
import {measureSprite} from './sprite-motion.mjs?v=1.3.11';
import {mountCrest,loadingMark,createGate,latchTime,gateDuration} from './crest.mjs?v=1.2.2-gate';
import {weatherBadge,backdrop,insignia} from './ornaments.mjs?v=1.2.4';
import {night, sky} from './visuals.mjs?v=1.2.4';
import {badgeImage,badges} from './status-icons.mjs?v=1.4.0-bonus';
import { loadSprites, makeArena } from './arena.mjs?v=1.4.0-clock';
import { makeCoinFeedback, makeSeal } from './coin-feedback.mjs?v=1.3.13';
import { readProgress, writeProgress } from './local-records.mjs?v=1.0.16';
import {createAwards,settleAwards,awardsView,notifyAwards} from './achievements.mjs?v=1.3.12-feedback';
import { makeTutorialOverlay } from './tutorial-overlay.mjs?v=1.2.2';
import { makeGameAudio } from './game-audio.mjs?v=1.3.0';

const audio=makeGameAudio();
const plates=new Map();
// Generate static scenery off the main thread. The arena also supports cold cache misses.
if (typeof OffscreenCanvas!=='undefined' && typeof Worker!=='undefined') {
  try {
    const worker=new Worker(new URL('./terrain-worker.mjs?v=1.2.4',import.meta.url),{type:'module'});
    worker.onmessage=({data})=>plates.set(data.key,data.plate);
    worker.onerror=event=>{ event.preventDefault(); worker.terminate(); };
  } catch { /* Embedded browsers may disallow workers. */ }
}
const itemSounds={AIRSTRIKE:'airstrike',SPOTLIGHT:'spotlight',LIFE_MIST:'mist',SUPPLY_DROP:'summon',PIGGY_BANK:'coin'};

const byId = id => document.getElementById(id);
const faction = ['科技军团', '魔法议会'];
const rank = ['士兵','精英','首领'];
const battleItems = {
  AIRSTRIKE:['空袭','发起 3 轮空袭，每轮投下 6 枚炸弹，落点主要集中在战场中部，也可能波及两翼。双方都可能受伤。'],
  SPOTLIGHT:['探照灯','快速随机移动，持续 30 秒。照亮的单位伤害提高 25%，在迷雾中会暴露位置。'],
  LIFE_MIST:['生命喷雾','双方存活单位每秒回复 15 点生命，持续 7 秒。'],
  SUPPLY_DROP:['空投物资','附近单位优先攻击。击碎者和箱子周围双方单位回复 30% 最大生命。击碎者攻击力提升 50%，攻击间隔缩短 25%，持续 8 秒。'],
  PIGGY_BANK:['存钱罐','两侧各钻出一只小猪，吸引附近单位攻击。我方每次命中获得 10 金币加投入的 1%。每只受击 10 次后无敌退场。'],
};
const weatherInfo = {
  CLEAR: ['☀','晴天','天气平稳，双方按常规规则作战。'],
  THUNDERSTORM: ['ϟ','雷暴雨','雷电会在红圈预警后击中战场，伤害落点附近的单位。战斗持续一段时间后，多处会同时落雷。在迷雾中，雷光会短暂照亮并暴露附近单位。'],
  SANDSTORM: ['≋','沙尘暴','双方攻击距离略微缩短。顺风移动更快，逆风移动更慢。'],
  ECLIPSE: ['◉','日食','双方单位的攻击力和移动速度提升。蚀环守卫有时会从天而降，攻击双方。'],
};
const windDirections=['向右','向右下','向下','向左下','向左','向左上','向上','向右上'];
const skills = {
  FOUNDRY:['机械出舱','每次技力充满，依次放出 3 台巡猎小械或机械蜘蛛，种类随机。多座制造站分批启动，召唤蜘蛛的爆炸半径缩小。'],
  DISC:['三刃回旋','技力充满后，接下来的 3.6 秒里每次同时投出 3 枚高速飞轮。两侧飞轮各造成 78% 攻击伤害。'],
  TREANT:['盘根牵引','伸出树根将目标拉到身边，禁锢 0.8 秒。优先选择可移动的远程敌人，无法移动的目标不会被拖走。'],
  ALPHA:['长嗥','头狼发出长嗥，全场友方狼群的移动速度提高 32%，攻击速度提高 35%，持续 4.5 秒。'],
  WOLF:['扑咬','跟随头狼从侧翼接近猎物。扑咬造成流血，持续 1.8 秒。'],
  AQUA:['高压双枪','滚动时减伤 35%。展开双枪，锁定一名敌人持续 3 秒，每 0.2 秒造成 33% 攻击伤害。目标失效或离开射程时提前收拢，滚动 2 秒后可再次展开。'],
  HAWK:['火雨投放','朝敌群附近的三个随机落点投放燃烧榴弹。落地造成 72% 攻击伤害，留下持续 5 秒的火场，每 0.6 秒造成约 15% 攻击伤害并点燃敌人。'],
  WORM:['超载暴走','持续 7 秒，巡游速度提高 80%，撞击伤害升至 4 倍，关节射击间隔减半。'],
  LANCE:['骑枪突进','紫色路径预警 0.35 秒后，沿锁定方向冲锋约 63 距离。每名沿途地面敌人受到一次 132% 攻击伤害、击退和 0.52 秒眩晕。'],
  YETI:['极寒吐息','朝目标持续喷出矩形暴风雪 4 秒，缓慢追踪。每 0.4 秒造成 32% 攻击伤害并施加寒冷，移速降低 35%，攻速降低 25%，持续 2 秒。'],
  BAMBOO:['万竹归宗','在目标周围展开半径 58 的剑域，预警 0.7 秒后穿梭 6 次，每次造成 85% 路径伤害，优先换目标，穿梭时不可选中。归鞘时对域内敌人造成 250% 攻击伤害。整次剑阵仅命中一个敌人时，归鞘后对其追加一斩，造成 100% 攻击伤害。剑阵对精英伤害提高 15%，对 Boss 提高 30%。'],
  RAY:['湮灭扫射','头部快速扫出蓝黑色激光，每名扫中的敌人受到一次 145% 攻击伤害。'],
  LEAF_STEP:['踏竹留影','留下残影，突入后排，沿途造成 150% 攻击伤害。2.5 秒后回斩，造成 180% 攻击伤害。原位置在圈外时放弃回身。'],
  GRENADIER:['快速装填','一次装满 3 发。每次抛射消耗 1 发，对半径 24 内的敌人造成 100% 攻击力伤害，可越过障碍。弹药用尽后开始回复技力。'],
  GYRO:['感应放电','无普攻。受敌方伤害时，对半径 22 内敌人造成 100% 攻击力伤害。阵亡后留下磁能节点，连接陀螺和其他节点。每 0.5 秒造成 32% 攻击力伤害，交叉处不叠加。'],
  CAPACITOR:['聚能放电','固定在前排，普攻击出电弧。吸收全部磁能节点，每枚回复 14% 最大生命，并随机电击射程内一名敌人，造成 240% 攻击力伤害。没有节点时抛出一枚。'],
  MINOTAUR:['破阵重劈','锁定远处敌人，蓄力 0.85 秒后冲撞，击飞沿途敌人并造成 104% 攻击力伤害。终点劈砍半径 25，造成 145% 攻击力伤害。'],
  CENTAUR:['三弦齐射','蓄力 0.72 秒，向三个方向各射一箭。每箭仅命中首个目标，造成 125% 攻击力伤害并击退 6 场地单位。多箭命中同一目标时，击退距离叠加。'],
  SLIME:['分裂','阵亡后分裂成 3 只小史莱姆。小史莱姆基础生命 11、攻击 3，阵亡后不会再分裂。'],
  SPIDER:['触发自爆','没有普攻。接近可选敌人至 12 场地单位，或被击杀时，在当前位置点燃 1 秒引线。爆炸对周围 32 场地单位内的敌人造成 260% 攻击力伤害。'],
  MORTAR:['区域炮击','固定在原地，向敌军阵地炮击。迷雾中，准星会快速扫查战场，视野半径为 15。锁定后，每隔 0.48 秒落下一发炮弹，共 5 发。每发对半径 18 内的敌人造成 142% 攻击力伤害，同一敌人至多受 3 发影响。炮弹可越过障碍。'],
  SHREDDER:['全向破片扫射','没有普攻。施法期间移速降至 50%，蓄力 1 秒后每 0.25 秒向周围随机发射一次扇形破片，共 10 次。射程 86，伤害随距离从 120% 攻击力降至 32%。直射破片受地形阻挡。'],
  GOLEM:['巨石投掷','举石 0.64 秒后，向 82 场地单位内的敌人投出巨石。巨石飞行 0.59 秒后落地，对半径 24 内的敌人造成 80% 攻击力伤害并眩晕 0.9 秒，首领为 0.45 秒。'],
  STORM:['三相风暴','没有普攻，每次施法随机选择龙卷、落雷或聚风场。'],
  STORM_TORNADO:['沿地龙卷','龙卷沿最长 82 场地单位的路径前进。同一敌人受击一次，承受 130% 攻击力伤害并被击飞 0.54 秒，首领为 0.24 秒。'],
  STORM_LIGHTNING:['落雷','在施法者周围 63 场地单位内降下 4 道落雷。每次击中半径 13 内的敌人，造成 185% 攻击力伤害。'],
  STORM_PULL:['聚风场','原地引导并减速半径 43 内的敌人。每隔 0.47 秒吸附并伤害一次，共 5 次。每次造成 25%～82% 攻击力伤害，越靠近中心伤害越高。'],
  BLOOD_SWORD:['纳刀反斩','嘲讽当前攻击目标，后撤并纳刀。从后撤到反斩前，该目标会优先攻击血武士，并在迷雾中持续看见他。纳刀等待 2 秒，期间获得 80% 免伤。受敌方攻击时免疫该次伤害，并以攻击者为中心反斩三次，半径 21，伤害倍率为 80%／80%／120%。若 2 秒内未被触发，则斩出弱化版，半径 18，伤害倍率为 32%／32%／48%。'],
  FROST: ['磁脉冲', '将主目标击退 10 场地单位，波及命中点半径 43 场地单位内的敌人，并使其麻痹 3 秒。'],
  ASH_WHEEL: ['合金横扫', '击退主目标 10 场地单位，并对命中点半径 42 内的其他敌人造成主目标这一击 42% 的伤害。'],
  QUAKE: ['重力震荡', '蓄力 0.72 秒后，对目标周围半径 54 内的敌人造成 76% 攻击力伤害，减速 1.6 秒并击退 13 场地单位。'],
  VOLLEY: ['轨道火力', '技能至多额外发射两枚副弹，在主目标位置留下 4.3 秒的持续伤害区。'],
  ECLIPSE: ['月蚀印记', '主目标沉默 2.55 秒。半径 40 内的其他敌人承受主目标这一击 68% 的伤害，并沉默 1.6 秒。两者均受削弱，攻击伤害降低 21%，持续 3 秒。'],
  ROSE_GUARD: ['花冠护佑', '技力满时治疗一名友军，并为其提供相当于最大生命 18% 的护盾。自身获得两枚环绕花苞，受治疗的另一名友军获得一枚。花苞持续 6.4 秒，触碰敌人时造成伤害。'],
  WILDFIRE: ['日蚀炎柱', '蓄力 0.60 秒后在中心升起半径 14 的火柱，造成 111% 攻击力伤害。随后沿四个方向依次升起半径 12 的火柱，各造成 87% 攻击力伤害。每个敌人最多受击一次。'],
  SOLAR_FIREBALL: ['火球术', '普攻积攒技力。凝聚日焰火球攻击目标，附近敌人承受主目标伤害的 52%。'],
  SOLAR_WILDFIRE: ['燎原', '进入二阶段时点燃全场，持续 5 秒灼烧敌人。重叠的燎原会刷新时长。'],
  NIGHTFALL: ['影界穿行', '闪到目标身后，斩击并沉默 1.6 秒。对生命低于 40% 的敌人额外造成 32% 伤害。'],
  MENDER: ['纳米修复', '链接射程内的友军，最多 5 名，持续 7 秒。每秒为每名目标回复相当于自身攻击力 36% 的生命。转移目标护盾结算后 25% 的非环境伤害，维修机实际承受转移量的 80%。45 秒后治疗减半，链接结束后才恢复技力。'],
  DUSK_SHOT: ['磁轨穿刺', '锁定普攻射程内的敌人。蓄力 0.76 秒后发射宽 34 的射线，对路径上的敌人造成 275% 攻击力伤害。射线可穿过单位，碰到场景障碍时停止。'],
  BULWARK: ['矩阵屏障', '撞退主目标，并为自己和附近一名友军补充护盾。装甲降低受伤。'],
  MATRIX_WAVE: ['扩散矩阵', '蓄力 0.52 秒后，以自己为中心每隔 0.34 秒放出一道伤害波。三道波的半径依次为 32、72、128，击退距离依次为 7、10、13 场地单位。'],
  ORBITAL_BOMB: ['轨道轰炸', '锁定四个敌方位置，蓄力 1.16 秒后每隔 0.11 秒轰炸一处。每发半径 16，造成 94% 攻击力伤害，同一敌人最多承受两发。'],
  RAGE: ['链式电弧', '电弧最多再弹射三次，每跳范围为 56 场地单位，伤害依次为首击的 62%、49%、36%。'],
  RIME_GUARD: ['霜晶壁垒', '技力满时通过攻击把护盾补至最大生命的 20%。'],
  VENOM: ['蛇毒刻印', '使目标中毒，共两跳，每隔 0.67 秒造成 22% 攻击力伤害。'],
  BLOODAXE: ['血月突袭', '突进并击退主目标 10 场地单位，对命中点半径 45 内的其他敌人造成主目标这一击 42% 的伤害。'],
  BLOOD_RAM: ['血怒冲撞', '锁定紫色路径后向前冲锋，伤害沿途敌人并击飞，短暂打断行动。'],
  EXECUTE: ['晨辉裁决', '蓄力 0.58 秒后横扫前方半径 48 的扇形，造成 155% 攻击力伤害。对生命低于 40% 的敌人额外造成 32% 伤害。'],
  DAWN_LEAP: ['破晓天坠', '标记落点，跃起 1.36 秒。空中无法被选中。落地时重击圈内敌人。'],
  WARD: ['护卫姿态', '为自己和 45 场地单位内一名没有护盾的友军补充护盾，护盾值为各自最大生命的 14%。'],
  RAM: ['撞击', '击退主目标 10 场地单位，并对命中点半径 41 内的其他敌人造成主目标这一击 42% 的伤害。'],
  PIERCE: ['弹射', '强化射击，伤害提高 25%。在主目标周围 56 场地单位内额外弹射一次，造成主目标这一击 62% 的伤害。'],
  EMBER: ['灼痕', '在主目标脚下留下燃烧区，持续 4.2 秒。敌人持续受伤并陷入燃烧。'],
  AID: ['战地急救', '立即为射程内一名友军回复相当于攻击力 120% 的生命，并清除减速、麻痹和沉默。随后持续治疗 3 秒，每秒回复约 30%。战斗 45 秒后施放时，治疗量减半。'],
  JAM: ['干扰斩', '沉默敌人 1.6 秒，打断其正在蓄力的技能。'],
  ANCHOR: ['锚定力场', '蓄力 0.83 秒后，对自身周围半径 58 内的敌人造成 68% 攻击力伤害，并减速 3.2 秒。'],
  SCAN: ['目标标记', '标记一名敌人，造成伤害并沉默 1.8 秒。'],
  MISSILE_SALVO: ['九联导弹齐射', '原地蓄力 1.25 秒，立刻获得 3 层挡伤护盾，每层完全挡下 1 次伤害。蓄力后分 3 波发射共 9 枚范围导弹。'],
  BULKHEAD: ['展开隔舱', '为附近至多三名没有数值护盾的友军提供相当于各自最大生命 18% 的护盾。'],
  OVERLOAD: ['脉冲电场', '在敌人脚下留下半径 37 的电场，持续 4.9 秒，每次放电造成 34% 攻击力伤害。'],
  PYRE: ['日冕封印', '点燃敌人脚下半径 44 的区域，持续 5.2 秒，二阶段延长至 6.7 秒。每次火场伤害为攻击力的 34%，并施加燃烧。'],
  SHROUD: ['影缚印记', '锁定一名敌人，造成 85% 攻击力伤害并沉默 2.8 秒。可移动时闪到目标身旁。'],
  BLOOD_MOON: ['血月引力', '蓄力 0.83 秒后，使自身周围半径 67 内的敌人朝自己移动 12 场地单位，并造成 47% 攻击力伤害。'],
  DAWN: ['破晓誓言', '治疗目标并清除减速、麻痹和沉默。为自身施放时护盾为最大生命的 14%，为其他友军施放时为 22%。'],
  FUSE: ['熔芯倒计时', '生命降至 38% 时加速，2.3 秒后自爆。清除半径 47 内敌人的护盾和挡伤层，造成 470% 攻击力伤害，附加击退和燃烧。提前被击毁会中断自爆。'],
  SAWBLADE: ['过载', '生命低于 50% 时进入过载，攻击间隔缩短 36%，每 0.75 秒流失最大生命的 1.8%。'],
  CLOAK: ['幽频闪遁', '技力充满后受击，会随机闪到至少 44 距离外并隐身 2 秒，同时重置攻击冷却，下一枪伤害提高 55%。禁锢期间保留技力。'],
  GALE: ['疾风圆斩', '蓄力 0.37 秒，对半径 28 内的敌人造成 134% 攻击力伤害。'],
  DRONE: ['放出巡猎小械', '部署一台会追击并近战的巡猎小械，最多持续 8.5 秒。小械在场时也会积攒技力。'],
  BIND: ['锁足咒', '命中后禁锢目标 2.35 秒，目标仍可以攻击和施法。'],
  CHAIN: ['星弧接力', '雷光最多额外弹射两次，每跳范围为 56 场地单位，伤害依次为首击的 62% 和 49%。仍存活的受击者各承受一次落雷，造成 49% 攻击力伤害。首击后 0.22 秒落雷，两次弹射分别在首击后 0.30 秒和 0.38 秒落雷。'],
  METEOR: ['落星轰击', '约每 3.1 秒发射一枚重型星弹，落地时对主目标造成高额伤害，并波及附近敌人。'],
  PRAYER: ['持灯祈祷', '开始时获得自身最大生命 54% 的护盾，原地祈祷 4.8 秒，每 0.5 秒为附近友军增加相当于圣徒最大生命 3% 的护盾，最多累积到 11%。护盾破碎时伤害持有者周围的敌人，每位持有者各有 2 秒触发间隔。场上只剩圣徒时，只给自身护盾并继续行动。'],
  CARBINE: ['战术点射', '每次普攻连续精确发射三枪。'],
  BUCKSHOT: ['近距霰弹', '向前方喷射扇形霰弹，射程 43，距离越近伤害越高。'],
  ENGINEER: ['架设连射炮塔', '架设耗时 0.64 秒，炮塔最多持续 10 秒，同一时间至多存在一座。炮塔在场时也会恢复技力。'],
  GRAPPLE: ['翻滚投雷', '往侧后方翻滚，闪避直射弹丸，同时朝敌人投掷手雷。地面爆炸仍能命中翻滚中的步兵。'],
  LASER_BLADE: ['裂光斩', '斩击距离为 43。获得 4.5 秒光刃共振，剑波从命中点向后延伸 48 场地单位，造成该次攻击 72% 的伤害。首次施放获得最大生命 27% 的护盾，后续每次获得 13.5%。'],
  EXOSUIT: ['协同火力信标', '信标持续 6 秒，范围内的其他友军攻击时，外骨骼兵会发射协同导弹。'],
  GARGOYLE: ['石化坠击', '盘旋接近目标，从正上方石化落下。滞空时地面近战无法攻击它，所受远程伤害降低 28%。落地后有至少 1.6 秒可被近战攻击，然后用 0.58 秒垂直升空。'],
  MAGIC_GLOVE: ['捏握把戏', '抓住附近敌人，使其暂时无法行动并持续受伤。士兵和精英被抓住 1.58 秒，首领被抓住 0.76 秒。'],
  GRIFFIN: ['掠阵俯冲', '首次发现敌人时发动俯冲。垂直升空 0.48 秒，再斜向俯冲 0.57 秒，伤害落点半径 29 内的敌人。落地后改用爪击。'],
  HORN_RABBIT: ['角痕围猎', '以双倍数量登场。普攻留下持续 6 秒的角痕，所有独角兔对同一目标每层多造成 9% 伤害，最多 10 层。'],
  DEVOUR: ['吞食与消化', '吞掉身边的非首领，或对首领造成约 6.5 倍自身攻击力加其 7% 最大生命的伤害。消化从 5 秒起，按实际扣除的生命和护盾延长，最多 18 秒。消化期间缓慢回血，暂停攻击和回技力。'],
  VOID_JELLY: ['虚空潮汐', '伤害光环持续 5.4 秒，每隔 0.65 秒对半径 71 内的敌人造成 34% 攻击力伤害。'],
  FIELD_TURRET: ['连射', '工程师架设的自动炮塔。'],
};
const traits={
  FOUNDRY:['固定工坊','无法移动或普通攻击，依靠召唤物作战。'],
  DISC:['回收变向','飞轮离手后仍可移动，主动拉开距离，接住飞轮后才能再次投掷。'],
  TREANT:['树皮护甲','开场获得相当于最大生命 16% 的护盾。'],
  ALPHA:['围猎','每群只有一只头狼，其余为普通狼。扑咬命中后每 0.6 秒造成 1 点流血伤害，共 3 次。再次命中刷新持续时间。'],
  HAWK:['烈焰喷射','近地悬浮，可被近战攻击，不触发地雷，但会受到爆炸伤害。锁定朝向向正前方喷火，最长 1.8 秒。喷射时上下对位，前后移动保持距离，停火后才能转向。喷中 21 距离内的近身敌人时，自身后撤 13 并将敌人推开 10，冷却 4 秒。约 35° 扇形内每 0.3 秒造成 31% 攻击伤害。燃烧每 0.5 秒造成 12% 攻击伤害，持续 3 秒，可刷新。'],
  WORM:['机械巡游','盘旋冲过敌阵，拉开距离后回转。头部撞击造成 20% 攻击伤害和侧向击退。8 个关节各有独立生命，实际损失生命的 24% 反馈至头部，随机发射激光，损毁后立即爆破，后方关节沿路径补位。全部损毁后仅保留装饰尾节。头部在蓝色扇区预警 0.36 秒后扫射。扫射后锁定可见高输出目标，蓄力 0.42 秒后发射贯穿炮，对锁定目标造成 165% 攻击伤害，沿途其他敌人受到 85%。命中后关节优先集火该目标 3 秒。头部阵亡时整机摧毁。'],
  LANCE:['皇家冲阵','开场亮起紫色路径，0.35 秒后直冲战场另一端，伤害和控制同骑枪突进。平时以骑枪突刺。'],
  YETI:['冰原巨力','边靠近边投雪球，造成 86% 攻击伤害。距离地面目标 32 以内改用重拳，造成 152% 攻击伤害。'],
  BAMBOO:['一叶知秋 · 醉里听风','三式轮流造成 90%、100%、130% 攻击伤害，命中积 1 层剑意。满 4 层后下次普攻穿身，造成 180% 路径伤害。首次半血时闪向安全处，饮酒 3 秒，每 0.5 秒回复 3% 最大生命。受击时中断饮酒，格挡并闪至攻击者身侧反击，造成 100% 攻击伤害，短暂无敌 0.35 秒。此后攻速提高 20%，只需 3 层剑意，留影冷却缩至 5 秒。每场首次受到非环境致命伤时以竹影替身脱离，恢复至 18% 生命，召出两个不限时、可被击杀的分身。分身拥有本体 14% 生命，轻微吸引附近敌人的攻击，每次斩击造成 22% 攻击伤害，本体阵亡时消散。'],
  CENTAUR:['惊弦疾驰','受敌方伤害时进入疾驰，移速提升至 420%，持续 1.2 秒。结束后冷却 3 秒。'],
  BLOOD_SWORD:['血印','全场每有一个单位死亡，获得一层血印，使攻击力提高 2%、最大生命提高 1%，最多 10 层。平时以最长 19 场地单位的快速滑步移动。'],
  FROST:['磁感弹头','普攻命中施加 3 秒麻痹。'],
  ASH_WHEEL:skills.SAWBLADE,
  RIME_GUARD:['寒霜装甲','战斗伤害减轻 18%。开场获得最大生命 16% 的护盾，护盾吸收伤害时对攻击者施加寒冷，移速降低 35%，攻速降低 25%，持续 1.2 秒。寒冷取较长剩余时间，不叠加。'],
  VENOM:['遗毒','阵亡后留下持续 6.2 秒的毒雾，使敌人中毒。'],
  CLOAK:['幽频伪装','开场隐身 4.8 秒。隐身时可以开火，仍会受到范围伤害。'],
  EXOSUIT:['双模式武装','普攻随机使用机炮单发或五连发机枪。'],
  BUCKSHOT:['开场护盾','入场获得相当于最大生命 16% 的护盾。'],
  ENGINEER:['战地维修','炮塔在 38 场地单位内且敌人未贴身时，每次维修回复炮塔 18% 最大生命，间隔至少 0.72 秒。'],
  GALE:['踏风步','普攻时向前踏步挥斩。'],
  DEVOUR:['扎根藤蔓','扎根原地，藤蔓反复刺击尖端附近的敌人。迷雾中，藤尖可探查战场并提供视野。'],
  VOID_JELLY:['虚空触须','触须攻击可使 73 场地单位内的士兵和精英随机移动 1.04 秒，首领为 0.52 秒。'],
  PHASE_GUARD:['折跃护幕','首次折跃时获得一层护幕，可抵挡下一次战斗伤害。'],
  QUAKE:['重型装甲','开场获得相当于最大生命 16% 的护盾。进入二阶段后，近战普攻追加一记较轻的打击。'],
  VOLLEY:['协同火力','普攻可向另一名敌人发射一枚副弹。'],
  BULWARK:['矩阵装甲','开场获得相当于最大生命 16% 的护盾，战斗伤害减轻 18%。'],
  RAGE:['临界狂暴','生命降至 45% 时进入狂暴，并回复 32% 技力。阵亡后留下持续电场。'],
  WILDFIRE:skills.SOLAR_WILDFIRE,
  NIGHTFALL:['影袭步法','开场可绕到敌人身后两次，进入第二阶段后刷新次数。'],
  BLOODAXE:['血月狂暴','生命降至 45% 时进入狂暴，并回复 32% 技力。狂暴后的攻击会回复生命。'],
  EXECUTE:['审判护甲','开场获得相当于最大生命 10% 的护盾。生命降至 45% 时进入狂暴，并回复 32% 技力。攻击对低于 40% 生命的敌人有额外伤害。'],
};
const summaries = {
  FOUNDRY:'随机放出 3 台巡猎小械或机械蜘蛛。',
  DISC:'短时间内同时投出 3 枚高速飞轮。',
  TREANT:'优先拉近远程敌人，短暂禁锢。',
  ALPHA:'全场友狼移动和攻击加快。',
  WOLF:'扑咬猎物，使其流血。',
  AQUA:'滚动减伤，展开后持续喷射单个目标，收拢后重新走位。',HAWK:'向敌阵投下三枚榴弹，留下持续燃烧的火场。',
  WORM:'加速巡游，强化撞击并加快关节射击。',LANCE:'短距离冲锋，击退并眩晕沿途敌人。',
  YETI:'持续吹出暴风雪，使敌人{control|寒冷}，降低移速和攻速。',BAMBOO:'剑域中穿梭六次，归鞘时引爆剑痕。',
  RAY:'头部以激光扫过前方。',LEAF_STEP:'突袭后排，随后沿原路回斩。',
  GRENADIER:'优先轰击密集目标，攻击间隙和装填时移动调整距离，遇敌近身时优先避让。弹药打空后，攒满技力补充 3 发。',
  GYRO:'受击时向周围放电。阵亡后留下磁能节点，用电流连接陀螺和其他节点。',
  CAPACITOR:'固定在前排。吸收磁能节点回血并随机电击敌人，没有时抛出一枚。',
  MINOTAUR:'向后排冲锋，击飞沿途敌人，在终点挥斧劈砍。',
  CENTAUR:'射出三支散射箭，击退沿途首个敌人。多箭命中可叠加击退。',
  SLIME:'阵亡时分裂成 3 只小史莱姆。',
  SPIDER:'高速贴近敌人，接触或阵亡后点燃引线，{impact|原地自爆}。',
  MORTAR:'对敌方区域{impact|持续炮击}，炮弹从障碍上方越过。',
  SHREDDER:'朝周围随机{impact|发射十轮扇形破片}，近处威力更强。',
  GOLEM:'举起巨石向敌群投掷，{impact|砸伤}并{control|眩晕}落点周围的敌人。',
  STORM:'随机使用{control|龙卷击飞}、{impact|落雷}或{control|吸附风场}。',
  STORM_TORNADO:'沿瞄准方向放出{control|会击飞敌人的龙卷}。',
  STORM_LIGHTNING:'在周围{impact|召唤落雷}。',
  STORM_PULL:'停在原地，将敌人{control|减速并拉向自己}，中心伤害更高。',
  BLOOD_SWORD:'嘲讽攻击目标，在迷雾中持续向其暴露至反斩。后撤纳刀并{ward|减免伤害}。挡下敌人攻击后打出{impact|三段范围次元斩}，到时未触发则打出弱化版。',
  FROST: '打出磁脉冲，{impact|击退}主目标并使附近敌人{control|麻痹}。',
  ASH_WHEEL: '用撞锤{impact|横扫并击退}敌人。',
  QUAKE: '砸出冲击波，{impact|震退}并{control|减速}周围敌人。',
  VOLLEY: '向多名敌人射击，在主目标脚下留下{impact|持续伤害区}。',
  ECLIPSE: '在命中位置扩散月蚀，{control|沉默并削弱}附近的敌人。',
  ROSE_GUARD: '{care|治疗并保护}队友。祭司与受治疗的友军获得{impact|环绕花苞}，触碰敌人时造成伤害。',
  WILDFIRE: '以目标附近为中心，沿十字方向依次升起{impact|日焰火柱}。',
  SOLAR_FIREBALL: '发射日焰火球，对目标附近的敌人造成{impact|溅射伤害}。',
  SOLAR_WILDFIRE: '转入第二阶段时{impact|点燃全场}，持续灼烧敌人。',
  NIGHTFALL: '{mobility|闪到敌人身后}斩击并{control|沉默}，对残血敌人更致命。',
  MENDER: '同时链接最多 5 名友军，持续{care|恢复生命}并{ward|替其分担伤害}。',
  DUSK_SHOT: '蓄力射出{impact|贯穿战场的宽轨炮}。',
  BULWARK: '{impact|撞退}敌人，同时给自己和附近友军补充{ward|护盾}。',
  MATRIX_WAVE: '连续释放逐圈扩大的{impact|矩阵冲击波}，把敌人向外推开。',
  ORBITAL_BOMB: '预先标记敌人的位置，再依次{impact|从轨道轰炸}。敌人可以走位躲开。',
  RAGE: '释放{impact|连锁电弧}，弹射到邻近敌人，后续伤害逐渐降低。',
  RIME_GUARD: '攻击时补充{ward|霜晶护盾}，护盾抵挡伤害时使攻击者{control|寒冷}，降低移速和攻速。',
  VENOM: '给敌人施加{impact|中毒}，阵亡时留下毒雾。',
  BLOODAXE: '{mobility|突进}后横扫敌群，并{impact|击退}主目标。',
  BLOOD_RAM: '{mobility|蓄力冲撞}，击飞沿途敌人并打断行动。',
  EXECUTE: '横扫面前的扇形区域，对残血敌人造成{impact|额外伤害}。',
  DAWN_LEAP: '朝敌群{mobility|跃起}，升空后无法被选中，再重击预警圈内的敌人。',
  WARD: '给自己和身边的友军补充{ward|护盾}。',
  RAM: '冲撞并{impact|击退}主目标，波及附近敌人。',
  PIERCE: '强化射击，并向主目标附近的敌人{impact|弹射}。',
  EMBER: '在目标脚下留下{impact|燃烧区}。',
  AID: '立即{care|救治伤员}并清除减速、麻痹和沉默，随后持续治疗 3 秒。',
  JAM: '{control|沉默}敌人，打断正在蓄力的技能。',
  ANCHOR: '展开力场，伤害并{control|减速}附近敌人。',
  SCAN: '标记敌人，造成伤害并{control|沉默}目标。',
  MISSILE_SALVO: '蓄力时获得{ward|挡伤护盾}，随后分批发射范围导弹。',
  BULKHEAD: '给附近缺少护盾的友军补充{ward|护盾}。',
  OVERLOAD: '在敌人脚下留下{impact|持续放电区}。',
  PYRE: '点燃敌人脚下的大范围区域，第二阶段的{impact|灼烧}持续更久。',
  SHROUD: '{control|沉默}一名敌人，能移动时{mobility|闪到}目标身侧。',
  BLOOD_MOON: '把附近敌人{control|拉向自己}并造成伤害。',
  DAWN: '{care|治疗并净化}目标，给目标套上{ward|护盾}。',
  FUSE: '重伤后加速并开始倒数，{impact|自爆}时先清空敌人的护盾，再击退敌人并施加燃烧。',
  SAWBLADE: '生命低于一半时进入过载，攻击加快并持续流失生命。',
  CLOAK: '开场{mobility|隐身}。技力满时受击会闪离并再次隐身，立即准备一发{impact|强化射击}。',
  GALE: '蓄力后{impact|旋斩}周围敌人。',
  DRONE: '{mobility|放出巡猎小械}追击敌人，后续部署需要积攒更多技力。',
  BIND: '开场可施放{control|禁锢}，限制敌人移动。',
  CHAIN: '雷光在邻近敌人之间{impact|弹射}，随后向每名受击者单独降下落雷。',
  METEOR: '缓慢发射威力强劲的星弹，落地时{impact|波及敌群}。',
  PRAYER: '靠近友军后祈祷，立刻保护自己，并为周围队友{ward|逐步叠加护盾}。护盾破碎会{impact|反击周围敌人}。',
  CARBINE: '普攻以{impact|连续点射}打击同一目标。',
  BUCKSHOT: '带{ward|护盾}入场，向前喷射霰弹，{impact|距离越近伤害越高}。',
  ENGINEER: '架设并{care|维修自己的连射炮塔}。炮塔在场时也会恢复技力。',
  GRAPPLE: '向侧后方{mobility|翻滚躲避直射}，同时扔出范围手雷。',
  LASER_BLADE: '获得护盾和光刃共振，普攻击出穿透敌人的剑波。',
  EXOSUIT: '用机炮或机枪攻击。信标内的队友开火时，以{impact|导弹协同}。',
  GARGOYLE: '盘旋后从敌人正上方落下。滞空时有{ward|远程减伤}，地面近战打不到它，落地后才会暴露。',
  MAGIC_GLOVE: '用厚实的手掌迎战，技力满时{control|抓住}敌人并持续造成伤害。',
  GRIFFIN: '发现敌人后发动{mobility|俯冲}，落地后用爪击追打。',
  HORN_RABBIT: '成群出战。攻击叠加{impact|角痕}，所有独角兔对被标记的目标伤害提高。',
  DEVOUR: '伸出藤蔓持续刺击。可{impact|吞掉非首领或重创首领}，伤害越高，消化越久。',
  VOID_JELLY: '用长触须{control|扰乱敌人走位}，并展开随身的伤害光环。',
  FIELD_TURRET: '架在原地的{impact|自动连射炮塔}。',
};
const traitSummaries = {
  FOUNDRY:'固定在原地，依靠召唤物作战。',
  DISC:'边移动边回收飞轮，接住后再投。',
  TREANT:'开场获得护盾。',
  ALPHA:'一只头狼带队围猎，扑咬造成流血。',
  HAWK:'上下移动，向正前方持续喷火并点燃敌人，近身命中触发反推。',WORM:'撞开敌人，扫射后贯穿标记，八节优先集火。',
  LANCE:'开场直冲敌阵。',YETI:'边走边投雪球，贴近后出重拳。',BAMBOO:'普攻积攒剑意穿身斩，半血饮酒，首次致命伤触发替身与双影。',
  ASH_WHEEL:summaries.SAWBLADE,
  CENTAUR:'受击后短暂疾驰。',
  PHASE_GUARD: '初次折跃时获得{ward|挡伤护幕}，受击时消耗护幕来抵消伤害。',
  QUAKE: '开场获得{ward|护盾}，进入第二阶段后，近战普攻会连击。',
  VOLLEY: '普通攻击也会向另一名敌人发射{impact|副弹}。',
  BULWARK: '开场带{ward|护盾}，厚重装甲会降低受到的战斗伤害。',
  RAGE: '重伤后{impact|狂暴}并补充技力，阵亡时留下电场。',
  WILDFIRE: summaries.SOLAR_WILDFIRE,
  NIGHTFALL: '可在开场{mobility|绕到敌人背后}，进入第二阶段时刷新次数。',
  BLOODAXE: '重伤后{impact|狂暴}，攻击加快并{care|回复生命}。',
  EXECUTE: '开场带{ward|护盾}，重伤时进入狂暴，打击残血敌人时更有威胁。',
};
const basicAttacks = ['近身守住战线并攻击敌人。','冲到敌人身边打击附近目标。',
  '从远处射击单个敌人。','向敌人发射能量弹。','从远处以法术攻击敌人。','快速接近敌人，从近处出击。'];
const backgrounds = [
  {
    0:'盾卫机兵原本守在工坊闸门口，后来跟随军团保护远征队。',
    1:'脉冲无人机是从矿区巡检机改装来的，近地悬浮时不会触发地雷，但仍会受到爆炸伤害。',
    2:'磁暴哨兵的磁力线圈曾用来拦截工坊上空的飞行碎片。',
    3:'钨钢破阵手来自矿井抢险队，手中的破拆锤可以推开整块塌落的岩板。',
    4:'泰坦要塞曾是一座移动工事。外装损毁时，舰载系统会接管武器。',
    5:'轨道主控负责把一支地面巡逻队的目标坐标分发给轨道阵列。',
    6:'这名受雇的边境佣兵换上了轻型外骨骼，负责近身护送。',
    7:'液压工兵平时切割废旧装甲，上战场时沿用那套履带和锯具。',
    8:'电弧步兵背着便携电容，专门穿过狭窄工事开辟路线。',
    9:'潜跃斥候总在巡逻队之前出发，靠轻型装甲快速穿过战线。',
    10:'纳米维修机从远征急救舱走上战场，也会把修复弹送进冒烟的装甲。',
    11:'磁轨狙击机曾试验过用高速弹丸为舰船清理陨石航道。',
    12:'矩阵壁垒的隔舱阵列出自城市防灾工程，曾扛住整个街区的坍塌。',
    13:'四足雷霆原是深山中转站的供能平台，断电时仍能释放储备电流。',
    14:'旧矿场把这种爆破车派去清除坍方，军团只更换了它的调速器。',
    15:'赤芯锯兵的锯盘原是拆船工具，过载时会连自身的冷却液一起烧掉。',
    16:'幽频狙击手靠低热装甲维持伪装，常在敌人发现它之前就射出第一发子弹。',
    17:'蜂巢机师背着巡猎小械的收纳舱，平日靠它们寻找受损管线。',
    19:'突击特种兵用干练的短点射掩护队友穿过狭道。',
    20:'装甲掩护兵穿着开路部队的重甲，经常抵近敌人后才开枪。',
    21:'战场工程师能在交火间隙拼起一座炮塔，再跟着它转移阵地。',
    22:'轨索步兵以空港高架为训练场，擅长在掩体之间快速换位。',
    23:'激光剑士把轨道切割器改成细长剑刃，贴身交锋时仍要留出挥斩空间。',
    24:'重装外骨骼兵负责维持小队火力网，信标一落地就开始接收友军坐标。',
    26:'机械蜘蛛最初清理工坊底部的狭窄管线，军团给它换上了定时爆破核心。',
    27:'迫击炮台沿用边境信标的瞄准系统，一座炮台就能覆盖整段狭道。',
    29:'他的背包只有三个弹位，第四个留给了午饭。',30:'它的转轴停下时，线圈才刚刚苏醒。',31:'塔顶的蓝光每闪一次，地上的磁能节点便随之共鸣。',
    32:'水球曾在深海修补管道。它一直记得，细小的水流也能切开钢板。',
    33:'焚鹰归巢时，地勤会数一数机翼上还有几枚发红的弹壳。',
    34:'隧道尽头传来八声回响，矿工们便知道该熄灯了。',
    28:'粉碎机靠一对侧翼推进器悬停，装甲夹层下藏着一整圈破片发射孔。',
  },
  {
    0:'符文侍卫守过许多旧法塔，盾面记着他们巡守过的道路。',
    1:'星火弓手在暮色山道巡逻，习惯从移动的火把间辨认目标。',
    2:'寒月术士把旧月历上的纹样刻进法杖，借月蚀压住施法声。',
    3:'花冠祭司带着休眠的花苞巡游，在需要照顾的人身边唤醒它们。',
    4:'日蚀大祭司守着落日神殿，祭台上的火会随他的咒文沿阵线奔行。',
    5:'影界君王曾从影门撤走整支守军，自己留在了门后。',
    6:'这名受雇的边境佣兵带着磨旧的皮盾，替议会护送学徒。',
    7:'烈焰学徒从炉房学习控火，出战时仍带着那根旧木杖。',
    8:'林语医士沿林缘村落行医，战袍里缝着从故乡带出的草药。',
    9:'疾风剑客曾在峡谷驿道送信，过招时仍像避开迎面乱石那样灵巧。',
    10:'霜盾守卫把北关冰层封进盾里，来犯者撞上盾面便会染上霜。',
    11:'翠蛇刺客用沼泽里的蛇毒淬刃，连随身的药瓶也散着毒雾。',
    12:'血月战将随部族守了许多个满月，战斧的缺口记录着每一次交锋。',
    13:'破晓审判官来自山巅的晨光议席，惯于从高处落入战阵。',
    14:'缚纹法师看守过旧塔的咒锁，擅长把符文链钉进地面。',
    15:'风暴导灵者曾在高塔引雷，知道怎样让一道闪电越过多枚导石。',
    16:'落星咒师把陨石碎片装进匣石，只有法阵稳定后才敢释放。',
    17:'守祷圣徒在关隘为行旅守夜，祈祷时会把一道庇护分给身边的人。',
    19:'石像鬼平时蹲守在塔檐上，听见入侵者的脚步才张开石翼。',
    20:'魔术手套从游艺法师的箱子里逃走，仍把每一次抓取当作压轴把戏。',
    21:'风羽狮鹫在悬崖顶筑巢，习惯先升空观察远处的猎物。',
    22:'独角兔会循着同伴留下的角痕追猎，越是成群，越难甩开。',
    23:'食人花扎根在断墙下，藤蔓却能沿石缝探过整座庭院。',
    24:'虚空水母漂出裂隙后，总能让靠近它的敌人迷失方向。',
    26:'土石魔偶用断墙的基石重塑双臂，走到哪里都带着一截城垣。',
    27:'风暴元素从山口聚起。它每次喘息，都能把云底压得更低。',
    29:'号角吹响之前，牛头人已经盯上了阵后的旗手。',30:'她的第一支箭飞出山谷时，马蹄声还在山巅回荡。',31:'村民找来三个瓶子，才装回那只掉在地上的小家伙。',
    32:'授勋那天，骑士把第一枚勋章别在了战马的鬃毛上。',
    33:'它把山下寄来的信压在冰川底下，只在初雪那日读一遍。',
    34:'那年他借宿竹林，留下半壶酒。次年春雨，满山新竹皆有剑痕。',
    28:'血武士把军旗缠在刀鞘上，等对手出招时才露出锋刃。',
  },
];
backgrounds[0][36]='最后一列补给车离开后，工坊的舱门仍然每隔几秒就开一次。';
backgrounds[0][37]='新兵练习时，他总先教人把飞轮接稳，再教人掷出去。';
backgrounds[1][36]='古道两旁的树根记得每一个猎人的脚步。';
backgrounds[1][37]='月光越过山脊，林间的脚步声便随着一声长嗥汇到了一起。';
const dialog = document.querySelector('dialog');
const statsDialog = byId('stats-dialog');
byId('stats-close').onclick=()=>statsDialog.close();
const content = byId('dialog-content');
const game = byId('game');
// Keep large PNG strings out of inherited CSS properties during scene changes.
// These URLs live for the lifetime of the game document.
function texture(name,canvas,target=document.documentElement) {
  return new Promise(resolve=>canvas.toBlob(blob=>{
    const url=blob?URL.createObjectURL(blob):canvas.toDataURL();
    target.style.setProperty(name,'url('+url+')');
    resolve();
  }));
}
texture('--chart',backdrop());
function interfaceScale() {
  const scale=Math.max(1,Math.min(2.65,innerWidth/1220,innerHeight/695));
  document.documentElement.style.setProperty('--ui-size',String(scale));
  const menu=Math.max(1,Math.min(3.2,innerWidth/1060,innerHeight/615));
  document.documentElement.style.setProperty('--menu-size',String(menu));
}
interfaceScale();
window.addEventListener('resize',interfaceScale);
const teams = byId('teams');
// Rasterize the shared rank rings before the first switch to compact rosters.
// Keep the SVG fallback available without delaying the loading screen.
decode('./assets/roster-rings.svg').then(image=>{
  const canvas=document.createElement('canvas');
  canvas.width=image.naturalWidth;
  canvas.height=image.naturalHeight;
  canvas.getContext('2d').drawImage(image,0,0);
  return texture('--roster-rings',canvas,teams);
}).catch(()=>{ /* The CSS fallback also works on file://. */ });
const fight = byId('fight');
const stakes = byId('stakes');
texture('--gear',insignia(false),game);
texture('--crystal',insignia(true),game);
byId('ledger').onclick=()=>{
  const rows=state.results.map(([round,winner,pick,net])=>{
    const result=winner<0?'平局':faction[winner]+'获胜';
    const delta=pick<0?'仅观战':sign(net)+' 金币';
    return '<li><span>第 '+round+' 场</span><span>'+result+'</span><b class="'+(net>0?'gain':net<0?'loss':'')+'">'+delta+'</b></li>';
  });
  popup('回合记录',rows.length?'<ol class="round-ledger">'+rows.join('')+'</ol>':'<p>首场战斗结束后，这里会显示每场胜负和金币变化。</p>','ledger');
};
const callouts = document.querySelector('.skill-callouts');
const calloutRows = new Map();
const speedButton = byId('battle-speed');
const verdict = byId('verdict');
const shutters = byId('shutters');
const drawGate=createGate(shutters);
const winStreak = byId('win-streak');
const streakCount = byId('streak-count');
const sealShop = byId('seal-shop');
const sealCount = byId('seals');
const sealDelta = byId('seal-delta');
const verdictSeals=byId('verdict-seals');
const landscape = matchMedia('(orientation: landscape)');
function setPanel(button,open,label) {
  button.setAttribute('aria-expanded',String(open));
  button.setAttribute('aria-label',(open?'收起':'展开')+label);
  button.parentElement.classList.toggle('tucked',!open);
}
function bindPanel(button,label,open) {
  setPanel(button,open,label);
  button.onclick=()=>{
    const open=button.getAttribute('aria-expanded')!=='true';
    setPanel(button,open,label);
    if (!landscape.matches || motion.matches || button===stakePull) return;
    const panel=button.parentElement;
    const side=panel.classList.contains('magic-flank')?1:-1;
    panel.animate([
      {transform:open?'translateX('+side*38+'%)':'translateY(18px) scale(.88)',opacity:.25},
      {transform:'none',opacity:1}
    ],{duration:260,easing:'cubic-bezier(.2,.75,.25,1)'});
  };
}
const stakePull=byId('fold-stake');
bindPanel(stakePull,'下注栏',true);
const drawer=byId('item-drawer'), drawerToggle=byId('drawer-toggle');
const pack=byId('pack-items');
const packTip=byId('pack-tip');
let holdTimer, previewSlot;
function endPreview() {
  clearTimeout(holdTimer);
  packTip.hidden=true;
}
pack.addEventListener('pointerdown',event=>{
  endPreview();
  previewSlot=null;
  const slot=event.target.closest('.item-slot');
  if (!slot || !event.isPrimary || event.button!==0) return;
  holdTimer=setTimeout(()=>{
    previewSlot=slot;
    const [name,description]=battleItems[slot.dataset.item];
    const title=document.createElement('strong');
    title.textContent=name;
    packTip.replaceChildren(title,description);
    packTip.hidden=false;
  },360);
});
for (const type of ['pointerup','pointercancel','pointerleave']) pack.addEventListener(type,endPreview);
pack.addEventListener('contextmenu',event=>event.preventDefault());
pack.addEventListener('click',event=>{
  if (previewSlot && previewSlot.contains(event.target) && event.detail) {
    event.stopPropagation();
    event.preventDefault();
  }
  previewSlot=null;
},true);
const packSpeed=.05;
let slowedTime=0;

function setPack(open) {
  if (open!==pack.hidden) return;
  endPreview();
  pack.inert=!open;
  pack.hidden=!open;
  drawerToggle.setAttribute('aria-expanded',String(open));
  drawerToggle.setAttribute('aria-label',open?'收起战术背包':'打开战术背包，共 '+state.items.length+' 件道具');
  if (open) {
    updateCooldowns(pack);
    for (const slot of pack.children) {
      slot.classList.toggle('guided',game.dataset.tutorial==='item' && slot.dataset.item===tutorialItem);
    }
    tutorialOverlay.hide();
    delete game.dataset.tutorial;
    queue();
  } else {
    drawerToggle.focus({preventScroll:true});
    renderTutorial();
  }
}
drawerToggle.onclick=()=>setPack(pack.hidden);
document.addEventListener('click',event=>{
  if (pack.hidden || drawer.contains(event.target)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  setPack(false);
},true);
document.addEventListener('keydown',event=>{
  if (!pack.hidden && event.key==='Escape') {
    event.preventDefault();
    setPack(false);
  }
});
landscape.addEventListener('change',()=>{
  if (!state) return;
  for (const flank of teams.children) flank.classList.toggle('portrait-rows',!landscape.matches);
  updateItemBar();
  syncFight();
  renderTutorial();
});
const alert = byId('arena-alert');
const clock = byId('clock');
const weatherButton = byId('weather');
const treasureButton = byId('treasure-event');
weatherButton.onclick = () => {
  const [,title,description] = weatherInfo[state.weather];
  const wind=state.weather==='SANDSTORM'?'<p>本轮风向'+windDirections[Math.round(state.windAngle/(Math.PI/4))%8]+'。</p>':'';
  popup(title,'<p>'+description+'</p>'+wind,'weather');
};
treasureButton.onclick = () => {
  const reward=number.format(100+Math.floor(state.stake/10));
  popup('战场宝箱','<p>开战满 10 秒后有概率出现 3–5 个宝箱，双方会优先攻击发现的宝箱。你支持的阵营打出最后一击时，你立即获得 100 金币加下注金额的 10%。</p>'+
    (state.stake?'<p>本场每个宝箱奖励 '+reward+' 金币。</p>':''),'treasure');
};
const healthMeters = Array.from(document.querySelectorAll('.army-health'),meter=>({meter,label:meter.querySelector('strong')}));
// Anchor the compact rosters to the actual letterboxed battlefield.
function placeRosterTabs() {
  if (!landscape.matches || !teams.offsetWidth) return;
  const bounds=teams.getBoundingClientRect();
  const meter=healthMeters[0].meter.getBoundingClientRect();
  teams.style.setProperty('--tab-y',Math.round(meter.bottom-bounds.top+4)+'px');
  teams.style.setProperty('--tab-x',Math.max(0,Math.round(meter.left-bounds.left))+'px');
}
const rosterLayout=new ResizeObserver(placeRosterTabs);
rosterLayout.observe(teams);
rosterLayout.observe(healthMeters[0].meter);
const stakePreview = byId('stake-preview');
const stakeRates = [10,25,50,100];
const number = new Intl.NumberFormat('zh-CN');
const statNumber = new Intl.NumberFormat('zh-CN',{maximumFractionDigits:1});
const sign = value => value > 0 ? '+'+number.format(value) : number.format(value);
let createChallenge, api, arena, sprites, state, frame=0, last=0, pending=0, selectedSide=-1, selectedStake=0;
let advancing=false, battleSpeed=1, verdictDelay=0;
let gate=null;
const progress=readProgress(Object.keys(battleItems));
progress.awards=createAwards(progress);
let awardRun;
sealCount.textContent=progress.seals;
const tutorialSeen=new Set();
const tutorialSeals=10;
const tutorialItem='AIRSTRIKE';
const airstrikeTutorialAt=1.5;
let tutorial=null, cancelHelpHold=null;
const tutorialOverlay=makeTutorialOverlay(byId('tutorial-layer'),()=>{
  tutorial=null;
  last=0;
  renderTutorial();
  queue();
});
const recordDate=new Intl.DateTimeFormat('zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
let challengePeak=0, recorded=false;
let consent = false;
try { consent = localStorage.getItem('arc-mech-duel:consent') === '1'; } catch {}
const motion = matchMedia('(prefers-reduced-motion: reduce)');

const coinFeedback = makeCoinFeedback(byId('coin-effects'),byId('wallet'),byId('coins'),
  byId('coin-delta'),verdict,motion,value=>number.format(value),verdictSeals,sealShop.querySelector('.seal-icon'));
winStreak.addEventListener('animationend',event=>{
  if (event.target===winStreak) winStreak.classList.remove('celebrating');
});

function popup(title, body, view='') {
  cancelHelpHold?.();
  cancelHelpHold=null;
  dialog.dataset.view = view;
  const close=view==='shop'?'':'<button type="button" class="dialog-close" aria-label="关闭" data-close>×</button>';
  content.innerHTML = close+'<h2 id="dialog-title">'+title+'</h2>'+body;
  if (!dialog.open) dialog.showModal();
  audio.setDucked(true);
  tutorialOverlay.hide();
}

function showConsent(onAccept=enter) {
  popup('开始前请确认',
    '<p>本游戏使用虚拟金币，不提供真钱交易、提现或具有现实价值的奖品。</p>'+
    '<label><input id="age" type="checkbox">我已达到居住地的法定博彩年龄。</label>'+
    '<label><input id="terms" type="checkbox">我已阅读并接受游戏条款及免责声明，仅使用虚拟金币参与模拟竞猜。</label>'+
    '<button id="accept" class="primary" disabled>进入竞技场</button>');
  content.onchange = () => { byId('accept').disabled = !byId('age').checked || !byId('terms').checked; };
  byId('accept').onclick = () => {
    consent = true;
    try { localStorage.setItem('arc-mech-duel:consent','1'); } catch {}
    dialog.close();
    onAccept();
  };
}

function showShop() {
  if (!state || gate) return;
  const scouting=state.phase==='SCOUT';
  const items=Object.entries(battleItems);
  popup('印章商店',
    '<button type="button" class="shop-close" aria-label="关闭" data-close autofocus>×</button>'+
    '<div class="shop-balance"><i class="seal-icon" aria-hidden="true"></i>印章 <strong></strong></div>'+
    '<div class="shop-shelf" role="group" aria-label="选择道具">'+items.map(([key,[name]])=>
      '<button type="button" data-stock="'+key+'"><i class="shop-item-icon" data-item="'+key+'" aria-hidden="true"></i>'+
      '<span>'+name+'</span><b></b></button>').join('')+'</div>'+
    '<article class="shop-detail"><div><h3></h3><p></p></div>'+
    '<button type="button" class="primary" data-buy><span></span><small><i class="seal-icon"></i> '+state.itemCost+' 印章</small></button></article>'+
    '<p class="shop-message" role="status"></p>','shop');
  const options=Array.from(content.querySelectorAll('[data-stock]'));
  const buy=content.querySelector('[data-buy]');
  function select(key,purchased=false) {
    const [name,description]=battleItems[key];
    content.querySelector('.shop-balance strong').textContent=number.format(state.seals);
    for (const option of options) {
      const item=option.dataset.stock;
      const count=state.items.filter(k=>k===item).length;
      option.setAttribute('aria-pressed',String(item===key));
      option.setAttribute('aria-label',battleItems[item][0]+'，已持有 '+count+' 个');
      option.querySelector('b').textContent='×'+count;
      if (purchased && item===key && !motion.matches) {
        option.querySelector('i').animate([{translate:'0 0'},{translate:'0 -7px'},{translate:'0 0'}],{duration:290});
      }
    }
    content.querySelector('.shop-detail h3').textContent=name;
    content.querySelector('.shop-detail p').textContent=description;
    content.querySelector('.shop-detail div').scrollTop=0;
    buy.dataset.buy=key;
    buy.disabled=!scouting || state.seals<state.itemCost;
    buy.querySelector('span').textContent=!scouting?'仅备战可购':buy.disabled?'印章不足':'购买';
    buy.setAttribute('aria-label','购买'+name+'，消耗 '+state.itemCost+' 枚印章');
    content.querySelector('.shop-message').textContent=purchased?name+' 已放入背包 · 消耗 '+state.itemCost+' 枚印章':
      '战斗中打开背包，轻点使用，长按查看效果。';
    if (tutorial?.round===3) renderTutorial();
  }
  for (const option of options) option.onclick=()=>select(option.dataset.stock);
  buy.onclick=()=>{
    const key=buy.dataset.buy;
    if (!api.buy(key)) return;
    audio.play('purchase');
    state=api.state();
    refreshSeals();
    updateItemBar();
    saveChallengeProgress(false);
    select(key,true);
  };
  select(items[0][0]);
}

// Decode before combat so the first backpack opening has all its icons.
const trayIcons=Object.fromEntries(Object.entries({
  AIRSTRIKE:'ui-items/airstrike.svg?v=2', SPOTLIGHT:'ui-items/spotlight.svg?v=2', LIFE_MIST:'ui-items/mist.svg?v=2',
  SUPPLY_DROP:'ui-items/supply.svg?v=2', PIGGY_BANK:'ui-items/bank.svg?v=2'
}).map(([key,file])=>{
  const image=new Image(32,32);
  image.alt='';
  image.src=new URL('./assets/'+file,import.meta.url).href;
  image.className='shop-item-icon';
  image.dataset.item=key;
  image.onerror=()=>{image.alt=battleItems[key][0].slice(0,2)};
  return [key,image];
}));

function makeItemSlot(key,name) {
  const quantity=state.items.filter(item=>item===key).length;
  const slot=document.createElement('button');
  slot.className='item-slot';
  slot.toggleAttribute('data-empty',quantity===0);
  const icon=trayIcons[key];
  icon.className='shop-item-icon';
  icon.dataset.item=key;
  icon.setAttribute('aria-hidden','true');
  const caption=document.createElement('span');
  caption.textContent=name;
  const count=document.createElement('b');
  count.className='item-count';
  count.textContent='×'+quantity;
  slot.append(icon,caption,count);
  slot.type='button';
  slot.dataset.item=key;
  slot.setAttribute('aria-label','使用'+name+'，持有 '+quantity+' 个');
  slot.disabled=quantity===0;
  const timer=document.createElement('em');
  timer.className='item-recharge';
  timer.hidden=true;
  slot.append(timer);
  return slot;
}

function updateCooldowns(tray) {
  if (tray.hidden) return;
  for (const slot of tray.children) {
    const timer=slot.lastElementChild;
    const cooldown=state.cooldowns[slot.dataset.item];
    if (cooldown) {
      if (timer.hidden) {
        timer.hidden=false;
        slot.disabled=true;
        slot.classList.remove('recharged');
      }
      const remaining=Math.ceil(cooldown.remaining*10)/10;
      const text=remaining.toFixed(1);
      if (timer.textContent!==text) timer.textContent=text;
      timer.style.setProperty('--sweep',Math.round(360*(1-cooldown.remaining/cooldown.duration))+'deg');
    } else if (!timer.hidden) {
      timer.hidden=true;
      slot.disabled=slot.hasAttribute('data-empty');
      if (!slot.disabled) slot.classList.add('recharged');
    }
  }
}

function updateItemBonus() {
  const bonus=byId('item-bonus');
  const multiplier='×'+(1+state.itemUses/10).toFixed(1);
  bonus.hidden=!state.itemUses || !state.stake || (state.phase!=='FIGHT' && state.net<=0);
  const value=byId('bonus-value');
  if (value.textContent!==multiplier) {
    value.textContent=multiplier;
    if (!bonus.hidden && !motion.matches) bonus.animate([
      {transform:'scale(.96)',filter:'brightness(1.65)'},
      {transform:'scale(1.06)',offset:.36}, {transform:'scale(1)'}
    ],{duration:360,easing:'ease-out'});
  }
  return multiplier;
}

function updateItemBar() {
  setPack(false);
  drawer.hidden=state.phase!=='FIGHT' || !state.items.length;
  if (!drawer.hidden) {
    fillItems();
    drawerToggle.setAttribute('aria-label','打开战术背包，共 '+state.items.length+' 件道具');
  }
}

function fillItems() {
  const items=Object.keys(battleItems).filter(key=>state.items.includes(key));
  pack.replaceChildren(...items.map((key,i)=>{
    const [name,description]=battleItems[key];
    const button=makeItemSlot(key,name);
    button.style.setProperty('--offset',i-(items.length-1)/2);
    button.style.setProperty('--delay',Math.abs(i-(items.length-1)/2)*48+'ms');
    if (game.dataset.tutorial==='item' && key===tutorialItem) button.classList.add('guided');
    button.setAttribute('aria-description',description);
    button.onclick=()=>{
      const index=state.items.indexOf(key);
      if (index>=0 && api.useItem(index)) {
        audio.play(itemSounds[key]);
        if (tutorial?.round===3 && key===tutorialItem) tutorial=null;
        // Item use leaves the teams and stake unchanged. Paint on the next battle frame.
        state=api.state();
        saveChallengeProgress(false);
        updateItemBar();
        updateItemBonus();
        queue();
      }
    };
    return button;
  }));
  updateCooldowns(pack);
}

const wheelLabels=['随机道具 ×1','印章 ×5','空','印章 ×15','随机道具 ×3','印章 ×10','印章 ×666'];

const wheelSeals=[0,5,0,15,0,10,666];
const wheelIcons=['gift-box','seal-icon','empty-star','seal-icon','gift-box','seal-icon','seal-icon grand-seal'];

function wheelFountain(hub) {
  const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
  canvas.className='wheel-fountain';
  canvas.setAttribute('aria-hidden','true');
  const seal=makeSeal(), icons={}, live=[];
  for(const key of Object.keys(battleItems)) {
    const icon=document.createElement('i');
    icon.className='shop-item-icon';
    icon.dataset.item=key;
    hub.append(icon);
    icons[key]=new Image();
    icons[key].src=getComputedStyle(icon).backgroundImage.slice(5,-2);
    icon.remove();
  }
  function paint(now) {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if (!dialog.open || !hub.isConnected) live.length=0;
    for(let i=live.length-1;i>=0;i--) {
      const p=live[i], t=(now-p.start)/1000;
      if(t<0) continue;
      const u=t/p.duration;
      if(u>=1) {live.splice(i,1);continue}
      const x=p.x+p.dx*(1-(1-u)**3), y=p.y+(canvas.height-p.y-p.size*.6)*u*u-p.arc*u*(1-u);
      const w=p.sprite===seal?p.size*(.32+.68*Math.abs(Math.cos(t*8))):p.size;
      ctx.globalAlpha=Math.min(1,(1-u)*4);
      if(p.sprite.width)ctx.drawImage(p.sprite,x-w/2,y-p.size/2,w,p.size);
    }
    if(live.length) requestAnimationFrame(paint);
    else canvas.remove();
  }
  return prize=>{
    if(motion.matches || prize.slot===2) return;
    if(!live.length) {
      canvas.width=innerWidth;
      canvas.height=innerHeight;
      ctx.imageSmoothingEnabled=false;
      ctx.imageSmoothingEnabled=false;
      if(canvas.showPopover) {
        canvas.popover='manual';
        dialog.append(canvas);
        canvas.showPopover();
      } else dialog.append(canvas);
      requestAnimationFrame(paint);
    }
    const box=hub.getBoundingClientRect(), x=box.left+box.width/2,y=box.top+box.height/2;
    const jackpot=prize.slot===6, n=jackpot?48:prize.items.length||wheelSeals[prize.slot];
    const start=performance.now();
    for(let i=0;i<n;i++) {
      // Leave the top pointer and the winning emblem visible between two fans.
      const a=jackpot?(i%2?1:-1)*(.55+Math.random()*.61)+Math.PI/2:
        Math.PI*(n===1 ? .4+Math.random()*.2:((i*0.618+Math.random()*.12)%1));
      const size=prize.items.length?44:jackpot?13+Math.random()*13:30;
      live.push({sprite:icons[prize.items[i]]||seal,x,y,size,
        dx:Math.cos(a)*(innerWidth/2-size)*(.6+Math.random()*.4),
        arc:Math.sin(a)*Math.min(y*4,innerHeight*2)*(.55+Math.random()*.45),
        start:start+i*(jackpot?22:14),duration:1.05+Math.random()*.3});
    }
  };
}

function showWheel() {
  if (!consent) { showConsent(showWheel); return; }
  const model=api??createChallenge();
  popup('印章转盘',
    '<div class="wheel-account">'+
    '<svg aria-hidden="true" viewBox="0 0 64 18" stroke="#85e5ff" fill="none" stroke-width="1.5"><path d="M4 6h24l6 6h28M14 12h10m14-6h16l4 4"/><path fill="#85e5ff" d="M2 4h4v4H2zM36 4h4v4h-4z"/></svg>'+
    '<div class="wheel-balance"><i class="seal-icon"></i> 印章 <strong id="wheel-count"></strong><button id="wheel-help" aria-label="概率公示">?</button></div>'+
    '<svg aria-hidden="true" viewBox="0 0 64 18" stroke="#e4acff" fill="none" stroke-width="1.5"><path d="M2 9h20l8-7 8 7-8 7-8-7m16 0h16l4-4 4 4-4 4-4-4"/><path fill="#f8dfff" d="M30 5l3 4-3 4-3-4z"/></svg></div>'+
    '<div class="wheel-frame"><div class="wheel-circuit" aria-hidden="true"></div><div class="wheel-disc">'+wheelLabels.map((label,i)=>
      '<span style="--angle:'+i*360/wheelLabels.length+'deg"><b><i class="'+wheelIcons[i]+'"></i>'+label+'</b></span>').join('')+
    '</div><div class="wheel-flare"></div><div class="jackpot-banner">✦ 666 印章 ✦</div><div class="wheel-hub">✦</div></div>'+
    '<div class="wheel-trim" aria-hidden="true">'+
    '<svg viewBox="0 0 300 30" fill="none" stroke-width="1.6">'+
    '<g stroke="#77dbff"><path d="M0 8h40l9 9h44l6-6h33m-120 3h24l10 10h62l7-7h15M65 10h22l7-7h14"/><path fill="#b0faff" d="M3 5h6v6H3zM60 7h6v6h-6zM108 1h5v5h-5z"/></g>'+
    '<g stroke="#df9aff"><path d="M169 15h45m20 0h50m-111 5h27l13 5h23l14-5h20M224 1l11 14-11 13-11-13zM280 15l8-7 8 7-8 7z"/><path fill="#f3ccff" d="M224 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM259 1l4 6-4 5-4-5z"/></g>'+
    '<path d="M150 2l14 13-14 13-14-13z" stroke="#ffca80"/><path fill="#ffe9a6" d="M150 7l6 8-6 8-6-8z"/></svg></div>'+
    '<div id="draw-status" aria-live="polite"></div>'+
    '<div class="wheel-actions"><button data-draw="1">抽一次<small><i class="seal-icon"></i>10 印章</small></button>'+
    '<button class="primary" data-draw="10">十连抽<small><i class="seal-icon"></i>90 印章</small></button></div>','wheel');
  const disc=content.querySelector('.wheel-disc'), statusLine=byId('draw-status');
  const panel=byId('wheel-panel'), help=byId('wheel-help');
  function showPanel(title,body) {
    panel.innerHTML='<h2 id="wheel-title">'+title+'</h2>'+body;
    panel.querySelector('button').onclick=()=>panel.close();
    panel.showModal();
  }
  help.onclick=()=>showPanel('概率公示','<button class="dialog-close" aria-label="关闭">×</button><p>每抽独立计算，十连抽与单抽概率相同。</p>'+
    [6,4,3,5,0,1,2].map(i=>'<div class="odds"><span>'+wheelLabels[i]+'</span><b>'+model.wheelWeights[i]/10+'%</b></div>').join('')+
    '<p>随机道具从五种道具中等概率抽取，每件独立抽取，可重复获得。</p>');
  const buttons=content.querySelectorAll('[data-draw]');
  const burst=wheelFountain(content.querySelector('.wheel-hub'));
  let angle=0;
  function refresh(busy) {
    help.disabled=busy;
    if(!busy) byId('wheel-count').textContent=number.format(progress.seals);
    buttons.forEach(button=>button.disabled=busy || progress.seals<(button.dataset.draw==='1'?10:90));
  }
  refresh(false);
  for (const button of buttons) button.onclick=async()=>{
    const prizes=model.spin(Number(button.dataset.draw));
    if (!prizes.length) return;
    const snapshot=model.state();
    if (api) state=snapshot;
    progress.items=snapshot.items;
    progress.seals=snapshot.seals;
    writeProgress(progress);
    refresh(true);
    const frame=disc.parentElement, hub=frame.querySelector('.wheel-hub');
    const labels=disc.querySelectorAll('b');
    frame.classList.add('rolling');
    statusLine.textContent='抽取中…';
    for (const [index,prize] of prizes.entries()) {
      const last=index===prizes.length-1;
      const single=prizes.length===1;
      frame.classList.remove('landed');
      hub.textContent=single?'✦':(index+1)+'/10';
      audio.play('select');
      const next=angle+(single?1080:360)+(360-prize.slot*360/wheelLabels.length-angle%360)%360;
      const timing={duration:motion.matches?0:single?1850:last?720:340,easing:'cubic-bezier(.22,.55,.24,1)'};
      function turn(element,direction) {
        const frames=[angle,next].map(a=>({transform:'rotate('+direction*a+'deg)'}));
        element.style.transform=frames[1].transform;
        return element.animate(frames,timing);
      }
      const spin=turn(disc,1);
      for(const label of labels) turn(label,-1);
      angle=next;
      await spin.finished.catch(()=>{});
      if (!dialog.open || !disc.isConnected) return;
      disc.querySelector('[data-landed]')?.removeAttribute('data-landed');
      disc.children[prize.slot].setAttribute('data-landed','');
      frame.classList.add('landed');
      const jackpot=prize.slot===6;
      if(jackpot) {frame.classList.add('jackpot');audio.play('purchase')}
      burst(prize);
      if (!last || jackpot || prize.slot!==2) {
        statusLine.textContent='第 '+(index+1)+' 抽  ·  '+(prize.items.length?prize.items.map(k=>battleItems[k][0]).join('、'):wheelLabels[prize.slot]);
        await new Promise(resolve=>setTimeout(resolve,jackpot?2400:motion.matches?80:last?1450:175));
        if (!dialog.open || !disc.isConnected) return;
        frame.classList.remove('jackpot');
      }
    }
    frame.classList.remove('rolling');
    hub.textContent='✦';
    const rewards=new Map();
    let seals=0, empty=0;
    for (const prize of prizes) {
      if (prize.slot===2) empty++;
      seals+=wheelSeals[prize.slot];
      for (const key of prize.items) rewards.set(key,(rewards.get(key)??0)+1);
    }
    statusLine.textContent='';
    showPanel(seals>=666?'大奖降临':empty===prizes.length?'本次抽空':'获得奖励',
      '<div id="wheel-results"></div><button class="primary" id="collect">'+(empty===prizes.length?'知道了':'收下奖励')+'</button>');
    const results=byId('wheel-results');
    function reward(icon,label) {
      const chip=document.createElement('span');
      chip.innerHTML=icon;
      chip.append(label);
      results.append(chip);
    }
    if(seals) reward('<i class="'+(seals>=666?'seal-icon grand-seal':'seal-icon')+'"></i>', '印章 ×'+seals);
    for(const [key,n] of rewards) reward('<i class="shop-item-icon" data-item="'+key+'"></i>',battleItems[key][0]+' ×'+n);
    if(empty) reward('',prizes.length===1?'本次抽空':'空 ×'+empty);
    audio.play(empty===prizes.length?'ui':'purchase');
    refresh(false);
  };
}

let catalog;
function showCatalog(side=0,restoreArt) {
  catalog??=(api??createChallenge()).catalog();
  const units=catalog[side];
  popup('单位图鉴','<div class="description-modes factions" role="group" aria-label="选择阵营">'+faction.map((name,i)=>
    '<button aria-pressed="'+(side===i)+'"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="currentColor">'+
      (i===0?'<path fill-rule="evenodd" d="M3 3h14v14H3zM5 5v10h10V5zM7 7h6v6H7z"/><path stroke="currentColor" stroke-width="2" d="M7 0v4m6-4v4M7 16v4m6-4v4M0 7h4m-4 6h4m12-6h4m-4 6h4"/>':
        '<path d="M10 0l3 7 6 3-6 3-3 7-3-7-6-3 6-3zM3 1l2 2-2 2-2-2zm14 14 2 2-2 2-2-2z"/>')+
      '</svg>'+name+'</button>').join('')+'</div>'+
    '<div class="book-body"><div id="book-list" class="unit-book" data-side="'+side+'"></div><div class="book-scroll" role="scrollbar" aria-controls="book-list" aria-orientation="vertical" aria-label="滚动单位图鉴" tabindex="0"><i></i></div></div>','catalog');
  content.querySelectorAll('.description-modes button').forEach((b,i)=>b.onclick=()=>showCatalog(i));
  const book=content.querySelector('.unit-book');
  for(const tier of [0,1,2]) {
    const group=units.filter(unit=>unit.tier===tier);
    const heading=document.createElement('h3');
    heading.textContent=rank[tier]+' · '+group.length;
    book.append(heading);
    for(const unit of group) {
      const button=document.createElement('button');
      button.append(sprites.portrait(side,unit.art,side===1),unit.name);
      button.dataset.art=unit.art;
      button.dataset.tier=tier;
      button.onclick=()=>{
        const scroll=book.scrollTop;
        showUnit(unit,side);
        dialog.dataset.view='catalog-detail';
        content.querySelector('.unit-stats').setAttribute('aria-label','首轮开场面板');
        content.querySelector('.skill-card small').textContent+=(unit.followCost?' · 头狼 '+unit.cost+' / 普通狼 '+unit.followCost:' · 费用 '+unit.cost)+' · 首轮';
        content.querySelector('[data-close]').onclick=event=>{
          event.stopPropagation();
          showCatalog(side,{art:unit.art,scroll});
        };
      };
      book.append(button);
    }
  }
  const rail=content.querySelector('.book-scroll');
  const thumb=rail.firstElementChild;
  const maxScroll=()=>Math.max(0,book.scrollHeight-book.clientHeight);
  function syncRail() {
    const max=maxScroll();
    const fraction=Math.max(0,Math.min(1,book.scrollTop/(max||1)));
    rail.style.visibility=max?'visible':'hidden';
    thumb.style.top=(fraction*100)+'%';
    thumb.style.transform='translateY(-'+fraction*100+'%)';
    rail.setAttribute('aria-valuenow',Math.round(fraction*100));
  }
  book.onscroll=syncRail;
  let offset;
  function drag(event) {
    if (!rail.hasPointerCapture(event.pointerId)) return;
    const y=event.clientY-rail.getBoundingClientRect().top-offset;
    book.scrollTop=maxScroll()*y/Math.max(1,rail.clientHeight-thumb.offsetHeight);
  }
  rail.onpointerdown=event=>{
    if (!event.isPrimary || event.button!==0) return;
    const rect=thumb.getBoundingClientRect();
    offset=event.target===thumb?event.clientY-rect.top:rect.height/2;
    rail.setPointerCapture(event.pointerId);
    drag(event);
  };
  rail.onpointermove=drag;
  rail.onkeydown=event=>{
    const steps={ArrowUp:-48,ArrowDown:48,PageUp:-book.clientHeight,PageDown:book.clientHeight,Home:-maxScroll(),End:maxScroll()};
    if (!Object.hasOwn(steps,event.key)) return;
    event.preventDefault();
    book.scrollTop+=steps[event.key];
  };
  syncRail();
  if (restoreArt) {
    book.scrollTop=restoreArt.scroll;
    syncRail();
    book.querySelector('[data-art="'+restoreArt.art+'"]').focus({preventScroll:true});
  }
}

function historyRow(record,index,page,featured=false) {
  const button=document.createElement('button');
  button.type='button';
  button.className=featured?'history-best':'history-row';
  button.dataset.historyPick=featured?'best':String(index);
  const title=document.createElement('strong');
  title.textContent=featured?'最高金币':recordDate.format(record.when);
  const score=document.createElement('span');
  score.textContent=number.format(featured?record.peak:record.coins)+' 金币';
  const info=document.createElement('small');
  const wins=record.rounds.filter(([,winner,pick])=>winner>=0 && winner===pick).length;
  info.textContent=(featured?recordDate.format(record.when)+' · ':'')+record.rounds.length+'/10 轮 · '+wins+' 胜';
  button.append(title,score,info);
  button.onclick=()=>showHistoryDetail(record,button.dataset.historyPick,page);
  return button;
}

function showHistory(page=0,focus='') {
  const size=5;
  const {history,best}=progress;
  const pages=Math.max(1,Math.ceil(history.length/size));
  const start=page*size;
  popup('历史战绩',
    '<div id="history-featured"></div><ol id="history-list"></ol><p id="history-empty">暂无已结束的挑战</p>'+
    '<nav class="shop-pages" aria-label="战绩页码"><button id="history-prev" aria-label="上一页">‹</button>'+
    '<span aria-live="polite">'+(page+1)+' / '+pages+'</span><button id="history-next" aria-label="下一页">›</button></nav>','history');
  const prev=byId('history-prev'),next=byId('history-next');
  prev.disabled=page===0;
  next.disabled=page+1===pages;
  prev.onclick=()=>showHistory(page-1);
  next.onclick=()=>showHistory(page+1);
  byId('history-empty').hidden=history.length>0;
  if (best) byId('history-featured').append(historyRow(best,0,page,true));
  if (history.length) {
    byId('history-list').append(...history.slice(start,start+size).map((record,index)=>{
      const row=document.createElement('li');
      row.append(historyRow(record,start+index,page));
      return row;
    }));
  }
  (Array.from(content.querySelectorAll('[data-history-pick]')).find(button=>button.dataset.historyPick===focus) ??
    content.querySelector('[data-close]')).focus();
}

function showHistoryDetail(record,returnTo,page) {
  popup('对局详情',
    '<p id="history-detail-date"></p><p class="history-detail-totals"><span id="history-final"></span><span id="history-peak"></span></p>'+
    '<ol id="history-rounds"></ol><div><button id="history-back" class="primary">返回战绩</button></div>','history-detail');
  byId('history-detail-date').textContent=recordDate.format(record.when)+' · '+record.rounds.length+'/10 轮';
  byId('history-final').textContent='结束余额 '+number.format(record.coins);
  byId('history-peak').textContent='最高金币 '+number.format(record.peak);
  for (const [round,winner,pick,net] of record.rounds) {
    const row=document.createElement('li');
    const result=document.createElement('span');
    const change=document.createElement('b');
    result.textContent='第 '+round+' 轮 · '+(winner===-1?'平局':(faction[winner]??'')+'获胜');
    change.textContent=pick<0?'观战':sign(net)+' 金币';
    if (net) change.dataset.outcome=net>0?'win':'loss';
    row.append(result,change);
    byId('history-rounds').append(row);
  }
  const back=byId('history-back');
  back.onclick=()=>showHistory(page,returnTo);
  back.focus();
}

function saveChallengeProgress(complete) {
  let changed=progress.seals!==state.seals || progress.items.length!==state.items.length ||
    progress.items.some((item,i)=>item!==state.items[i]);
  progress.seals=state.seals;
  progress.items=state.items;
  if (state.phase==='SCOUT' || state.phase==='SETTLED' || state.phase==='FINAL') {
    challengePeak=Math.max(challengePeak,state.chips);
  }
  if ((state.phase==='SETTLED' || state.phase==='FINAL') && state.round>awardRun.round) {
    awardRun.round=state.round;
    notifyAwards(settleAwards(progress.awards,state,awardRun),audio);
    changed=true;
  }
  if (complete && !recorded) {
    recorded=true;
    progress.history.unshift({when:Date.now(),coins:state.chips,peak:challengePeak,rounds:state.results});
    changed=true;
  }
  if (changed) writeProgress(progress);
}

function showGame() {
  byId('home').hidden=true;
  game.hidden=false;
}

function enter() {
  if (!consent) { showConsent(); return; }
  if (!state) { startNewChallenge(); return; }
  showGame();
  audio.setTheme(state.arena);
  if (progress.replayTutorial) tutorialSeen.clear();
  update();
  if (progress.replayTutorial && !gate && (state.phase!=='SCOUT' || state.round>3)) {
    tutorial={round:1,resumed:true};
    renderTutorial();
  }
}

function showHelp() {
  const pages=[
    {
      title:'选择阵营', scene:'duel',
      picture:'<span>科技军团</span><b>VS</b><span>魔法议会</span>',
      tips:[
        ['看阵容','每轮阵容随机。点头像看属性和技能。'],
        ['选一边','选阵营和投入比例，点「锁定并开战」。'],
        ['看对战','双方自动战斗。点 1× / 2× 切换速度，点 Ⅱ 暂停。']
      ]
    },
    {
      title:'金币结算', scene:'coins',
      picture:'<strong><i class="coin-icon"></i> 投入 50 金币</strong><div><span>猜中<b>收回 100</b></span><span>平局<b>收回 50</b></span><span>猜错<b>收回 0</b></span></div>',
      tips:[
        ['算收益','猜中基础返还两倍投入，平局退本金，猜错损失投入。'],
        ['ALL IN','全押剩余金币。第 4 轮解锁，开局两连胜则第 3 轮解锁。'],
        ['看成绩','起始 500 虚拟金币。满 10 轮或金币用完，按余额计分。']
      ]
    },
    {
      title:'战斗节奏', scene:'power',
      picture:'<div><span>生命<i></i></span><span>技力<i></i></span></div>',
      tips:[
        ['放技能','技力靠普攻或随时间回复，满后择机施放。首领追加技能独立冷却。'],
        ['范围伤害','最多 4 个目标受全额伤害，其余减半。'],
        ['看时间','30 秒双方增攻，45 秒开始缩圈，圈外持续掉血。']
      ]
    },
    {
      title:'天气与道具', scene:'items',
      picture:['AIRSTRIKE','SPOTLIGHT','LIFE_MIST','SUPPLY_DROP','PIGGY_BANK'].map(key=>'<i class="shop-item-icon" data-item="'+key+'"></i>').join(''),
      tips:[
        ['看天气','点计时器下的图标，查看天气和事件。'],
        ['拿印章','猜中得印章，连胜翻倍，单轮最多 64 枚。可用印章买道具。'],
        ['用道具','背包道具影响双方。每用一个，本轮胜利返还倍率加 0.1。']
      ]
    }
  ];
  popup('如何观战',
    '<section id="rule-sheet" aria-live="polite" aria-atomic="true"></section>'+
    '<nav class="shop-pages" aria-label="规则翻页"><button id="rule-prev" aria-label="上一页">◀</button>'+
    '<span id="rule-page"></span><button id="rule-next" aria-label="下一页">▶</button></nav>','help');
  const sheet=byId('rule-sheet'), prev=byId('rule-prev'), next=byId('rule-next');
  function renderPage(index) {
    const {title,scene,picture,tips}=pages[index];
    sheet.innerHTML='<h3>'+title+'</h3><div class="rule-art '+scene+'">'+picture+'</div>'+
      tips.map(([label,text])=>'<p><b>'+label+'</b><span>'+text+'</span></p>').join('');
    sheet.scrollTop=0;
    const art=sheet.querySelector('.rule-art');
    if(scene==='duel') {
      art.firstElementChild.prepend(sprites.portrait(0,4));
      art.lastElementChild.prepend(sprites.portrait(1,4,true));
    } else if(scene==='power') art.prepend(sprites.portrait(1,10));
    byId('rule-page').textContent=(index+1)+' / '+pages.length;
    prev.disabled=index===0;
    next.disabled=index===pages.length-1;
    prev.onclick=()=>renderPage(index-1);
    next.onclick=()=>renderPage(index+1);
  }
  renderPage(0);
  const button=byId('dialog-title');
  button.tabIndex=0;
  let timer, origin;
  const cancel=()=>{
    clearTimeout(timer);
    timer=undefined;
    origin=null;
  };
  const hold=()=>{
    cancel();
    timer=setTimeout(()=>{
      if (dialog.open && dialog.dataset.view==='help' && !document.hidden) showDeveloper();
    },10000);
  };
  cancelHelpHold=cancel;
  button.onpointerdown=event=>{
    if (event.button!==0 || !event.isPrimary) return;
    hold();
    origin=event;
    button.setPointerCapture(event.pointerId);
  };
  button.onpointermove=event=>{
    if (origin && Math.hypot(event.clientX-origin.clientX,event.clientY-origin.clientY)>12) cancel();
  };
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=button.onblur=cancel;
  button.oncontextmenu=event=>event.preventDefault();
  button.onkeydown=event=>{
    if (event.key!=='Enter' && event.key!==' ') return;
    event.preventDefault();
    if (!event.repeat) hold();
  };
  button.onkeyup=event=>{
    if ((event.key==='Enter' || event.key===' ') && timer!==undefined) cancel();
  };
}

function showDeveloper() {
  popup('开发者工具',
    '<p class="developer-balance"><i class="seal-icon" aria-hidden="true"></i><span>持有印章</span><strong id="developer-seals" aria-live="polite"></strong></p>'+
    '<button type="button" id="developer-grant" class="primary">增加 10 枚印章</button>'+
    '<label><input id="developer-replay" type="checkbox">每次进入竞技场时重播新手引导</label>',
    'developer');
  const balance=byId('developer-seals');
  const replay=byId('developer-replay');
  balance.textContent=number.format(progress.seals);
  replay.checked=progress.replayTutorial;
  replay.onchange=()=>{
    progress.replayTutorial=replay.checked;
    writeProgress(progress);
  };
  byId('developer-grant').onclick=()=>{
    if (api) {
      api.grantSeals(10);
      state=api.state();
      progress.seals=state.seals;
      refreshSeals();
    } else {
      progress.seals=Math.min(2147483647,progress.seals+10);
    }
    balance.textContent=number.format(progress.seals);
    writeProgress(progress);
  };
  content.querySelector('[data-close]').focus();
}

function maybeShowTutorial() {
  if (dialog.open || gate || arena.marching || state.phase!=='SCOUT' || state.round>3) return;
  const round=state.round;
  if (progress.replayTutorial ? tutorialSeen.has(round) : progress.tutorialStage>=round) return;
  tutorialSeen.add(round);
  const reward=round===3 && progress.tutorialStage<3;
  progress.tutorialStage=Math.max(progress.tutorialStage,round);
  if (reward) {
    api.grantSeals(tutorialSeals);
    state=api.state();
    refreshSeals();
    progress.seals=state.seals;
  }
  writeProgress(progress);
  tutorial={round,reward,stakeChosen:false,resumed:false};
  renderTutorial();
}

function tutorialCue() {
  if (!tutorial || !pack.hidden) return null;
  const controls=(selector,root=game)=>Array.from(root.querySelectorAll(selector));
  if (dialog.open) {
    if (dialog.dataset.view!=='shop' || state.phase!=='SCOUT' || tutorial.round!==3 || tutorial.openedShop) return null;
    const flightReady=state.items.includes(tutorialItem);
    const buy=content.querySelector('[data-buy="'+tutorialItem+'"]:not(:disabled)');
    if (!flightReady && buy) {
      return ['buy',[buy],'用 '+state.itemCost+' 枚印章购买空袭。轰炸会随机落在战场上，双方都可能受伤。',dialog,[buy.closest('article')]];
    }
    const text=flightReady?'已获得空袭。关闭商店，开战后就能使用。':
      '攒够 '+state.itemCost+' 枚印章后就能购买空袭。关闭商店，继续这一轮。';
    return ['close-shop',[content.querySelector('.shop-close')],text,dialog];
  }
  if (state.phase==='FIGHT') {
    const airstrike=tutorial.round===3 && state.time>=airstrikeTutorialAt &&
      state.items.includes(tutorialItem) && !state.cooldowns[tutorialItem];
    if (airstrike) {
      return ['item',[drawerToggle],'打开战术背包，使用「空袭」。本轮每用一次道具，胜利返还倍率就提高 0.1 倍（×1.1、×1.2…）。'];
    }
    return tutorial.resumed?['speed',[speedButton],'点这里切换观战速度。']:null;
  }
  if (state.phase!=='SCOUT') {
    return tutorial.resumed && !fight.disabled?['next',[fight],'本场已结算。点亮着的按钮继续。']:null;
  }
  if (tutorial.round===2) {
    const cards=controls('.roster .unit-skill');
    const unit=cards.find(card=>card.querySelector('.boss-tier')) ??
      cards.find(card=>card.querySelector('small')) ?? cards[0];
    if (!landscape.matches && unit) unit.scrollIntoView({block:'nearest'});
    return ['roster',[unit],'点这张本场的单位卡，查看阵营、属性和技能。'];
  }
  if (tutorial.round===3) {
    if (tutorial.openedShop) return null;
    const reward=tutorial.reward?'已获得 '+tutorialSeals+' 枚印章。':'';
    return ['shop',[sealShop],reward+'支持的阵营获胜即可获得印章。打开「商店」，试着购买空袭。'];
  }
  if (!tutorial.viewedWeather) {
    return ['weather',[weatherButton],'点计时器旁的天气图标，查看本局天气。战斗中遇到随机事件时，旁边也会出现可点击的事件图标。'];
  }
  if (state.chips && selectedSide<0) {
    return ['faction',controls('.support:not([hidden])'),'上方显示回合、金币和战况。选择你看好的一方。'];
  }
  if (state.chips && !tutorial.stakeChosen) {
    return ['stake',controls('#stakes button:not(:disabled)'),'选择投入比例。猜中返还两倍投入（含本金），平局退回本金。'];
  }
  return fight.disabled?null:['start',[fight],state.chips?'锁定后自动交战。携带道具时，点战场下方的背包可减速选用。':'点击按钮观看本场战斗。'];
}

function renderTutorial() {
  const cue=tutorialCue();
  if (!cue || game.hidden || gate || arena.marching) {
    tutorialOverlay.hide();
    delete game.dataset.tutorial;
    return;
  }
  const [step,controls,text,container,regions]=cue;
  if (step==='item' && game.dataset.tutorial!=='item') last=0;
  game.dataset.tutorial=step;
  for (const control of controls) {
    const pull=control.closest('.flank,.action-dock')?.querySelector('.pull[aria-expanded=false]');
    if (pull) pull.click();
  }
  const hints={
    roster:'点阵营标题可收成头像，点头像可查看属性和技能。',
    faction:'选择支持的一方。开战后阵容会收在血条下，点箭头可展开。',
    stake:'在下方选择投入比例。猜中返还两倍投入（含本金），平局退回本金。',
    start:'锁定后自动交战。携带道具时，点底部背包可减速选用。'
  };
  const guide=landscape.matches && state.chips && hints[step] || text;
  tutorialOverlay.show('新手引导 · 第 '+tutorial.round+' 轮',guide,controls,container,regions);
}

function showPause() {
  if (!state) return;
  popup('观战暂停',
    '<div class="pause-stats"><span>回合 <b>'+state.round+' / 10</b></span><span>金币 <b>'+number.format(state.chips)+'</b></span></div>'+
    '<div class="pause-actions">'+
      '<button data-close class="primary" autofocus><span class="pixel-icon icon-resume" aria-hidden="true"></span>继续</button>'+
      '<button id="restart"><span class="pixel-icon icon-restart" aria-hidden="true"></span>重新开局</button>'+
      '<button id="pause-settings"><span class="pixel-icon icon-settings" aria-hidden="true"></span>设置</button>'+
      '<button id="leave"><span class="pixel-icon icon-home" aria-hidden="true"></span>返回主页</button></div>', 'pause');
  content.querySelector('.pause-actions [data-close]').focus();
  byId('restart').onclick = showRestart;
  byId('pause-settings').onclick = showSettings;
  byId('leave').onclick = () => {
    byId('game').hidden = true;
    byId('home').hidden = false;
    audio.setTheme('home');
    dialog.close();
  };
}

function showSettings() {
  const channels=[['music','音乐音量'],['effects','音效音量']];
  popup('设置',channels.map(([channel,label])=>
    '<label class="audio-setting"><span id="label-'+channel+'">'+label+'</span>'+
    '<output id="volume-'+channel+'" for="audio-'+channel+'">'+audio.volumes[channel]+'%</output>'+
    '<input id="audio-'+channel+'" type="range" min="0" max="100" value="'+audio.volumes[channel]+
    '" aria-labelledby="label-'+channel+'"></label>').join(''),'settings');
  for (const [channel] of channels) {
    const slider=byId('audio-'+channel);
    const output=byId('volume-'+channel);
    const paintLevel=()=> {
      slider.style.setProperty('--volume',output.value);
      slider.setAttribute('aria-valuetext',output.value);
    };
    slider.oninput=()=>{
      audio.setVolume(channel,slider.valueAsNumber);
      output.value=slider.value+'%';
      paintLevel();
    };
    paintLevel();
    if (channel==='effects') slider.onchange=()=>audio.play('select');
  }
  byId('audio-music').focus();
}

function closeSettings() {
  if (game.hidden) dialog.close();
  else {
    showPause();
    byId('pause-settings').focus();
  }
}

function showRestart() {
  popup('重新开始挑战？',
    '<p>本局回合记录将清空，从第 1 场和 500 金币重新开始。</p>'+
    '<div class="restart-actions"><button id="cancel-restart">返回暂停</button><button id="confirm-restart" class="primary">确认重开</button></div>',
    'restart');
  byId('cancel-restart').focus();
  byId('cancel-restart').onclick = showPause;
  byId('confirm-restart').onclick = () => {
    dialog.close();
    startNewChallenge();
    if(!gate) byId('pause').focus();
  };
}

const statuses={
  麻痹:'持续 3 秒，每秒造成 1 点伤害并降低 80% 移速，持续 0.2 秒。重复施加刷新时长，不叠加。',
  过载:'攻击间隔缩短 36%，每 0.75 秒流失最大生命的 1.8%。生命回到 50% 时结束。',
  狂暴:'攻击间隔缩短 28%，攻击伤害提高 18%，持续到战斗结束。',
  光刃共振:'普攻击出剑波，对目标身后的敌人造成该次攻击 72% 的伤害。剑波遇岩石停止。',
  护盾:'优先吸收战斗伤害。环境伤害穿透护盾。',
  挡伤护盾:'每层抵挡一次战斗伤害。',
  隐身:'无法被敌人直接锁定，仍可能被范围攻击命中。',
  疾驰:'短暂大幅提升移速。',
  抓住:'短时间内无法行动并持续受伤。',
  削弱:'月蚀使攻击伤害降低 21%，持续 3 秒。',
  拉向:'将敌人拉向施法者。',
  打断:'中断当前动作或蓄力。',
  击飞:'短暂腾空，打断移动和攻击。',
  禁锢:'无法主动移动，仍可攻击和施法。',
  沉默:'无法发动主动技能，部分正在蓄力的技能会被打断。',
  减速:'移动速度降低 32%，攻击间隔延长 20%。',
  击退:'被推离攻击者，位移受场地边界限制。',
  眩晕:'暂时无法移动、攻击或施法。',
  吸附:'被持续拉向效果中心。',
  燃烧:'每秒受到来源攻击力 12% 的伤害，持续 3 秒。再次点燃时刷新。',
  中毒:'每 0.67 秒受到来源攻击力 22% 的伤害，持续 2 跳。毒雾会刷新中毒。'
};
const statusPattern=new RegExp('('+Object.keys(statuses).join('|')+')','g');
function describeMechanic(element, phrase) {
  const parts=phrase.replaceAll('束缚','禁锢').replaceAll('灼烧','燃烧').split(/\{(\w+)\|([^}]+)\}/g);
  element.replaceChildren();
  function write(parent,text) {
    for(const word of text.split(statusPattern)) {
      if(!Object.hasOwn(statuses,word)) { parent.append(word); continue; }
      const link=document.createElement('button');
      link.className='status-link';
      link.textContent=word;
      link.dataset.status=word;
      if(badges[word]) link.style.color=badges[word][1];
      link.onclick=()=>{
        const bubble=content.querySelector('.status-bubble');
        const same=bubble?.anchor===link;
        bubble?.remove();
        if(same) return;
        const note=document.createElement('span');
        note.className='status-bubble';
        note.setAttribute('role','status');
        if(badges[word]){
          const icon=badgeImage(word);
          note.append(icon,word+' · ');
        }
        note.append(statuses[word]);
        note.anchor=link;
        content.append(note);
        const origin=content.getBoundingClientRect();
        const rect=link.getBoundingClientRect(), box=dialog.getBoundingClientRect();
        note.style.left=Math.max(box.left+10,Math.min(box.right-note.offsetWidth-10,rect.left-note.offsetWidth/2+rect.width/2))-origin.left+'px';
        note.style.top=(rect.top-note.offsetHeight-7<box.top?rect.bottom+6:rect.top-note.offsetHeight-7)-origin.top+'px';
        note.onclick=()=>note.remove();
        link.onblur=()=>note.remove();
        if(document.activeElement!==link) link.focus({preventScroll:true});
        dialog.onscroll=()=>note.remove();
      };
      parent.append(link);
    }
  }
  write(element,parts[0]);
  for(let i=1;i<parts.length;i+=3) {
    const emphasis=document.createElement('strong');
    emphasis.dataset.effect=parts[i];
    write(emphasis,parts[i+1]);
    element.append(emphasis);
    write(element,parts[i+2]);
  }
}

function showUnit(unit, side) {
  const [name, detail] = skills[unit.talent] ?? (unit.passive
    ? ['开场护盾','入场时获得相当于最大生命 16% 的护盾。受伤时先扣护盾，再扣生命。']
    : ['基础攻击',basicAttacks[unit.role]]);
  const summary = summaries[unit.talent] ?? (unit.passive
    ? '开场获得{ward|护盾}，随后在前排抵挡敌人。' : basicAttacks[unit.role]);
  if (game.dataset.tutorial==='roster') tutorial=null;
  popup(unit.name, '<div class="skill-card"><div><small></small><ul class="unit-stats" aria-label="本轮开场面板"></ul></div>'+
    '<button class="stats-help" type="button" aria-haspopup="dialog" aria-controls="stats-dialog" aria-label="查看属性图标说明">?</button></div>'+
    '<div class="description-modes" role="group" aria-label="单位说明模式">'+
    '<button type="button" aria-pressed="true" autofocus>简约描述</button><button type="button" aria-pressed="false">详细描述</button></div>'+
    '<div class="skill-entries"></div><p class="unit-background" hidden></p>', side===0?'tech-skill':'magic-skill');
  const card = content.querySelector('.skill-card');
  card.dataset.side=side;
  card.prepend(sprites.portrait(side,unit.art,side===1));
  card.querySelector('small').textContent = faction[side]+' · '+rank[unit.tier];
  const engineer = unit.identity==='ENGINEER';
  const noBasic = ['GYRO','SPIDER','SHREDDER','STORM'].includes(unit.identity);
  const stats = [
    ['health','最大生命',number.format(unit.maxHp),'单位满血时的生命值。战场血条按 60 点生命一格划分。'],
    ['attack','攻击',engineer?'—':statNumber.format(unit.attack),'普通攻击和技能倍率使用的基础攻击力。'],
    ['interval','攻击间隔',engineer||noBasic?'—':unit.attackInterval.toFixed(2)+'秒','普通攻击之间的时间，数值越小，攻击越快。'],
    ['reach',noBasic?'技能射程':'基础射程',engineer?'—':['DEVOUR','MORTAR'].includes(unit.identity)?'全场':statNumber.format(unit.attackReach),
      noBasic?'攻击或触发技能的距离，以场地单位计。':'普通攻击可触及的距离，以场地单位计。'],
    ['speed','移速',statNumber.format(unit.moveSpeed),'每秒可移动的场地距离。'],
  ];
  const guide=byId('stat-guide');
  guide.replaceChildren();
  const help=card.querySelector('.stats-help');
  for (const [icon,label,value,meaning] of stats) {
    const item=document.createElement('li');
    const symbol=document.createElement('i');
    symbol.dataset.stat=icon;
    symbol.setAttribute('aria-hidden','true');
    item.title=label;
    const statLabel=document.createElement('span');
    statLabel.className='stat-label';
    statLabel.textContent=label;
    item.append(symbol,statLabel,value);
    item.setAttribute('aria-label',label+' '+value);
    card.querySelector('.unit-stats').append(item);
    const row=document.createElement('li');
    const details=document.createElement('div');
    const heading=document.createElement('strong');
    heading.textContent=label;
    const caption=document.createElement('p');
    caption.textContent=meaning;
    details.append(heading,caption);
    row.append(symbol.cloneNode(),details);
    guide.append(row);
  }
  help.onclick=()=>statsDialog.showModal();
  const bio = content.querySelector('.unit-background');
  bio.textContent = backgrounds[side][unit.art] ?? '';
  bio.hidden = !bio.textContent;
  const list = content.querySelector('.skill-entries');
  const extras = [unit.leap,unit.salvo,unit.extra && {talent:unit.extra,initial:unit.initial,cooldown:unit.cooldown},unit.technique].filter(Boolean);
  const entries=[];
  function addEntry(heading,detail,summary,kind,metadata=null,core=false) {
    const entry=document.createElement('section');
    entry.className='extra-skill';
    if(core) entry.dataset.core='';
    const title=document.createElement('h3'), description=document.createElement('p');
    const badge=document.createElement('span');
    badge.className='skill-kind';
    badge.textContent=kind;
    title.append(heading,badge);
    entry.append(title);
    if (metadata) {
      const timing=document.createElement('div');
      timing.className=metadata.type==='charge'?'skill-timing skill-charge':'skill-timing';
      timing.textContent=metadata.text;
      entry.append(timing);
    }
    entry.append(description);
    list.append(entry);
    entries.push({ description,detail,summary });
  }
  const usesCharge=unit.charge!=='NONE';
  const charge=usesCharge?{type:'charge',text:statNumber.format(unit.openingEnergy)+'/'+statNumber.format(unit.skillCost)+
    '（'+(unit.charge==='FLOW'?'自然回复':'攻击回复')+'）'}:null;
  addEntry(name,detail+(unit.talent==='DRONE'?'巡猎小械在场时，再次部署需要 60 点技力。':''),summary,
    usesCharge?'主动技能':unit.talent==='MORTAR'||unit.talent==='CLASSIC'&&!unit.passive?'基础攻击':'被动技能',charge);
  if (unit.identity==='STORM') {
    for (const form of ['STORM_TORNADO','STORM_LIGHTNING','STORM_PULL']) {
      addEntry(skills[form][0],skills[form][1],summaries[form],'主动技能');
    }
  }
  if(unit.identity==='WORM')extras.push({talent:'RAY',initial:3,cooldown:5});
  if(unit.identity==='BAMBOO')extras.push({talent:'LEAF_STEP',initial:3,cooldown:7});
  for (const move of extras) {
    const [name,detail] = skills[move.talent];
    const core=move.talent===unit.coreTalent;
    addEntry(name,detail,summaries[move.talent],'主动技能',
      {text:(core?'核心 · ':'')+'初动 '+move.initial+' 秒 · 冷却 '+move.cooldown+' 秒'},core);
  }
  if (traits[unit.identity]) {
    const [heading,detail]=traits[unit.identity];
    addEntry(heading,detail,traitSummaries[unit.identity],'被动技能');
  }
  if (unit.role===0 && usesCharge && !['QUAKE','BULWARK','RIME_GUARD','EXECUTE','GOLEM','CAPACITOR'].includes(unit.identity)) {
    addEntry('开场护盾','入场时获得相当于最大生命 16% 的护盾。',null,'被动技能');
  }
  if (unit.phases>1) {
    const field = unit.identity==='WILDFIRE'?'触发燎原。':'释放持续伤害领域。';
    addEntry('第二阶段','首次生命归零时恢复 40% 最大生命，获得护盾并进入狂暴。'+field,
      '濒死时{care|恢复部分生命}，获得护盾、进入狂暴并'+field,'被动技能');
  }
  const [briefButton,detailButton] = content.querySelectorAll('.description-modes button');
  function showDescription(detailed) {
    briefButton.setAttribute('aria-pressed',String(!detailed));
    detailButton.setAttribute('aria-pressed',String(detailed));
    bio.hidden=detailed || !bio.textContent;
    for (const entry of entries) describeMechanic(entry.description,detailed?entry.detail:entry.summary??entry.detail);
  }
  briefButton.onclick = () => showDescription(false);
  detailButton.onclick = () => showDescription(true);
  showDescription(false);
}

function bounceHudNumber(element,increased) {
  element.getAnimations().forEach(animation=>animation.cancel());
  if (motion.matches) return;
  element.animate([
    {transform:'translateY(3px) scale(.8)',opacity:.55},
    {transform:increased?'translateY(-6px) scale(1.42)':'translateY(3px) scale(.91)',opacity:1,offset:.32},
    {transform:'translateY(1px) scale(.96)',offset:.72},
    {transform:'none'},
  ],{duration:560,easing:'ease-out'});
}

function updateStreak(wins) {
  const previous=Number(streakCount.textContent);
  if (wins===previous) return;
  if (wins>previous && wins>=3) audio.play('streak');
  streakCount.textContent=wins;
  bounceHudNumber(streakCount,wins>previous);
  winStreak.toggleAttribute('data-hot',wins>=3);
  game.toggleAttribute('data-streak-aura',wins>=3);
  winStreak.classList.toggle('celebrating',wins>previous&&!motion.matches);
}

function refreshSeals() {
  const amount=state.seals-Number(sealCount.textContent);
  if (!amount) return;
  sealCount.textContent=state.seals;
  bounceHudNumber(sealCount,amount>0);
  sealDelta.getAnimations().forEach(animation=>animation.cancel());
  sealDelta.hidden=motion.matches;
  if (motion.matches) return;
  sealDelta.toggleAttribute('data-spent',amount<0);
  sealDelta.textContent=sign(amount);
  sealDelta.animate([
    {transform:'translateY(0) scale(.82)',opacity:0},
    {transform:'translateY(6px) scale(1.14)',opacity:1,offset:.22},
    {opacity:1,offset:.72},
    {transform:'translateY(15px)',opacity:0},
  ],{duration:830,easing:'ease-out'}).onfinish=()=>{sealDelta.hidden=true;};
}

function update() {
  state = api.state();
  audio.setTheme(state.arena);
  const opening = state.phase==='FIGHT' && game.dataset.phase==='scout';
  const phase=state.phase.toLowerCase();
  const changed=game.dataset.phase!==phase;
  game.dataset.phase=phase;
  if (changed && phase==='scout') arena.warmBattle(state);
  if (changed) setPanel(stakePull,true,'下注栏');
  if (opening) window.scrollTo(0,0);
  byId('round').textContent = state.round+' / 10';
  updateStreak(state.streak);
  if (verdictDelay<=0) refreshSeals();
  const scouting = state.phase==='SCOUT';
  const watching = state.phase==='FIGHT';
  for (const [side,{meter}] of healthMeters.entries()) {
    meter.toggleAttribute('data-backed',watching && selectedSide===side);
  }
  updateItemBar();
  const complete = state.phase==='FINAL' || state.phase==='SETTLED' && state.round===10;
  saveChallengeProgress(complete);
  document.querySelector('.choice').hidden = !scouting || !state.chips;
  syncFight();
  if (!scouting) fight.textContent=watching?'战斗进行中':complete?'开启新挑战':'继续下一场';
  const locked = byId('locked-stake');
  locked.hidden = !watching || !state.stake;
  if (!locked.hidden) locked.textContent = (state.stakeAll?'ALL IN':'本场投入')+' '+number.format(state.stake)+' 金币 · 已锁定';
  const offsets=watching && !changed ? Array.from(teams.querySelectorAll('.roster'),e=>e.scrollTop) : [];
  rosterMeters.length=0;
  rosterSample=-1;
  // The starting formation stays fixed when scouting ends. Keep its portraits,
  // controls and handlers; only the live health rows are new.
  if (!opening) teams.replaceChildren(...state.teams.map((team,side) => {
    const card = byId('team').content.firstElementChild.cloneNode(true);
    card.classList.toggle('magic',side===1);
    card.toggleAttribute('data-backed',watching && selectedSide===side);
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
      button.setAttribute('aria-label','查看'+unit.name+' · '+rank[unit.tier]);
      const inspect = document.createElement('i');
      inspect.className = 'inspect-unit';
      inspect.setAttribute('aria-hidden','true');
      button.append(sprites.portrait(side,unit.art,side===1),label,count,inspect);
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
      audio.play('select');
      for (const [index, button] of Array.from(teams.querySelectorAll('.support')).entries()) {
        button.setAttribute('aria-pressed',String(index===side));
      }
      syncFight();
      renderTutorial();
    };
    const flank=document.createElement('div');
    const button=document.createElement('button');
    const key=side?'magic':'tech';
    flank.className='flank '+key+'-flank';
    flank.classList.toggle('portrait-rows',!landscape.matches);
    card.id='list-'+key;
    button.id='fold-'+key;
    button.className='pull';
    button.type='button';
    button.setAttribute('aria-controls',card.id);
    flank.append(card,button);
    bindPanel(button,faction[side]+'阵容',changed?scouting:byId(button.id)?.getAttribute('aria-expanded')!=='false');
    return flank;
  }));
  if (watching) for (const [side,team] of state.teams.entries()) {
    const flank=teams.children[side];
    const roster=flank.querySelector('.roster');
    if (opening) {
      flank.querySelector('.team').toggleAttribute('data-backed',selectedSide===side);
      flank.querySelector('.support').hidden=true;
      setPanel(flank.querySelector('.pull'),false,faction[side]+'阵容');
    }
    for (const [index,unit] of team.roster.entries()) {
      const row=roster.children[index];
      const detail=document.createElement('em');
      detail.className='roster-detail';
      row.querySelector('.unit-skill span').append(detail);
      rosterMeters.push({side,unit,detail,row,lines:new Map()});
    }
    const row=document.createElement('li');
    row.className='reinforcements';
    const detail=document.createElement('strong');
    row.append(detail);
    roster.append(row);
    rosterMeters.push({side,row,detail,lines:new Map()});
  }
  if (offsets.length || (opening && !landscape.matches)) {
    paintRoster();
    teams.querySelectorAll('.roster').forEach((list,i)=>list.scrollTop=offsets[i]??0);
  }
  if (scouting) stakes.replaceChildren(...['10%','25%','50%','ALL IN'].map((label,index)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=label;
    button.disabled=index===3&&!state.allIn;
    button.title=button.disabled?'第 4 场解锁，前两场均猜中可提前至第 3 场':'';
    button.setAttribute('aria-pressed',String(selectedStake===index));
    button.onclick=()=>{
      selectedStake=index;
      audio.play(index===3?'allIn':'select');
      for (const [i, control] of Array.from(stakes.children).entries()) control.setAttribute('aria-pressed',String(index===i));
      syncFight();
      if (tutorial) tutorial.stakeChosen=true;
      renderTutorial();
    };
    return button;
  }));

  const showVerdict=!scouting && !watching && verdictDelay<=0;
  const settling=verdict.hidden && showVerdict;
  verdict.hidden=!showVerdict;
  const multiplier=updateItemBonus();
  const tone=state.net>0?'win':state.net<0?'loss':'draw';
  if (settling) {
    arena.celebrate(state.net);
    audio.play(tone);
    if (state.net>0) audio.play('coin',{level:.72});
  }
  if (!verdict.hidden) {
    verdict.dataset.tone=tone;
    verdict.dataset.winner=state.winner<0?'':state.winner===0?'tech':'magic';
    const outcome=state.winner<0?'平局':faction[state.winner]+'获胜';
    byId('verdict-title').textContent=state.busted?'金币用尽':tone==='win'?'获胜':tone==='loss'?'失利':outcome;
    byId('verdict-winner').textContent=state.stake && state.winner>=0 ? outcome : '';
    byId('verdict-summary').hidden=!state.stake;
    byId('verdict-caption').textContent=state.net<0?'损失':state.net>0 && state.itemUses?'返还 '+multiplier:'返还';
    byId('verdict-amount').textContent=sign(state.net<0?state.net:state.returned);
    verdictSeals.hidden=!state.sealsEarned;
    verdictSeals.lastElementChild.textContent=state.sealsEarned?sign(state.sealsEarned):'';
    byId('verdict-balance').textContent=number.format(state.chips);
    if (!verdict.classList.contains('arriving')) verdict.classList.add('arriving');
  } else {
    verdict.classList.remove('arriving','leaving');
  }
  if (verdictDelay<=0) coinFeedback.sync(state.chips,{animate:watching||settling,
    result:settling?tone:undefined,seals:settling?state.sealsEarned:0});
  paint();
  maybeShowTutorial();
  renderTutorial();
  queue();
}

function syncFight() {
  game.toggleAttribute('data-all-in',state.phase==='SCOUT'?selectedStake===3:state.stakeAll);
  fight.disabled = !!gate || advancing || arena.marching || verdictDelay>0 || state.phase==='FIGHT' ||
    (state.phase==='SCOUT' && state.chips>0 && selectedSide<0);
  if (state.phase==='SCOUT') {
    const action=selectedSide<0?'请先选择支持的阵营':'支持'+(selectedSide?'魔法':'科技')+' · 锁定并开战';
    fight.textContent=!state.chips?'无金币 · 仅观战':landscape.matches?'锁定并开战':action;
  }
  if (state.phase==='SCOUT' && state.chips) {
    const amount=number.format(Math.max(1,Math.floor(state.chips*stakeRates[selectedStake]/100)))+' 金币';
    if (stakePreview.textContent!==amount) stakePreview.textContent=amount;
  }
}

// Keep the starting formation in place, even when a fighter falls.
const rosterMeters=[];
let rosterSample=-1;
function paintRoster() {
  if (landscape.matches || state.phase!=='FIGHT' || state.time<rosterSample) return;
  rosterSample=state.time+.12;
  for (const {side,unit,detail,row,lines} of rosterMeters) {
    let alive=0;
    const summons=unit ? null : new Set();
    for (const actor of state.units) {
      if (actor.side!==side || actor.segment || actor.treasure || actor.pickup) continue;
      if (unit ? actor.summoned || (actor.art!==unit.art && !(unit.identity==='ALPHA' && actor.identity==='WOLF')) : !actor.summoned || actor.hp<=0) continue;
      summons?.add(actor.id);
      if (actor.hp>0) alive++;
      let line=lines.get(actor.id);
      if (!line) {
        line=document.createElement('div');
        line.className='hp-line';
        const number=document.createElement('span');
        number.textContent=unit ? String(lines.size+1).padStart(2,'0') : actor.name;
        line.append(number,document.createElement('i'),document.createElement('span'));
        row.append(line);
        lines.set(actor.id,line);
      }
      const hp=Math.max(0,Math.min(100,Math.ceil(actor.hp*100)));
      if (line.dataset.hp!==String(hp)) {
        line.dataset.hp=hp;
        line.style.setProperty('--remaining',hp+'%');
        line.lastChild.textContent=hp+'%';
        line.classList.toggle('critical',hp>0 && hp<=25);
      }
    }
    if (summons) {
      for (const [id,line] of lines) if (!summons.has(id)) {
        line.remove();
        lines.delete(id);
      }
    }
    const caption=unit ? (alive?'存活 '+alive+' / '+unit.count:'已退场') : '召唤单位 ×'+alive;
    if (detail.textContent!==caption) {
      detail.textContent=caption;
      row.classList.toggle('eliminated',!alive);
    }
  }
}

function paintBattleHud() {
  paintRoster();
  for (const [i, {meter,label}] of healthMeters.entries()) {
    const percent=String(Math.round(Math.min(1,Math.max(0,state.hp[i]))*100));
    if (meter.getAttribute('aria-valuenow')===percent) continue;
    meter.setAttribute('aria-valuenow',percent);
    meter.style.setProperty('--life',Number(percent)/100);
    label.textContent=percent+'%';
  }
  const seconds=Math.floor(state.time);
  const timer=state.phase==='SCOUT'?'VS':state.phase==='FIGHT'?
    String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'):'结束';
  if (clock.textContent!==timer) clock.textContent=timer;
  const hideTreasure=!state.treasureEvent;
  if (treasureButton.hidden!==hideTreasure) treasureButton.hidden=hideTreasure;
  if (weatherButton.dataset.weather!==state.weather) {
    const [,label]=weatherInfo[state.weather];
    weatherButton.dataset.weather=state.weather;
    weatherButton.title=label;
    weatherButton.setAttribute('aria-label','天气 · '+label);
    const mark=document.createElement('span');
    mark.append(weatherBadge(state.weather));
    mark.setAttribute('aria-hidden','true');
    weatherButton.replaceChildren(mark);
  }
  const zone = state.phase==='FIGHT' && state.time>=30 && state.time<45?'frenzy':'';
  if (alert.dataset.zone!==zone) {
    alert.dataset.zone = zone;
    alert.hidden = !zone;
    alert.textContent = zone?'双方攻击提升':'';
  }
}

function paint(refreshHud=true) {
  if(refreshHud) paintBattleHud();
  if (gate?.opened) gate.needsTerrain=true;
  else arena.draw(state,performance.now()/1000-slowedTime);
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
      row.lastElementChild.textContent=(cast.label==='过载'||cast.label==='狂暴'?cast.label:(cast.label?cast.label+' · ':'')+skills[cast.talent][0])+(cast.count>1?' ×'+cast.count:'');
    }
    const slot=--slotsBySide[cast.side];
    if(row.dataset.slot!==String(slot)) {
      row.style.setProperty('--slot',slot);
      row.dataset.slot=slot;
    }
    row.classList.toggle('leaving',cast.leaving);
  }
}

function queue() {
  if (!frame && !dialog.open && !document.hidden && (gate || !game.hidden) && game.dataset.tutorial!=='item' &&
      (gate || verdictDelay>0 || state.phase==='FIGHT' || arena.active || (state.phase==='SCOUT' && !motion.matches))) {
    frame=requestAnimationFrame(step);
  }
}

function step(now) {
  frame=0;
  if (dialog.open || document.hidden || (game.hidden && !gate) || game.dataset.tutorial==='item') { last=0; return; }
  const dt=last?Math.min(.08,(now-last)/1000):0;
  last=now;
  if (gate) {
    gate.time+=dt;
    // Split simulation setup, HUD layout and the first battlefield paint across frames.
    if (!gate.prepared && (gate.time>=latchTime*.55 || motion.matches)) {
      openNewChallenge();
      gate.prepared=true;
    }
    if (!gate.opened && (gate.time>=latchTime || motion.matches)) {
      gate.opened=true;
      showGame();
      resetRoundSelection();
      update();
    } else if (gate.needsTerrain) {
      gate.needsTerrain=false;
      arena.draw(state,now/1000,true);
    }
    if (gate.time>=gateDuration || motion.matches) {
      gate=null;
      shutters.hidden=true;
      document.querySelector('main').inert=false;
      byId('pause').focus({preventScroll:true});
      arena.marchIn();
      syncFight();
      paint();
      maybeShowTutorial();
    } else {
      drawGate(gate.time);
    }
    queue();
    return;
  }
  const wasMarching=arena.marching;
  const pauseLeft=arena.pauseLeft;
  const elapsed=pack.hidden?dt:dt*packSpeed;
  slowedTime+=dt-elapsed;
  arena.tick(elapsed);
  if (wasMarching && !arena.marching) {
    if (advancing) { nextMatch(); return; }
    syncFight();
    paint();
    maybeShowTutorial();
    renderTutorial();
    // paint() already drew the settled formation for this frame.
    queue();
    return;
  }
  if (state.phase==='SCOUT') {
    arena.draw(state,now/1000);
    queue();
    return;
  }
  const previousPhase=state.phase, previousTime=state.time;
  // Charge only the portion of this frame actually spent in hit stop.
  pending+=previousPhase==='FIGHT'?Math.max(0,elapsed-pauseLeft)*battleSpeed:elapsed;
  // A display refresh can fall between simulation ticks. Keep animating
  // the scene, but don't rebuild an unchanged snapshot or HUD.
  if ((arena.stopped || pending<1/60) && previousPhase==='FIGHT') {
    paint(false);
    queue();
    return;
  }
  while(pending>=1/60) {
    arena.tickCombat(1/60);
    api.step(1/60, combatCue);
    pending-=1/60;
    if (arena.stopped) break;
  }
  const previousSupports=state.supports;
  const previousChestCoins=state.chestCoins;
  state=api.state();
  if (state.chestCoins>previousChestCoins) {
    challengePeak=Math.max(challengePeak,state.chips);
    coinFeedback.sync(state.chips,{animate:true,loot:true});
  }
  if (state.phase!==previousPhase) {
    verdictDelay=.7;
    update();
    return;
  }
  if (verdictDelay>0) {
    verdictDelay=Math.max(0,verdictDelay-dt);
    if (!verdictDelay) { update(); return; }
  }
  updateCooldowns(pack);
  for (const support of state.supports) {
    if (support.item!=='AIRSTRIKE') continue;
    const previous=previousSupports.find(effect=>effect.id===support.id);
    const wave=Math.floor(support.time/support.waveInterval);
    if (wave<support.waves && wave>Math.floor((previous?.time??0)/support.waveInterval)) {
      audio.play('airstrike',{level:.72});
    }
  }
  paint();
  if (tutorial?.round===3 && state.time>=airstrikeTutorialAt &&
      previousTime<airstrikeTutorialAt) renderTutorial();
  if (state.phase!=='FIGHT' && !arena.active && !verdictDelay) last=0;
  queue();
}

function combatCue(kind,x,y,toX,toY,life,talent,value,side,actor,radius,actorId,identity,targetSide) {
  if (kind==='WEATHER_THUNDER') {
    audio.combat('LIGHTNING',x,talent,side,value);
    return;
  }
  arena.emit(kind,x,y,toX,toY,life,talent,value,side,actor,radius,actorId,identity,targetSide);
  if (kind==='SUPPLY_OPEN') { audio.play('mist'); return; }
  if (kind==='CHEST_OPEN'||kind==='PIG_HIT') {
    if (kind==='CHEST_OPEN' && value>0) coinFeedback.collectChest(document.querySelector('.arena canvas'),x,y);
    audio.play(value>0?'coin':'stone');
    return;
  }
  audio.combat(kind,x,talent,side,value);
}

function resetBattleView() {
  slowedTime=0;
  coinFeedback.finish();
  last=0;
  pending=0;
  advancing=false;
  verdictDelay=0;
  verdict.classList.remove('arriving','leaving');
  arena.clear();
}

function resetRoundSelection() {
  selectedSide=-1;
  selectedStake=0;
  tutorial=null;
  resetBattleView();
}

function openNewChallenge() {
  awardRun={round:0,allInCount:0};
  challengePeak=0;
  recorded=false;
  tutorialSeen.clear();
  if (api) api.reset();
  else api=createChallenge();
}

function startNewChallenge() {
  if (gate) return;
  if (motion.matches) {
    showGame();
    openNewChallenge();
    resetRoundSelection();
    update();
    return;
  }
  coinFeedback.windDown();
  audio.play('shutter');
  gate={time:0,opened:false};
  document.querySelector('main').inert=true;
  drawGate(0);
  shutters.hidden=false;
  verdict.classList.remove('arriving');
  verdict.classList.add('leaving');
  fight.disabled=true;
  last=0;
  queue();
}

function nextMatch() {
  api.advance();
  resetRoundSelection();
  arena.marchIn();
  update();
}

fight.onclick = () => {
  if (!state || gate || verdictDelay>0) return;
  if (state.phase==='SCOUT') {
    if (!api.start(Math.max(0,selectedSide),selectedStake)) return;
    resetBattleView();
    arena.emit('OPENING',160,82,0,0,.66,'CLASSIC',0);
    audio.play('opening');
    update();
  } else if (state.phase==='FINAL' || state.round===10) {
    startNewChallenge();
  } else if (!motion.matches) {
    coinFeedback.windDown();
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
sealShop.onclick=()=>showShop();
speedButton.onclick=()=>{
  battleSpeed=battleSpeed===1?2:1;
  speedButton.textContent=battleSpeed+'×';
  if (!motion.matches) speedButton.animate([{scale:'.88'},{scale:'1.08'},{scale:'1'}],{duration:240,easing:'ease-out'});
  speedButton.setAttribute('aria-pressed',String(battleSpeed===2));
  if (game.dataset.tutorial==='speed') byId('tutorial-dismiss').click();
};
byId('play').onclick=enter;
byId('help').onclick=showHelp;
byId('open-wheel').onclick=showWheel;
byId('open-book').onclick=()=>showCatalog();
byId('open-history').onclick=()=>showHistory();
function showAwards(page=0) {
  popup('成就',awardsView(progress.awards,page),'awards');
  const [prev,next]=content.querySelectorAll('.award-pages button');
  prev.onclick=()=>showAwards(page-1);
  next.onclick=()=>showAwards(page+1);
}
byId('open-awards').onclick=()=>showAwards();
byId('home-settings').onclick=showSettings;
byId('retry').onclick=()=>location.reload();
dialog.addEventListener('close',()=>{
  cancelHelpHold?.();
  content.onchange=null;
  last=0;
  audio.setDucked(false);
  if (dialog.dataset.view==='shop' && tutorial?.round===3) tutorial.openedShop=true;
  if (dialog.dataset.view==='weather' && tutorial?.round===1) tutorial.viewedWeather=true;
  if (state) renderTutorial();
  if (gate || state) queue();
});
dialog.addEventListener('cancel',event=>{
  if (dialog.dataset.view==='catalog-detail') {
    event.preventDefault();
    content.querySelector('[data-close]').click();
    return;
  }
  if (dialog.dataset.view==='settings') {
    event.preventDefault();
    closeSettings();
  }
  if (dialog.dataset.view==='history-detail') {
    event.preventDefault();
    byId('history-back').click();
  }
  if (dialog.dataset.view==='restart') {
    event.preventDefault();
    showPause();
  }
});
content.addEventListener('click',event=>{
  if (!event.target.hasAttribute('data-close')) return;
  if (dialog.dataset.view==='settings') closeSettings();
  else dialog.close();
});
document.addEventListener('click',event=>{
  if (!event.isTrusted) return;
  audio.unlock();
  const button=event.target.closest('button:not(:disabled),summary');
  if (button && !button.matches('.support,#stakes button,[data-buy],.item-slot,#fight')) audio.play('ui');
},true);
document.addEventListener('keydown',event=>{
  if (event.isTrusted && !event.repeat) audio.unlock();
},true);
document.addEventListener('visibilitychange',()=>{
  audio.setHidden(document.hidden);
  last=0;
  if (gate || state) queue();
});
motion.addEventListener('change',()=>{ if (gate || state) queue(); });

async function decode(path) {
  const image = new Image();
  image.src = path;
  await image.decode();
  return image;
}

try {
  const paintLoad=loadingMark(byId('forge'));
  paintLoad(0);
  const resources=[
    import('./engine.mjs?v=1.4.0'), decode('./assets/fighters-expanded.webp'),
    decode('./assets/specialists.webp'), decode('./assets/reinforcements.webp'), decode('./assets/reinforcement-motion.webp?v=countershot'),
    decode('./assets/fire-control-beacon.webp'), decode('./assets/sword-motion.webp').catch(()=>null),
    decode('./assets/reserve-units.webp?v=blood-sprites'),
    decode('./assets/reserve-motion.webp?v=blood-sprites'),
    decode('./assets/eclipse-warden.webp?v=eclipse-warden'),
    decode('./assets/treasure-chest.webp?v=1.2.3'),
    decode('./assets/item-supply-drop.png'),decode('./assets/item-piggy-bank.png'),
    decode('./assets/airstrike-cruiser.png'),
    decode('./assets/rabbit-idle.png'), decode('./assets/frontier.png?v=1.1.0'), decode('./assets/magnetic-node.png'),
    decode('./assets/beast-motion.webp').catch(()=>null), decode('./assets/six-motion.webp?v=1.3.11'),
    decode('./assets/pack-motion.webp?v=1.4.0').then(img=>preparePack(measureSprite,img)),
    decode('./assets/achievement-badges.png').catch(()=>null),
    decode('./assets/spring-badge.png').catch(()=>null),
    decode('./assets/slime-badge.png').catch(()=>null),
    Promise.race([audio.homeReady,new Promise(resolve=>setTimeout(resolve,1800))]),
  ];
  const bar=byId('load-bar'), caption=byId('loading').querySelector('p');
  function report(value) {
    paintLoad(value);
    bar.setAttribute('aria-valuenow',value);
    bar.firstElementChild.style.width=value+'%';
    byId('load-percent').textContent=value+'%';
  }
  let completed=0,pendingReport=0;
  const [{setup}, atlas, specialists, reinforcements, motionAtlas, beacon, swordAtlas, reserveAtlas, reserveMotion, warden, chest, supply, pig, cruiser, rabbitIdle, frontier, magneticNode, beastSheet, sixSheet] = await Promise.all(resources.map(async task=>{
    const result=await task;
    completed++;
    if(completed===6)caption.textContent='正在装配机甲';
    if(completed===13)caption.textContent='正在注入奥术能量';
    if(!pendingReport) pendingReport=requestAnimationFrame(()=>{
      pendingReport=0;
      report(Math.floor(completed*100/(resources.length+1)));
    });
    return result;
  }));
  caption.textContent='正在集结双方阵营';
  createChallenge=()=>setup(null,null,progress.seals,progress.items);
  sprites=loadSprites(atlas,specialists,reinforcements,motionAtlas,beacon,swordAtlas,reserveAtlas,reserveMotion,rabbitIdle,frontier,magneticNode,beastSheet,sixSheet);
  arena=makeArena(document.querySelector('.arena canvas'),sprites,motion,warden,chest,{SUPPLY_DROP:supply,PIGGY_BANK:pig},cruiser,plates);
  const showcase=byId('showcase');
  mountCrest(showcase,motion);
  cancelAnimationFrame(pendingReport);
  report(100);
  caption.textContent='战场就绪';
  const readyAt=performance.now()+150;
  if (!motion.matches) drawGate(0);
  // Warm the HUD fonts and grid without exposing the game to input or assistive tools.
  game.style.setProperty('display','grid','important');
  game.style.visibility='hidden';
  void game.offsetWidth;
  game.style.removeProperty('display');
  game.style.removeProperty('visibility');
  const backdrop=document.createElement('canvas');
  backdrop.width=640;
  backdrop.height=312;
  const brush=backdrop.getContext('2d');
  if(plates.has('COURTYARD0')) brush.drawImage(plates.get('COURTYARD0'),0,0);
  else night(brush);
  sky(brush,0);
  await texture('--court',backdrop);
  if (!motion.matches && performance.now()<readyAt) await new Promise(resolve=>setTimeout(resolve,readyAt-performance.now()));
  byId('loading').hidden=true;
  byId('home').hidden=false;
} catch(error) {
  console.error(error);
  byId('loading').querySelector('p').textContent='战场资源加载失败，请重试。';
  byId('load-bar').hidden=true;
  byId('load-percent').hidden=true;
  byId('retry').hidden=false;
}
