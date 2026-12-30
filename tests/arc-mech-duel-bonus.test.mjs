import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from '../games/arc-mech-duel/engine.mjs';

test('only successful uses boost this round’s win return, independently of the winning side',()=>{
  for(const side of [0,1]){
    const b=setup(1,'COURTYARD',0,['LIFE_MIST','LIFE_MIST','SPOTLIGHT'],true,'CLEAR',false);
    b.start(side,0);
    assert.ok(b.useItem(0));
    assert.equal(b.state().itemUses,1);
    assert.equal(b.useItem(0),false);
    assert.ok(b.useItem(1));
    assert.equal(b.state().itemUses,2);
    for(let i=0;i<100 && b.state().phase==='FIGHT';i++)
      for(let j=0;j<60;j++) b.step(1/60,()=>{});
    const s=b.state();
    assert.ok(s.winner>=0);
    assert.equal(s.returned,s.winner===side?120:0);
    assert.equal(s.chips,450+s.returned);
    b.advance();
    assert.equal(b.state().itemUses,0);
  }
});
