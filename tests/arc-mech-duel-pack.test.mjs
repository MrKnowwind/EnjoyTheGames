import test from "node:test";
import assert from "node:assert/strict";
import {setup} from "../games/arc-mech-duel/engine.mjs";

test("regular reinforcements have distinct portraits and wolves share one leader",()=>{
  const catalog=setup(1).catalog();
  for(const [side,names] of [["制造站","飞轮手"],["树精","狼群"]].entries()){
    const army=catalog[side];
    assert.equal(new Set(army.map(u=>u.art)).size,army.length);
    for(const name of names)assert.ok(army.some(u=>u.name===name&&u.tier===0));
  }
  let packs=0;
  for(let seed=1;seed<=200;seed++){
    const {teams,units}=setup(seed).state();
    const team=teams[1],pack=team.roster.find(u=>u.identity==="ALPHA");
    if(!pack)continue;
    packs++;
    assert.equal(pack.cost,38);
    assert.equal(pack.followCost,18);
    assert.equal(units.filter(u=>u.identity==="ALPHA").length,1);
    assert.equal(units.filter(u=>u.identity==="WOLF").length,pack.count-1);
    assert.equal(team.cost,team.roster.reduce((sum,u)=>sum+u.cost+(u.count-1)*(u.followCost??u.cost),0));
    assert.ok(team.cost<=team.budget);
  }
  assert.ok(packs>0);
});
