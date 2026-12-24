const themes={home:'home',COURTYARD:'courtyard',MINES:'mines',RUINS:'ruins',FOG:'fog'};
const key='arc-mech-duel:audio';
const defaults={music:70,effects:75};

const combatSounds={
  JET:'shot',FLAME:'gale',NAPALM:'missile',TRAMPLE:'heavy',GALLOP:'dash',THRUST:'swipe',
  BLIZZARD:'frost',SNOWBALL:'shot',SMASH:'heavy',PULSE_SHOT:'shot',OVERLOAD_RUN:'boss',
  SWORD_ARC:'swipe',LEAF_STEP:'dash',GROVE:'charge',GROVE_CUT:'gale',SHEATHE_END:'critical',DRINK:'heal',
  BLADE_WAVE:'rail', CURRENT:'shock', CORE_DROP:'summon', AXE_FLASH:'heavy', FAN_ARROW:'gale', SLIME_POP:'heal',
  SWING:'swipe', DASH:'dash', ARROW:'shot', RUNE:'rune', HEAL:'heal',
  HIT:'hit', CRIT:'critical', BLOCK:'shield', FALL:'fall', FROST:'frost',
  WINDUP:'charge', CAST:'cast', SIGNATURE:'signature', BOSS_SKILL:'boss',
  SILENCE:'silence', KNOCKBACK:'heavy', REBIRTH:'rebirth', RAGE:'boss',
  DEATHRATTLE:'shadow', FRENZY:'frenzy', RING:'ring', RING_HIT:'ringHit',
  MINE_ARM:'warning', MINE_BLAST:'blast', COVER_HIT:'stone', FOG_MARK:'shadow',
  ARM:'warning', BLAST:'blast', REVEAL:'rune', EVADE:'dash', SUMMON:'summon',
  ROOT:'root', PRAY:'prayer', BARRIER:'shield', MISSILE:'missile',
  MISSILE_IMPACT:'blast', BUD_HIT:'root', LIGHTNING:'shock', GROUND_IMPACT:'heavy',
  COMBO:'swipe', CHARGE_HIT:'critical', SHIELD_BREAK:'shieldBreak', REINFORCEMENT:'special',
  SPIDER_ARM:'spiderFuse', SPIDER_BLAST:'spiderBlast',
  MORTAR_AIM:'mortarLock', MORTAR_SHELL:'mortarLaunch', MORTAR_BURST:'blast',
  SHREDDER_VOLLEY:'shrapnel', BOULDER_THROW:'stoneThrow', BOULDER_HIT:'stoneCrush',
  TORNADO:'gale', STORM_BOLT:'stormCrack', WIND_FIELD:'gale', WIND_PULL:'windPull',
  BLOOD_STEP:'blink', BLOOD_CUT:'sheathe', BLOOD_SLASH:'riftSlice',
  WARDEN_LAND:'stoneCrush', WARDEN_SWEEP:'fire', WARDEN_FIRE:'blast',
};

const skillSounds={
  DUSK_SHOT:'rail', VOLLEY:'missile', ORBITAL_BOMB:'blast', MISSILE_SALVO:'missile',
  MATRIX_WAVE:'heavy', QUAKE:'heavy', CHAIN:'shock', RAGE:'shock', OVERLOAD:'shock',
  FROST:'frost', RIME_GUARD:'frost', AID:'heal', MENDER:'heal', DAWN:'heal',
  BULWARK:'shield', WARD:'shield', BULKHEAD:'shield', ROSE_GUARD:'prayer', PRAYER:'prayer',
  WILDFIRE:'fire', SOLAR_FIREBALL:'fire', SOLAR_WILDFIRE:'fire', PYRE:'fire',
  VENOM:'root', VINE:'root', DEVOUR:'heavy', GRAPPLE:'blast', METEOR:'blast',
  CLOAK:'shadow', SHROUD:'shadow', NIGHTFALL:'dash', PHASE_GUARD:'dash',
  CARBINE:'shot', BUCKSHOT:'shot', FIELD_TURRET:'shot', LASER_BLADE:'rail',
  GARGOYLE:'stone', GRIFFIN:'swipe', EXOSUIT:'missile', ENGINEER:'summon', DRONE:'summon',
  SHREDDER:'gyro', GOLEM:'stoneLift', STORM:'stormCharge', BLOOD_SWORD:'sheathe',
};
const limits={
  hit:.085, swipe:.09, shot:.09, rune:.10, blast:.155, heavy:.13, shock:.14,
  ringHit:.32, shadow:.26, heal:.19, shield:.16,
  spiderFuse:.3, stormCrack:.15, shrapnel:.09, blink:.13, mortarLaunch:.21, riftSlice:.07,
};
const important=new Set(['award-normal','award-special','award-hidden','opening','boss','ring','frenzy','win','loss','draw','coin','allIn','streak','airstrike','blast',
  'spiderBlast','stoneCrush','stormCrack','riftCut']);

function readVolumes() {
  const volumes={...defaults};
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    for (const channel of Object.keys(volumes)) {
      if (Number.isFinite(saved?.[channel])) volumes[channel]=Math.min(100,Math.max(0,saved[channel]));
    }
  } catch {}
  return volumes;
}

const sampleRate=48000;
function soundBank() {
  const rate=sampleRate;
  const samples=new Map();
  function synth(name,duration,layers) {
    samples.set(name,()=>{
      const output=new Float32Array(Math.ceil(duration*rate));
      let seed=127, low=0;
      for (let index=0;index<output.length;index++) {
        const time=index/rate;
        seed=(Math.imul(seed,1664525)+1013904223)|0;
        const noise=seed/2147483648;
        low+=.12*(noise-low);
        let mixed=0;
        for (const [wave,start,length,from,to,volume,attack=.004] of layers) {
          const t=time-start;
          if (t<0 || t>=length) continue;
          const ratio=t/length;
          const phase=2*Math.PI*t*(from+(to-from)*ratio/2);
          const sample=wave==='noise'?noise-low:wave==='rumble'?low:
            wave==='metal'?Math.sin(phase)*.6+Math.sin(phase*1.427)*.25+Math.sin(phase*2.19)*.15:
            wave==='pulse'?Math.sin(phase)*.74+Math.sin(phase*3)*.21:Math.sin(phase);
          mixed+=sample*volume*Math.min(1,t/attack)*(1-ratio)**(wave==='metal'?2.2:1.65);
        }
        output[index]=Math.tanh(mixed);
      }
      return output;
    });
  }
  const sweep=(name, wave, length, from, to, volume, texture=.12)=>{
    synth(name,length,[[wave,0,length,from,to,volume],['noise',0,length*.75,0,0,texture]]);
  };
  const chime=(name,notes,length=.17,gap=.066,level=.31)=>{
    synth(name,length+gap*(notes.length-1),notes.map((note,index)=>
      ['metal',index*gap,length,note,note,level,.009]));
  };
  sweep('ui','pulse',.073,540,325,.21,.035);
  chime('select',[382,574],.115,.042);
  chime('award-normal',[659,988,1318],.34,.105,.29);
  chime('award-hidden',[440,659,932,1318,1864],.54,.12,.23);
  chime('award-special',[523,784,1046,1318,1568,2093],.48,.095,.27);
  chime('purchase',[493,659,880],.2,.063);
  chime('coin',[987,1318,1760],.18,.052,.29);
  chime('win',[523,659,784,1046,1318],.29,.095,.42);
  chime('loss',[392,311,233,174],.32,.10,.31);
  chime('draw',[330,440,392],.25,.091,.30);
  chime('streak',[659,784,988,1318],.24,.072,.38);
  chime('heal',[587,784,988],.19,.066,.27);
  chime('prayer',[392,587,784],.35,.10,.32);
  chime('rebirth',[261,392,587,784],.35,.10,.39);
  chime('warning',[988,988,1318],.11,.13,.38);
  chime('frenzy',[260,349,523],.25,.13,.44);
  chime('ring',[390,230,390,196],.32,.15,.42);
  chime('allIn',[262,392,523,659,1047],.28,.073,.41);
  sweep('swipe','rumble',.15,0,0,.28,.32);
  sweep('dash','pulse',.20,325,90,.33,.19);
  sweep('shot','pulse',.105,245,77,.42,.28);
  sweep('rune','metal',.23,730,430,.31,.04);
  sweep('hit','sine',.092,127,53,.44,.14);
  sweep('critical','metal',.18,345,80,.48,.3);
  sweep('shield','metal',.19,878,493,.38,.06);
  sweep('shieldBreak','metal',.28,1230,211,.35,.24);
  sweep('fall','sine',.20,126,48,.34,.15);
  sweep('frost','metal',.26,1340,660,.33,.08);
  sweep('charge','pulse',.28,190,560,.26,.05);
  sweep('cast','metal',.22,392,624,.28,.08);
  sweep('signature','pulse',.28,406,154,.34,.11);
  sweep('silence','sine',.21,625,90,.31,.08);
  sweep('heavy','sine',.33,113,42,.63,.22);
  sweep('shadow','metal',.27,270,119,.20,.11);
  sweep('ringHit','sine',.22,155,62,.16,.09);
  sweep('stone','rumble',.19,0,0,.52,.28);
  sweep('root','rumble',.24,0,0,.45,.19);
  sweep('missile','pulse',.22,270,580,.30,.28);
  sweep('summon','metal',.30,180,480,.34,.10);
  sweep('special','pulse',.17,300,150,.32,.19);
  sweep('fire','rumble',.34,0,0,.57,.28);
  synth('rail',.43,[['pulse',0,.26,300,68,.58],['metal',.06,.35,870,310,.30],['noise',0,.32,0,0,.34]]);
  synth('shock',.29,[['pulse',0,.24,1040,112,.40],['noise',.01,.24,0,0,.46],['metal',.064,.18,670,282,.31]]);
  synth('blast',.48,[['sine',0,.41,120,34,.69],['rumble',0,.48,0,0,.54],['noise',.006,.22,0,0,.48]]);
  synth('boss',.65,[['pulse',0,.53,122,232,.39,.04],['metal',.09,.55,293,471,.34,.037],['rumble',.17,.45,0,0,.40]]);
  synth('shutter',1.08,[
    ['rumble',0,.46,0,0,.50,.04],['metal',0,.38,226,86,.19],
    ['metal',.39,.21,128,50,.46],['sine',.39,.16,112,54,.3],
    ['metal',.69,.22,282,440,.16],['rumble',.71,.36,0,0,.26,.03]
  ]);
  synth('opening',.49,[['metal',0,.42,293,293,.48],['metal',.09,.40,440,440,.37],['sine',0,.32,123,71,.42]]);
  synth('airstrike',.80,[['pulse',0,.76,180,87,.31,.16],['rumble',0,.76,0,0,.62,.18],['metal',.22,.40,375,190,.22,.08]]);
  synth('spotlight',.60,[['pulse',0,.47,120,403,.28],['metal',.17,.39,526,814,.26,.04]]);
  synth('mist',.64,[['noise',0,.52,0,0,.23,.046],['metal',.09,.53,466,602,.25,.04]]);
  chime('spiderFuse',[657,875,1130,1320],.12,.245,.45);
  synth('spiderBlast',.35,[['pulse',0,.18,145,69,.52],['noise',0,.24,0,0,.47],['metal',.07,.24,460,240,.32]]);
  chime('mortarLock',[333,535,635],.16,.16,.30);
  synth('mortarLaunch',.29,[['sine',0,.18,155,48,.63],['noise',0,.16,0,0,.33],['pulse',.09,.19,441,801,.18]]);
  synth('gyro',.81,[['pulse',0,.72,122,559,.32,.13],['metal',.18,.58,243,838,.21,.11]]);
  synth('shrapnel',.22,[['pulse',0,.13,316,94,.59],['noise',0,.15,0,0,.43],['noise',.07,.13,0,0,.26]]);
  synth('stoneLift',.44,[['rumble',0,.43,0,0,.52,.05],['metal',.19,.20,241,85,.17]]);
  sweep('stoneThrow','rumble',.29,0,0,.42,.27);
  synth('stoneCrush',.39,[['sine',0,.28,132,35,.62],['rumble',0,.39,0,0,.61],['metal',.021,.18,290,70,.26]]);
  synth('gale',.83,[['noise',0,.82,0,0,.32,.11],['rumble',0,.79,0,0,.45,.17],['sine',.15,.56,490,145,.23,.16]]);
  synth('stormCrack',.49,[['noise',0,.28,0,0,.62],['pulse',.017,.22,771,91,.43],['rumble',.065,.41,0,0,.46]]);
  sweep('windPull','sine',.27,285,175,.28,.19);
  chime('stormCharge',[465,611,930],.23,.085,.25);
  chime('sheathe',[779,350],.22,.094,.40);
  sweep('blink','pulse',.18,375,130,.20,.10);
  synth('riftCut',.46,[['noise',0,.24,0,0,.35],['metal',0,.32,744,146,.39],['sine',.08,.37,128,42,.45]]);
  sweep('riftSlice','metal',.16,960,290,.47,.26);
  sweep('riftWeak','metal',.115,820,410,.24,.12);
  synth('bloodParry',.21,[['metal',0,.21,1520,745,.44],['noise',0,.082,0,0,.22]]);
  return samples;
}

// The module worker renders effects while the menu loads, before audio unlock.
if (typeof WorkerGlobalScope!=='undefined' && self instanceof WorkerGlobalScope) {
  const bank=soundBank();
  for (const name of new Set(['ui','shutter',...bank.keys()])) {
    const pcm=bank.get(name)();
    self.postMessage({name,pcm},[pcm.buffer]);
  }
  self.close();
}

export function makeGameAudio() {
  const volumes=readVolumes();
  const lastEffect=new Map();
  const tracks=new Map();
  let context, music, effects, duck, activeTrack, pendingTrack;
  const samples=new Map(), prepared=new Map(), generators=soundBank();
  if (volumes.effects && typeof Worker!=='undefined') {
    try {
      const worker=new Worker(import.meta.url,{type:'module'});
      worker.onmessage=({data})=>{
        if (!samples.has(data.name)) prepared.set(data.name,data.pcm);
      };
      worker.onerror=event=>{ event.preventDefault(); worker.terminate(); };
    } catch { /* Use the single-effect fallback when workers are blocked. */ }
  }
  let wanted='home', muted=false, voices=0, ducked=false;

  function setGain(node,value,time=.035) {
    node.gain.setTargetAtTime(value,context.currentTime,time);
  }

  function applyVolumes() {
    if (!context) return;
    setGain(music,muted?0:.94*(volumes.music/100)**2);
    setGain(effects,muted?0:.49*(volumes.effects/100)**2);
  }

  function retireTrack() {
    if (!activeTrack) return;
    const {source,gain}=activeTrack;
    const time=context.currentTime;
    gain.gain.cancelScheduledValues(time);
    setGain(gain,0,.12);
    source.stop(time+.60);
    activeTrack=null;
  }

  // Fetch compressed tracks up front. Decode only the selected map after audio unlock.
  const downloads=new Map();
  function download(theme) {
    if (!downloads.has(theme)) {
      const asset=new URL('./assets/music-'+themes[theme]+'.mp3',import.meta.url);
      downloads.set(theme,fetch(asset).then(response=>{
        if (!response.ok) throw new Error('Music unavailable');
        return response.arrayBuffer();
      }).catch(error=>{
        downloads.delete(theme);
        throw error;
      }));
    }
    return downloads.get(theme);
  }
  const homeReady=volumes.music?download('home').then(()=>{},()=>{}):Promise.resolve();
  if (volumes.music) for (const theme of Object.keys(themes)) {
    if (theme!=='home') download(theme).catch(()=>{});
  }

  async function switchTrack() {
    if (!context || context.state!=='running' || muted || !volumes.music ||
        activeTrack?.theme===wanted || pendingTrack?.theme===wanted) return;
    const theme=wanted;
    const request={theme};
    pendingTrack=request;
    try {
      if (!tracks.has(theme)) {
        tracks.set(theme,download(theme).then(data=>{
          downloads.delete(theme);
          return context.decodeAudioData(data);
        }).catch(error=>{
          tracks.delete(theme);
          throw error;
        }));
      }
      const buffer=await tracks.get(theme);
      if (pendingTrack!==request || context.state!=='running' || muted || !volumes.music) return;
      const source=context.createBufferSource(), gain=context.createGain();
      source.buffer=buffer;
      source.loop=true;
      gain.gain.value=0;
      source.connect(gain).connect(duck);
      source.onended=()=>{ source.disconnect(); gain.disconnect(); };
      source.start();
      setGain(gain,1,.22);
      activeTrack={source,gain,theme};
    } catch { /* Retry unavailable music on the next interaction. */ }
    finally { if (pendingTrack===request) pendingTrack=null; }
  }

  function unlock() {
    if (!context) {
      const Audio=window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try { context=new Audio(); } catch { return; }
      const limiter=context.createDynamicsCompressor();
      limiter.threshold.value=-13;
      limiter.knee.value=16;
      limiter.ratio.value=5;
      limiter.connect(context.destination);
      music=context.createGain();
      effects=context.createGain();
      music.gain.value=effects.gain.value=0;
      duck=context.createGain();
      duck.gain.value=ducked?.62:1;
      duck.connect(music).connect(limiter);
      effects.connect(limiter);
      applyVolumes();
      context.addEventListener?.('statechange',switchTrack);
    }
    if (context.state!=='running') context.resume().then(switchTrack,()=>{});
    else switchTrack();
  }

  function play(name,{x=160,combat=false,level=1}={}) {
    if (!context || muted || !volumes.effects || voices>=(important.has(name)?24:16)) return;
    const time=context.currentTime;
    if (combat && time-(lastEffect.get(name)??-1)<(limits[name]??.12)) return;
    let buffer=samples.get(name);
    if (!buffer) {
      const pcm=prepared.get(name)??generators.get(name)?.();
      if (!pcm) return;
      buffer=context.createBuffer(1,pcm.length,sampleRate);
      buffer.getChannelData(0).set(pcm);
      prepared.delete(name);
      samples.set(name,buffer);
    }
    if (combat) lastEffect.set(name,time);
    const source=context.createBufferSource(), gain=context.createGain();
    source.buffer=buffer;
    if (combat) source.playbackRate.value=.91+Math.random()*.18;
    gain.gain.value=level;
    source.connect(gain);
    const pan=combat && context.createStereoPanner?context.createStereoPanner():null;
    if (pan) {
      pan.pan.value=Math.min(.55,Math.max(-.55,(x-160)/270));
      gain.connect(pan).connect(effects);
    } else gain.connect(effects);
    source.onended=()=>{ voices--; source.disconnect(); gain.disconnect(); pan?.disconnect(); };
    voices++;
    source.start();
  }

  return {
    unlock, play, volumes, homeReady,
    combat(cue,x,talent,side,value) {
      const skill=['CAST','SIGNATURE','REINFORCEMENT'].includes(cue)?skillSounds[talent]:null;
      let sound=skill??combatSounds[cue];
      if (cue==='BLOOD_SLASH') sound=value>=3?'riftWeak':value===2?'riftCut':'riftSlice';
      else if (cue==='BLOCK' && talent==='BLOOD_SWORD') sound='bloodParry';
      else if (cue==='ARROW' && side===1) sound='swipe';
      if (sound) play(sound,{x,combat:true,level:important.has(sound)?.87:.65});
    },
    setVolume(channel,value) {
      volumes[channel]=value;
      applyVolumes();
      if (channel==='music' && value) switchTrack();
      try { localStorage.setItem(key,JSON.stringify(volumes)); } catch {}
    },
    setTheme(theme) {
      const next=Object.hasOwn(themes,theme)?theme:'home';
      if (wanted===next) return;
      wanted=next;
      pendingTrack=null;
      retireTrack();
      switchTrack();
    },
    setDucked(active) {
      if (ducked===active) return;
      ducked=active;
      if (context) setGain(duck,active?.62:1,.11);
    },
    setHidden(hidden) {
      muted=hidden;
      applyVolumes();
      if (context && !hidden) switchTrack();
    },
  };
}
