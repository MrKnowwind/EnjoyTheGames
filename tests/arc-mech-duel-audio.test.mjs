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

test("without workers the first click synthesizes only the requested sound and reuses it", t => {
  const buffers=[];
  const node=()=>({gain:{setTargetAtTime(){},value:0},connect(next){return next;},disconnect(){}});
  class AudioContext {
    state="running";
    currentTime=0;
    createDynamicsCompressor(){return {...node(),threshold:{},knee:{},ratio:{}};}
    createGain(){return node();}
    createBufferSource(){return {...node(),start(){}};}
    createBuffer(channels,length,rate){
      const pcm=new Float32Array(length);
      buffers.push({channels,rate,pcm});
      return {getChannelData:()=>pcm};
    }
  }
  t.mock.method(globalThis,"fetch",async()=>({ok:false}));
  globalThis.window={AudioContext};
  t.after(()=>delete globalThis.window);
  const audio=makeGameAudio();
  audio.unlock();
  audio.play("ui");
  audio.play("ui");
  assert.equal(buffers.length,1);
  assert.equal(buffers[0].channels,1);
  assert.equal(buffers[0].rate,48000);
  assert.ok(buffers[0].pcm.some(value=>value!==0));
});
