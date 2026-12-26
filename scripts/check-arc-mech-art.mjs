// Inspect the shipped pixels. Keep the private atlas builder and its dependencies outside games/.
import {createRequire} from 'node:module';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';

const art=resolve(process.argv[2]||'../native-games-web/art/duel120');
const output=join(tmpdir(),'arc-mech-review');
const game=fileURLToPath(new URL('../games/arc-mech-duel/',import.meta.url));
const sharp=createRequire(join(art,'atlas.mjs'))('sharp');
const clips=JSON.parse((await readFile(join(art,'clips.json'),'utf8')).replace(/^\uFEFF/,''));
const runtime=await readFile(join(game,'six.mjs'),'utf8');
const {data,info}=await sharp(join(game,'assets/six-motion.webp')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
const width=144,height=128,cols=16;
assert.equal(info.width,width*cols);
assert.equal(info.height%height,0);
await mkdir(output,{recursive:true});
const report=[];
const solidActors=new Set(['sunCast','sunRise','sunSeal','axeChop','axeRush','axeRam','moon','verdict','judgeCut','judgeVault','oath']);
// Body-only clips. Separate particles and blade trails may intentionally float.
function checkSilhouette(frame,label){
  const pixels=new Set();
  for(let p=3;p<frame.length;p+=4)if(frame[p])pixels.add((p-3)/4);
  const queue=[pixels.values().next().value];
  pixels.delete(queue[0]);
  for(const pos of queue){
    for(const dy of [-width,0,width])for(const dx of [-1,0,1]){
      const x=pos%width+dx;
      if(x>=0&&x<width&&pixels.delete(pos+dy+dx))queue.push(pos+dy+dx);
    }
  }
  assert.equal(pixels.size,0,label+' detached pixels');
}
// Only strips authored with continuous ground contact. Airborne strides have other baselines.
const planted=new Set(['roll','stride','cut1','cut2','cut3','thrust','sunCast']);
let next=0;
for(const [name,[start,count]] of Object.entries(clips)){
  assert.ok(/^\w+$/.test(name)&&Number.isInteger(count)&&count>0,name);
  assert.equal(start,next,name+' offset');
  assert.ok(runtime.includes(name+':['+start+','+count+']'),name+' runtime mismatch');
  assert.ok(start+count<=cols*info.height/height,name+' bounds');
  next+=count;
  const columns=Math.min(count,6), w=columns*width,h=height*Math.ceil(count/columns);
  const proof=Buffer.alloc(w*h*4);
  let first,last,low=Infinity,high=0,peak=0,at=0;
  const same=[],edges=[];
  for(let i=0;i<count;i++){
    const frame=Buffer.alloc(width*height*4);
    const x=(start+i)%cols*width,y=Math.floor((start+i)/cols)*height;
    let bottom=-1,delta=0,edge=false;
    for(let row=0;row<height;row++){
      const src=((y+row)*info.width+x)*4;
      data.copy(frame,row*width*4,src,src+width*4);
      data.copy(proof,((Math.floor(i/columns)*height+row)*w+i%columns*width)*4,src,src+width*4);
      for(let j=0;j<width;j++){
        const p=(row*width+j)*4;
        if(frame[p+3]){
          bottom=row;
          if(!row||!j||row===height-1||j===width-1)edge=true;
        }
        if(last&&last.readUInt32LE(p)!==frame.readUInt32LE(p))delta++;
      }
    }
    assert.ok(bottom>=0,name+' empty '+i);
    if(solidActors.has(name)){
      checkSilhouette(frame,name+' '+i);
      if(!i)first=frame;
      // These poses move the sleeve before the skirt. A cuff patch once replaced the folds.
      if(name.startsWith('sun')&&(i===1||i===count-2)){
        for(let y=59;y<67;y++){
          const p=((y+23)*width+51+26)*4;
          assert.ok(frame.subarray(p,p+24).equals(first.subarray(p,p+24)),name+' skirt changed at '+i);
        }
      }
      if(i===count-1)assert.ok(frame.equals(first),name+' failed to return to ready pose');
    }
    if(last&&!delta)same.push(i);
    if(edge)edges.push(i);
    if(delta>peak){peak=delta;at=i}
    low=Math.min(low,bottom);high=Math.max(high,bottom);
    last=frame;
  }
  assert.ok(count===1||peak>0,name+' has no animation');
  if(planted.has(name))assert.deepEqual([low,high],[100,100],name+' ground contact');
  report.push({name,count,bottom:[low,high],same,edges,largestChangeAt:at,changedPixels:peak});
  await sharp(proof,{raw:{width:w,height:h,channels:4}}).flatten({background:'#24324a'})
    .resize(w*2,h*2,{kernel:'nearest'}).png().toFile(join(output,name+'.png'));
}
assert.equal(Math.ceil(next/cols)*height,info.height,'unused atlas rows');
await writeFile(join(output,'report.json'),JSON.stringify(report,null,2));
console.log(next,'frames in',report.length,'clips',output);
for(const row of report)if(row.edges.length||row.same.length)console.warn(row.name,'edge',row.edges,'held',row.same);
