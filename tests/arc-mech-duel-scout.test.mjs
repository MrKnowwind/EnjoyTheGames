import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from '../games/arc-mech-duel/engine.mjs';

function opening(seed){
  const b=setup(seed,'FOG',0,null,true,'CLEAR',false);
  const paths=new Map(), vines=[];
  b.start(0,0);
  for(let tick=0;tick<260;tick++){
    b.step(1/60,(kind,x,y,tx,ty,life,talent,value,side,art,radius,id)=>{
      if(tick<60 && kind==='WINDUP' && talent==='VINE') vines.push([id,tx,ty]);
    });
    for(const u of b.state().units){
      const a=u.mortarScout;
      if(a && !paths.has(u.id)) paths.set(u.id,Math.round(Math.atan2(a.y-u.y,a.x-u.x)*10));
    }
  }
  return {paths,vines};
}
test('fog mortars fan out and replay the same opening from the seed',()=>{
  const sample=opening(524);
  assert.equal(sample.paths.size,6);
  assert.deepEqual(sample,opening(524));
  assert.ok(new Set(sample.paths.values()).size>=4);
});
test('fog vines probe independent depths away from the fixed corners',()=>{
  const {vines}=opening(725);
  assert.equal(new Set(vines.map(v=>v[0])).size,2);
  assert.ok(new Set(vines.map(v=>v[1])).size>=2);
  assert.ok(vines.some(([,x,y])=>x>55 && y>25 && y<140));
});

test('same-type fighters do not all cast on the same frame',()=>{
  const b=setup(244,'COURTYARD',0,null,true,'CLEAR',false);
  const casts=new Map();
  b.start(0,0);
  for(let tick=0;tick<300;tick++){
    b.step(1/60,()=>{});
    for(const u of b.state().units){
      if(u.identity==='CENTAUR' && u.signature && !casts.has(u.id)) casts.set(u.id,tick);
    }
  }
  assert.equal(casts.size,3);
  assert.ok(new Set(casts.values()).size>1);
});
