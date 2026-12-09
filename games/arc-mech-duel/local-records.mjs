const key='arc-mech-duel:progress';
const version=1;
const whole=value=>Number.isSafeInteger(value)&&value>=0;

export function readProgress(itemNames) {
  const empty={version,seals:0,items:[],history:[],tutorialStage:0,replayTutorial:false};
  try {
    const progress=JSON.parse(localStorage.getItem(key));
    if (progress?.version!==version) return empty;
    return {
      version,
      seals:whole(progress.seals)&&progress.seals<=2147483647?progress.seals:0,
      items:Array.isArray(progress.items)?progress.items.filter(item=>itemNames.includes(item)):[],
      history:Array.isArray(progress.history)?progress.history.filter(entry=>
        entry && whole(entry.when) && entry.when<=8640000000000000 &&
        whole(entry.coins) && whole(entry.peak) && Array.isArray(entry.rounds) &&
        entry.rounds.length>0 && entry.rounds.length<=10 && entry.rounds.every(round=>
          Array.isArray(round) && round.length===4 && round.every(Number.isSafeInteger))):[],
      tutorialStage:whole(progress.tutorialStage)&&progress.tutorialStage<=3?progress.tutorialStage:0,
      replayTutorial:progress.replayTutorial===true,
    };
  } catch {
    return empty;
  }
}

export function writeProgress(progress) {
  try { localStorage.setItem(key,JSON.stringify(progress)); }
  catch { /* The current game remains playable when browser storage is unavailable. */ }
}
