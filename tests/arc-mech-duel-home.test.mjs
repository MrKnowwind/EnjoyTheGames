import test from "node:test";
import assert from "node:assert/strict";
import {setup} from "../games/arc-mech-duel/engine.mjs";

test("wheel charges the full price once and credits each rolled reward",()=>{
  const duel=setup(7,"FOG",100);
  assert.equal(duel.wheelWeights.reduce((a,b)=>a+b),1000);
  assert.equal(duel.wheelWeights[6],5);
  assert.deepEqual(duel.spin(9),[]);
  for(const n of [10,1]){
    const before=duel.state();
    const prizes=duel.spin(n);
    assert.equal(prizes.length,n);
    let seals=before.seals-(n===10?90:10);
    for(const prize of prizes){
      assert.ok([0,1,2,3,4,5,6].includes(prize.slot));
      seals+=[0,5,0,15,0,10,666][prize.slot];
      assert.equal(prize.items.length,[1,0,0,0,3,0,0][prize.slot]);
    }
    assert.equal(duel.state().seals,seals);
    assert.deepEqual(duel.state().items,before.items.concat(prizes.flatMap(p=>p.items)));
  }
  const poor=setup(5,"FOG",89);
  assert.deepEqual(poor.spin(10),[]);
  assert.equal(poor.state().seals,89);
});

test("both catalogs include bosses, reserve units and shared mercenaries with base stats",()=>{
  const book=setup(5).catalog();
  assert.equal(book.length,2);
  for(const list of book){
    assert.equal(list.filter(u=>u.tier===2).length,5);
    assert.ok(list.some(u=>u.art>=26));
    assert.ok(list.some(u=>u.name==="界隙佣兵"));
    assert.ok(list.every(u=>u.maxHp>0 && u.cost>0 && Number.isFinite(u.attack)));
    assert.equal(new Set(list.map(u=>u.name)).size,list.length);
  }
});

test("only the team short of bosses gets additional deployable cost",()=>{
  let checked=0;
  for(let i=1;i<=120;i++){
    const d=setup(i);
    for(let r=0;r<4;r++){
      const {teams}=d.state();
      const bosses=teams.map(t=>t.roster.reduce((n,u)=>n+(u.tier===2?u.count:0),0));
      for(const [side,t] of teams.entries()){
        const short=bosses[side]<bosses[1-side];
        assert.equal(t.reinforcementCost>0,short);
        assert.ok(t.cost<=t.budget && t.roster.length<=3);
        if(short)checked++;
      }
      if(checked>=6)return;
      d.start(0,0);
      for(let j=0;j<1200;j++){d.step(1/15,()=>{});if(j%60===0&&d.state().phase!=="FIGHT")break}
      d.advance();
    }
  }
  assert.fail("no uneven matches");
});
