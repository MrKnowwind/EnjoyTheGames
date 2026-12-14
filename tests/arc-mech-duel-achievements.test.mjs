import test from 'node:test';
import assert from 'node:assert/strict';
import {createAwards,settleAwards,awardsView} from '../games/arc-mech-duel/achievements.mjs';

const team=boss=>({roster:[{tier:boss?2:1}]});
const state=(round,winner,pick)=>({round,results:[[round,winner,pick,0]],hp:[.009,.01],teams:[team(false),team(true)],chips:500,stakeAll:false});

test('wins, hidden kingslayer and strict one percent boundary',()=>{
  const a=createAwards({});
  const s=state(1,0,0);
  assert.deepEqual(settleAwards(a,s,{}).sort(),['first','king','narrow']);
  assert.deepEqual(settleAwards(a,state(2,-1,0),{}),[]);
  assert.equal(a.tech,1);
  assert.ok(!settleAwards(createAwards({}),state(1,1,1),{}).includes('narrow'));
});
test('final loss, all eligible rounds and one win nine losses',()=>{
  const a=createAwards({});
  const s=state(10,1,0);
  s.results=Array.from({length:10},(_,i)=>[i+1,i?1:0,0,0]);
  s.stakeAll=true;
  assert.deepEqual(settleAwards(a,s,{all:true}).sort(),['all','last','nine']);
  assert.deepEqual(settleAwards(createAwards({}),s,{all:false}).sort(),['last','nine']);
});
test('historical wins import once and dual boss rounds accumulate',()=>{
  const record={when:1,coins:501,rounds:Array.from({length:10},(_,i)=>[i+1,1,1,1])};
  const a=createAwards({best:record,history:[record]});
  assert.equal(a.arcane,10);
  assert.ok(a.profit);
  a.arcane=49;a.duels=99;
  const s=state(1,1,1);s.teams=[team(true),team(true)];
  assert.deepEqual(settleAwards(a,s,{}).sort(),['arcane50','duels']);
});
test('early elimination and skipping an eligible round block all-in, hidden rows stay anonymous',()=>{
  const a=createAwards({});
  assert.doesNotMatch(awardsView(a),/擒王|十赌九输|击败拥有首领/);
  const s={...state(9,1,0),phase:'FINAL',stakeAll:true};
  assert.ok(!settleAwards(a,s,{all:true}).includes('all'));
  s.round=10;s.results=Array.from({length:10},(_,i)=>[i+1,1,0,0]);
  assert.ok(!settleAwards(a,s,{all:false}).includes('all'));
  assert.ok(settleAwards(a,s,{all:true}).includes('all'));
  assert.deepEqual(createAwards({awards:a}),a);
});
test('spring requires 20 rabbits, arcane support and a win in the same round',()=>{
  for(const [count,winner,pick,expected] of [[19,1,1,false],[20,1,1,true],[26,1,1,true],[20,0,0,false],[20,0,1,false],[20,-1,1,false]]) {
    const s=state(1,winner,pick);
    s.teams[1].roster.push({identity:'HORN_RABBIT',count});
    const a=createAwards({});
    assert.equal(settleAwards(a,s,{}).includes('spring'),expected);
    assert.ok(!settleAwards(a,s,{}).includes('spring'));
  }
});
test('pages cover all achievements once, with anonymous hidden rows and bounded navigation',()=>{
  const pages=Array.from({length:4},(_,page)=>awardsView(createAwards({}),page));
  assert.deepEqual(pages.map(html=>html.match(/<article /g)?.length),[4,4,4,3]);
  assert.match(pages[0],/aria-label="上一页" disabled/);
  assert.match(pages[3],/aria-label="下一页" disabled/);
  assert.match(pages[3],/春天是繁殖的季节/);
  assert.doesNotMatch(pages[3],/擒王|十赌九输/);
  assert.equal(new Set(pages.flatMap(html=>Array.from(html.matchAll(/data-award="normal".*?<b>(.*?)<\/b>/g),m=>m[1]))).size,12);
});
