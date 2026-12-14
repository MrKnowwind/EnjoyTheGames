import test from "node:test";
import assert from "node:assert/strict";
import {readProgress,writeProgress} from "../games/arc-mech-duel/local-records.mjs";

test("old saves retain the peak challenge beyond the latest 100", t=>{
  const history=Array.from({length:105},(_,i)=>({when:105-i,coins:500,peak:500+i,rounds:[[1,0,0,10]]}));
  let data=JSON.stringify({version:1,history});
  const original=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:()=>data,setItem:(_,s)=>{data=s}}});
  t.after(()=>{if(original) Object.defineProperty(globalThis,"localStorage",original);else delete globalThis.localStorage;});
  const progress=readProgress([]);
  assert.deepEqual(progress.history,history.slice(0,100));
  assert.deepEqual(progress.best,history[104]);
  progress.history.unshift({...history[0],when:106});
  writeProgress(progress);
  assert.equal(JSON.parse(data).history.length,100);
  assert.deepEqual(readProgress([]).best,history[104]);
});
