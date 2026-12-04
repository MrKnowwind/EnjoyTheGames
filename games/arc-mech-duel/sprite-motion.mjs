const CELL = 88;
const full = [[0,0],[CELL,0],[CELL,CELL],[0,CELL]];
const radians = angle => angle * Math.PI / 180;
const frame = () => Object.assign(document.createElement('canvas'), {width:CELL,height:CELL});

function part(ctx, sprite, outline, x, y, dx, dy, angle=0) {
  ctx.save();
  ctx.translate(x+dx,y+dy);
  ctx.rotate(radians(angle));
  ctx.beginPath();
  for (const [i,[px,py]] of outline.entries()) {
    if (i===0) ctx.moveTo(px-x,py-y);
    else ctx.lineTo(px-x,py-y);
  }
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(sprite,-x,-y);
  ctx.restore();
}

function compose(draw) {
  const canvas=frame();
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  draw(ctx);
  return canvas;
}

// The anchors follow the hips and the visible boot separation in each ready sprite.
const bipeds = new Map([
  [0,[43,61,7]],[2,[38,51,8]],[4,[44,57,6]],[6,[41,61,5]],[7,[44,62,5]],
  [12,[43,55,8]],[13,[42,59,7]],[15,[40,55,8]],[16,[43,55,9]],[17,[41,58,7]],
  [18,[43,57,6]],[19,[43,59,6]],[23,[44,61,8]],[24,[42,62,5]],[25,[45,59,8]],
  [26,[45,59,7]],[27,[43,62,6]],[29,[42,53,8]],[30,[41,48,8]],[31,[44,56,7]],
  [37,[40,58,7]],[38,[38,59,6]],[39,[46,58,7]],[40,[42,59,7]],[41,[34,57,8]],[42,[40,60,6]],
]);
const hover = new Set([1,5,43,44,48]);
const wheels = new Set([3,14,28]);
const stride = [-1,-.66,0,.66,1,.66,0,-.66];

function walkPose(sprite,id,index) {
  const swing=stride[index], lift=Math.abs(Math.sin(index*Math.PI/4));
  const passing=index<4?1:-1;
  return compose(ctx => {
    if (hover.has(id)) {
      part(ctx,sprite,full,42,48,0,-2-Math.round(lift*2),swing*2);
      return;
    }
    if (wheels.has(id)) {
      part(ctx,sprite,full,42,72,0,-Math.round(lift),swing);
      if(id===28) for(const [x,y,c] of [[18,65,'#754331'],[35,68,'#ac683b'],[63,64,'#6d4938']]) {
        const a=index*Math.PI/4;
        ctx.fillStyle=c;
        ctx.fillRect(x+Math.round(Math.cos(a)*4),y+Math.round(Math.sin(a)*5),2,3);
      }
      return;
    }
    if (id===20 || id===36 || id===45 || id===46) {
      const dog=id!==20;
      const hip=dog?66:58, split=dog?40:43, dip=Math.round(lift*2);
      const torso=[[0,0],[88,0],[88,hip+(dog?2:5)],[split,hip+1],[0,hip+4]];
      for (const d of [-1,1]) {
        const outer=d<0?0:88;
        const leg=[[outer,hip],[split,hip],[split,88],[outer,88]];
        part(ctx,sprite,leg,split+d*(dog?13:14),hip,d,-dip-Math.round(lift*(d===passing?3:0)),swing*d*(dog?11:8));
      }
      part(ctx,sprite,torso,split,hip,0,-dip+Math.sign(swing),swing*2);
      return;
    }
    const body=bipeds.get(id);
    if (!body) {
      // Robed silhouettes have no exposed knees to separate. Let the hem follow the upper body with a short delay.
      const top=[[0,0],[88,0],[88,65],[0,65]];
      const hem=[[0,61],[88,61],[88,88],[0,88]];
      part(ctx,sprite,hem,42,62,Math.round(swing*1.5),-Math.round(lift*(passing>0?1:0)),-swing*3);
      part(ctx,sprite,top,42,60,Math.round(swing),-Math.round(lift*2),swing*2);
      return;
    }
    const [split,hip,arc]=body;
    const sniper=id===30;
    const bob=Math.round(lift*(sniper?1:2));
    const torso=[[0,0],[88,0],[88,hip+(sniper?1:5)],[split,hip+3],[0,hip+(sniper?1:5)]];
    for(const d of [-1,1]) {
      const outer=d<0?0:88;
      const leg=[[outer,hip-1],[split,hip-1],[split+d*(sniper?-1:2),88],[outer,88]];
      // Keep the rifle level while the legs pivot around the waist. The long boots get a restrained stride.
      const liftFoot=Math.round(lift*(d===passing?(sniper?2:3):0));
      const pivot=split+d*(sniper?4:7);
      part(ctx,sprite,leg,pivot,hip,0,-liftFoot-bob,arc*swing*(d+(sniper?.22:0)));
    }
    part(ctx,sprite,torso,split,hip,Math.round(swing*(sniper?.8:1)), -bob, sniper?0:swing*1.8);
  });
}

// Weapon-facing masks, grip pivots and follow-through for the nine specialist sprites.
const strikes = [
  {pivot:[52,47],edge:[[48,27],[88,27],[88,59],[53,59],[47,48]],travel:3,twist:4,body:1}, // blast port
  {pivot:[31,46],edge:[[7,47],[25,40],[39,41],[45,56],[41,71],[14,73],[6,62]],travel:10,twist:-34,body:4}, // saw arm
  null, // sniper has a planted, two-handed firing pose
  {pivot:[53,45],edge:[[49,42],[71,38],[77,57],[64,66],[51,61]],travel:7,twist:-16,body:2}, // handler's tool
  {pivot:[49,46],edge:[[48,38],[49,10],[77,9],[81,45],[73,58],[59,66],[43,66],[47,56]],travel:3,twist:16,body:2}, // binding staff
  {pivot:[53,44],edge:[[54,34],[55,8],[83,8],[83,38],[65,68],[50,77],[45,66]],travel:2,twist:19,body:2}, // lightning staff
  {pivot:[42,43],edge:[[43,32],[58,28],[72,35],[74,52],[60,59],[37,53]],travel:4,twist:-13,body:2}, // held star
  {pivot:[50,42],edge:[[45,32],[61,31],[67,58],[51,65],[46,53]],travel:5,twist:-23,body:2}, // blessing gesture
  {pivot:[48,58],edge:[[45,47],[81,47],[88,63],[70,68],[49,66]],travel:3,twist:9,body:2}, // hound jaw
];

function sniperPose(sprite,index) {
  const legs=[[0,47],[88,47],[88,88],[0,88]];
  const torso=[[0,0],[88,0],[88,46],[48,50],[32,51],[0,50]];
  const [x,y,angle]=[[1,2,0],[-4,1,-4],[-1,2,0],[0,1,0]][index];
  return compose(ctx=>{
    part(ctx,sprite,legs,42,49,0,0);
    part(ctx,sprite,torso,31,47,x,y,angle);
  });
}

function strikePose(sprite,id,power) {
  const {pivot:[x,y],edge,travel,twist,body}=strikes[id-28];
  const advance=Math.round(body*power);
  return compose(ctx => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0,0,CELL,CELL);
    for (const [i,[px,py]] of edge.entries()) {
      if(i===0) ctx.moveTo(px+advance,py);
      else ctx.lineTo(px+advance,py);
    }
    ctx.closePath();
    ctx.clip('evenodd');
    ctx.drawImage(sprite,advance,0);
    ctx.restore();
    part(ctx,sprite,edge,x,y,advance+Math.round(travel*power),-Math.round(Math.abs(power)),twist*power);
  });
}

export function measureSprite(sprite) {
  const pixels=sprite.getContext('2d').getImageData(0,0,CELL,CELL).data;
  const box={left:CELL,right:0,top:CELL,bottom:0};
  for(let y=0;y<CELL;y++) for(let x=0;x<CELL;x++) {
    if(pixels[(y*CELL+x)*4+3]<64) continue;
    box.left=Math.min(box.left,x);
    box.right=Math.max(box.right,x);
    box.top=Math.min(box.top,y);
    box.bottom=Math.max(box.bottom,y);
  }
  return box;
}

export function spriteMotion(sprite,id) {
  const specialist=id>=28 && id<37;
  const replacement=id>=37 && id<=48;
  const gait=id===30?13:id===36?12:hover.has(id)?23:wheels.has(id)?19:16;
  return {
    flying:hover.has(id),
    gait,
    walk:stride.map((_,i)=>walkPose(sprite,id,i)),
    strikes:specialist?[-.34,.55,1,.38].map((power,index)=>id===30?sniperPose(sprite,index):strikePose(sprite,id,power))
      :replacement?[-.45,.85,1,.3].map(power=>compose(ctx=>{
        const ranged=id<=40||id===42;
        part(ctx,sprite,full,41,73,Math.round(power*(ranged?-3:5)),
          Math.round(power*(id===44?-3:1)),power*(ranged?-4:id===41?17:9));
      })):null,
  };
}
