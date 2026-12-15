// Each row is a 7-bit pixel mask. Tooltips and battlefield badges share the same art.
export const badges = {
  过载:['overdrive','#ffbe53',[6,12,24,62,12,24,16]],
  二阶段:['secondForm','#ffdd89',[0,54,54,54,54,54,0]],
  狂暴:['enraged','#ff6963',[65,99,119,62,42,28,20]],
  光刃共振:['laserBoost','#78faff',[18,9,69,37,69,9,18]],
  疾驰:['sprinting','#aaf6a5',[0,62,12,120,16,96,0]],
  隐身:['hidden','#cbbcff',[1,30,37,73,82,60,64]],
  护盾:['shield','#85dfff',[62,127,107,107,62,28,8]],
  挡伤护盾:['blockCharges','#fff6b8',[8,28,62,0,62,0,62]],
  补给强化:['supplyBuff','#8dffac',[28,20,119,65,119,20,28]],
  燃烧:['burning','#ff9553',[8,12,30,55,119,107,54]],
  中毒:['poisoned','#b8ef76',[62,127,73,127,62,42,0]],
  减速:['slowed','#a8ebff',[8,42,28,127,28,42,8]],
  沉默:['silenced','#e5afff',[0,18,53,114,53,18,0]],
  禁锢:['rooted','#edbc82',[28,34,34,127,119,119,62]],
  眩晕:['stunned','#ffe084',[8,8,127,62,28,54,34]],
  击飞:['knockedUp','#ffc3ef',[8,28,62,107,8,8,8]],
};
const images=new Map();
export function badgeImage(name) {
  if(!images.has(name)){
    const [,color,rows]=badges[name];
    const image=document.createElement('canvas');
    image.width=image.height=9;
    const ctx=image.getContext('2d');
    ctx.fillStyle='#171326ed';
    ctx.fillRect(1,0,7,9);
    ctx.fillRect(0,1,9,7);
    rows.forEach((mask,y)=>{
      ctx.fillStyle=y<2?'#fff9e8':color;
      for(let i=0;i<7;i++) if(mask & (64>>i)) ctx.fillRect(i+1,y+1,1,1);
    });
    images.set(name,image);
  }
  return images.get(name);
}
const names=Object.keys(badges);
const active=(unit,name)=>name==='二阶段'?unit.form===2:unit[badges[name][0]]>0;
export function paintBadges(ctx,unit,x,y){
  let count=0;
  for(const name of names) if(active(unit,name)) count++;
  if(!count) return;
  const columns=Math.min(4,count);
  const center=Math.max(columns*5,Math.min(320-columns*5,x));
  let index=0;
  for(const name of names){
    if(!active(unit,name)) continue;
    const col=index%columns, row=Math.floor(index/columns);
    const width=Math.min(columns,count-row*columns);
    ctx.drawImage(badgeImage(name),Math.round(center+(col-(width-1)/2)*10-4.5),Math.round(y-5-row*10));
    index++;
  }
}
