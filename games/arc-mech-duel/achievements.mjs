const levels=[50,100,500];
const tiers=['菜鸟','学徒','大师'];
const careers=(key,name)=>levels.map((goal,i)=>[key+goal,name+tiers[i],'支持'+name+'阵营并获胜 '+goal+' 场',key,goal]);
const list=[
  ['first','首胜','首次下注获胜'],
  ['profit','笑到最后','打完 10 轮，结算金币超过初始的 500 枚'],
  ['last','一招误判，满盘皆输','第 10 轮选择 ALL IN 并落败'],
  ['all','梭哈是门艺术','单局内选择 8 次 ALL IN'],
  ...careers('arcane','奥术'),...careers('tech','科技'),
  ['duels','王不见王','完成 100 场双方均有首领的对战','duels',100],
  ['narrow','险胜','支持的阵营获胜时，剩余总生命不超过 5%'],
  ['slime','人畜无害的史莱姆','单场至少一只史莱姆及其分裂体均未造成伤害'],
  ['spring','春天是繁殖的季节','单场出现至少 20 只独角兔，支持奥术阵营并获胜'],
  ['nine','十赌九输','同一局中猜中 1 场，猜错 9 场'],
  ['king','擒王','支持没有首领的一方，击败拥有首领的对手']
];
const hidden=new Set(['nine','king']);

function countWin(a,winner,pick) {
  if(pick<0 || winner!==pick) return false;
  a.first=true;
  if(pick===0) a.tech++;
  else a.arcane++;
  return true;
}
function finish(a,rounds,coins) {
  if(rounds.length!==10) return;
  if(coins>500) a.profit=true;
  if(rounds.every(([,w,p])=>w>=0 && p>=0) && rounds.filter(([,w,p])=>w===p).length===1) a.nine=true;
}
export function createAwards(progress) {
  const a={tech:0,arcane:0,duels:0};
  if(progress.awards) {
    for(const key of Object.keys(a)) {
      const n=progress.awards[key];
      if(Number.isSafeInteger(n)&&n>=0) a[key]=n;
    }
    for(const [key,,,counter] of list) if(!counter && progress.awards[key]===true) a[key]=true;
  } else {
    const records=[...(progress.history??[])];
    if(progress.best && !records.some(r=>r.when===progress.best.when)) records.push(progress.best);
    for(const r of records) {
      for(const [,w,p] of r.rounds) countWin(a,w,p);
      finish(a,r.rounds,r.coins);
    }
  }
  return a;
}
function earned(a,[key,,,counter,goal]) {
  return counter?a[counter]>=goal:!!a[key];
}
export function settleAwards(a,s,run) {
  const before={...a};
  const [,w,p]=s.results.at(-1);
  const bosses=s.teams.map(team=>team.roster.some(u=>u.tier===2));
  if(s.harmlessSlime) a.slime=true;
  if(bosses.every(Boolean)) a.duels++;
  if(countWin(a,w,p)) {
    if(!bosses[p] && bosses[1-p]) a.king=true;
    if(p===1 && s.teams[1].roster.some(u=>u.identity==='HORN_RABBIT' && u.count>=20)) a.spring=true;
    if(s.hp[p]<=Math.fround(.05)) a.narrow=true;
  }
  if(s.stakeAll) run.allInCount=(run.allInCount??0)+1;
  if(s.round===10 && s.stakeAll && w>=0 && p>=0 && p!==w) a.last=true;
  if(s.round===10 && s.results.length===10) {
    finish(a,s.results,s.chips);
    if(run.allInCount>=8) a.all=true;
  }
  return list.filter(row=>!earned(before,row)&&earned(a,row)).map(row=>row[0]);
}

const badges=['first','profit','last','all','arcane50','arcane100','arcane500','duels',
  'tech50','tech100','tech500','narrow','nine','king'];
const categories={normal:'普通成就',special:'特殊成就',hidden:'隐藏成就'};
const category=key=>key==='spring'||key==='slime'?'special':hidden.has(key)?'hidden':'normal';
function icon(key) {
  if(!key) return '<span class="award-icon">?</span>';
  if(key==='slime') return '<span class="award-icon slime"></span>';
  if(key==='spring') return '<span class="award-icon spring"></span>';
  const i=badges.indexOf(key);
  return '<span class="award-icon"><i style="background-position:'+i%4*100/3+'% '+Math.floor(i/4)*100/3+'%"></i></span>';
}

const pages=[
  ['first','profit','last','all'],
  ['tech50','tech100','tech500','duels'],
  ['arcane50','arcane100','arcane500','narrow'],
  ['spring','slime','nine','king']
];
export function awardsView(a,page=0) {
  const total=list.filter(row=>earned(a,row)).length;
  const keys=pages[page];
  const rows=keys.map(key=>list.find(row=>row[0]===key));
  return '<div class="award-total">已解锁 <strong>'+total+' / '+list.length+'</strong><progress aria-label="成就解锁进度" max="'+list.length+'" value="'+total+'"></progress>'+
    '<span>本页 '+rows.filter(row=>earned(a,row)).length+' / '+rows.length+'</span></div>'+
    '<div class="award-list" aria-live="polite">'+rows.map(row=>{
      const [key,name,hint,counter,goal]=row;
      const type=category(key), done=earned(a,row), mask=type==='hidden'&&!done;
      const label=done?'✓ 已达成':mask?'?':counter?a[counter]+' / '+goal:'未达成';
      return '<article data-award="'+type+'" class="award-row'+(done?' earned':'')+'">'+icon(mask?null:key)+
        '<div><b>'+(mask?'???':name)+'</b><small>'+(mask?'???':hint)+'</small>'+
        '<footer>'+categories[type]+'<em>'+label+'</em></footer></div></article>';
    }).join('')+'</div><nav class="award-pages" aria-label="成就翻页">'+
    '<button aria-label="上一页"'+(page===0?' disabled':'')+'>◀</button><strong>'+(page+1)+' / '+pages.length+'</strong>'+
    '<button aria-label="下一页"'+(page===pages.length-1?' disabled':'')+'>▶</button></nav>';
}

const queue=[];
export function notifyAwards(keys,audio) {
  if(!keys.length) return;
  const idle=!queue.length;
  queue.push(...keys);
  if(idle) nextToast(audio);
}
function nextToast(audio) {
  const [key,name]=list.find(row=>row[0]===queue[0]);
  const type=category(key);
  const toast=document.createElement('div');
  toast.className='award-toast';
  toast.dataset.award=type;
  toast.setAttribute('role','status');
  toast.innerHTML=icon(key)+'<div><small>'+categories[type]+'解锁</small><b>'+name+'</b></div>';
  document.body.append(toast);
  audio?.play('award-'+type);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const entrance=reduced?{}:{transform:'translateY(-8px) scale(.93)',clipPath:'inset(0 74% 0 0)'};
  toast.animate([{opacity:0,...entrance},{opacity:1,transform:'none',clipPath:'inset(0)',offset:.17},
    {opacity:1,clipPath:'inset(0)',offset:.76},{opacity:0,clipPath:'inset(0)'}],{duration:4350,fill:'both'}).onfinish=()=>{
    toast.remove();
    queue.shift();
    if(queue.length) nextToast(audio);
  };
}
