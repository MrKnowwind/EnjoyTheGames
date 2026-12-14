const key='arc-mech-duel:progress';
const version=1;
const whole=value=>Number.isSafeInteger(value)&&value>=0;

const validRecord=entry=>entry && whole(entry.when) && entry.when<=8640000000000000 &&
  whole(entry.coins) && whole(entry.peak) && Array.isArray(entry.rounds) &&
  entry.rounds.length>0 && entry.rounds.length<=10 && entry.rounds.every(round=>
    Array.isArray(round) && round.length===4 && round.every(Number.isSafeInteger));

function trimHistory(progress) {
  for (const record of progress.history) {
    if (!progress.best || record.peak>progress.best.peak) progress.best=record;
  }
  if (progress.history.length>100) progress.history.length=100;
}

export function readProgress(itemNames) {
  const empty={version,seals:0,items:[],history:[],tutorialStage:0,replayTutorial:false};
  try {
    const progress=JSON.parse(localStorage.getItem(key));
    if (progress?.version!==version) return empty;
    const result={
      version,awards:progress.awards,
      seals:whole(progress.seals)&&progress.seals<=2147483647?progress.seals:0,
      items:Array.isArray(progress.items)?progress.items.filter(item=>itemNames.includes(item)):[],
      history:Array.isArray(progress.history)?progress.history.filter(validRecord):[],
      best:validRecord(progress.best)?progress.best:null,
      tutorialStage:whole(progress.tutorialStage)&&progress.tutorialStage<=3?progress.tutorialStage:0,
      replayTutorial:progress.replayTutorial===true,
    };
    const oversized=result.history.length>100;
    trimHistory(result);
    if (oversized) writeProgress(result);
    return result;
  } catch {
    return empty;
  }
}

export function writeProgress(progress) {
  trimHistory(progress);
  try { localStorage.setItem(key,JSON.stringify(progress)); }
  catch { /* The current game remains playable when browser storage is unavailable. */ }
}
