import assert from "node:assert/strict";
import test from "node:test";
import {makeGameAudio} from "../games/arc-mech-duel/game-audio.mjs";

test("a map change retires the old track and retries a failed load on the next gesture", async t => {
  const started=[], stopped=[];
  const param=()=>({value:0,setTargetAtTime(){},cancelScheduledValues(){}});
  class AudioContext {
    state="running";
    currentTime=0;
    createDynamicsCompressor() {
      return {threshold:param(),knee:param(),ratio:param(),connect(){}};
    }
    createGain() { return {gain:param(),connect(node){return node;},disconnect(){}}; }
    createBufferSource() {
      return {
        connect(node){return node;}, disconnect(){},
        start(){started.push(this.buffer);}, stop(){stopped.push(this.buffer);},
      };
    }
    decodeAudioData(buffer) { return Promise.resolve(buffer); }
  }
  t.mock.method(globalThis,"fetch",async url=>{
    const theme=url.pathname.split("/").at(-1);
    requests.push(theme);
    if (theme==="music-ruins.mp3" && attempts++===0) return {ok:false};
    return {ok:true,arrayBuffer:async()=>theme};
  });
  let attempts=0; const requests=[];
  globalThis.window={AudioContext};
  t.after(()=>delete globalThis.window);
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  const audio=makeGameAudio();
  assert.ok(audio.homeReady instanceof Promise);
  await audio.homeReady;
  await flush();
  assert.equal(new Set(requests).size,5);
  assert.deepEqual(started,[]);
  audio.setTheme("FOG");
  audio.unlock();
  await flush();
  assert.deepEqual(started,["music-fog.mp3"]);
  audio.setTheme("RUINS");
  await flush();
  assert.equal(requests.filter(name=>name==="music-fog.mp3").length,1);
  assert.deepEqual(stopped,["music-fog.mp3"]);
  audio.unlock();
  await flush();
  assert.deepEqual(started,["music-fog.mp3","music-ruins.mp3"]);
});
