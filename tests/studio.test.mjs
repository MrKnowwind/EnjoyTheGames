import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition} from '../games/relic-scruboria/engine.mjs';
import {pose} from '../games/posepoppia/engine.mjs';
import {route} from '../games/aqua-routevella/engine.mjs';
import {access} from 'node:fs/promises';
import {mount as relic} from '../games/relic-scruboria/engine.mjs';
import {mount as aqua} from '../games/aqua-routevella/engine.mjs';
import {mount as puppet} from '../games/posepoppia/engine.mjs';

test('Each compiled game exposes its native view entry point',()=>{
  for(const start of [relic,aqua,puppet])assert.equal(typeof start,'function');
});

test('All three game entries have runtime and artwork',async()=>{
  for(const id of ['posepoppia','aqua-routevella','relic-scruboria'])
    for(const file of ['index.html','game.mjs','title.webp','cover.webp'])
      await access(new URL('../games/'+id+'/'+file,import.meta.url));
});
test('All sites can be uncovered, brushed and assembled',()=>{
  for(let site=0;site<16;site++){
    const e=expedition(site);
    for(let stage=0;stage<2;stage++){
      for(let y=110;y<625 && e.stage()===stage;y+=18)
        for(let x=0;x<400 && e.stage()===stage;x+=12)e.stroke(x,y);
      assert.equal(e.stage(),stage+1);
    }
    for(const i of e.tray){
      const p=e.parts[i];
      assert.equal(e.place(i,0,0),false);
      assert.ok(e.place(i,p.x,p.y));
    }
    assert.equal(e.stage(),3);
  }
});
test('Water can follow the generated solution',()=>{
  for(let seed=1;seed<=100;seed++){
    const b=route(seed);
    b.solution.forEach((mask,i)=>{
      for(let n=0;mask && b.cells[i]!==mask && n<3;n++)b.turn(i);
    });
    assert.equal(b.path().at(-1),b.target);
  }
});
test('All six puppets have artwork and use a shared pose rig',async()=>{
  for(let i=0;i<6;i++){
    for(const key of ['head','coat'])await access(new URL('../games/posepoppia/'+key+i+'.webp',import.meta.url));
    const p=pose(false),goal=pose(true);
    p.drag(0,80,10);
    assert.equal(p.points().length,13);
    p.angles.set(goal.angles);
    assert.equal(p.score(goal.angles),100);
  }
});
