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
  [53,[42,60,6]],[55,[42,61,9]],
]);
const hover = new Set([1,5,43,44,48,52,54]);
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
    if (id===50) {
      const low=[[0,52],[88,52],[88,88],[0,88]];
      const body=[[0,0],[88,0],[88,62],[0,62]];
      part(ctx,sprite,low,23,61,0,-Math.round(lift*3),swing*5);
      part(ctx,sprite,body,42,61,0,0,swing*2);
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

// Shoulder line, planted waist, horizontal recoil and vertical compression.
const attacks = new Map([
  [28,[38,69,-4,.025]], [29,[43,72,9,.04]], [30,[39,62,-5,.015]],
  [31,[39,66,-4,.025]], [32,[44,70,6,.04]], [33,[38,70,7,.035]],
  [34,[39,71,6,.035]], [35,[41,71,7,.035]], [36,[57,75,6,.04]],
  [37,[40,67,-5,.023]], [38,[37,69,-7,.039]], [39,[40,68,4,.028]],
  [40,[43,67,-4,.026]], [41,[41,70,9,.05]], [42,[38,71,-6,.035]],
  [43,[43,74,3,.10]], [46,[48,73,8,.075]], [48,[37,68,6,.064]],
  [49,[48,72,-5,.02]],
]);
const phases=[-.56,.78,1.1,.28];

function connectedStrike(sprite,id,power) {
  const [shoulder,waist,kick,compression]=attacks.get(id);
  return compose(ctx=>{
    // Sample every row through one continuous bend. No transparent waist or arm seam can open.
    for(let y=0;y<CELL;y++) {
      const weight=Math.max(0,Math.min(1,(waist-y)/(waist-shoulder)));
      const offset=Math.round(power*kick*weight*weight*(3-2*weight));
      const sourceY=Math.max(0,Math.min(CELL-1,Math.round(y+(y-waist)*power*compression*weight)));
      ctx.drawImage(sprite,0,sourceY,CELL,1,offset,y,CELL,1);
    }
  });
}

// The priest's staff runs through the old waist cut. Keep everything above the
// sash rigid, with separate cloth, boot and staff tracks below it.
function priestStride(sprite) {
  // body lift, staff-side lean, trailing cloak, left step, right step, hem sway
  const poses=[
    [0,0,-2,-3,3,0],[1,0,-2,-2,2,-1],[1,1,-1,-1,1,-1],
    [2,1,0,0,0,-2],[2,1,1,1,-1,-1],[1,0,1,2,-2,0],
    [0,0,2,3,-3,1],[1,0,2,2,-2,1],[1,1,1,1,-1,2],
    [2,1,0,0,0,1],[2,1,-1,-1,1,1],[1,0,-2,-2,2,0]
  ];
  return poses.map(([lift,lean,cloak,left,right,sway],frame)=>compose(ctx=>{
    ctx.drawImage(sprite,0,0,88,57,lean,-lift,88,57);
    // Inverse sampling keeps a continuous painted row through the belt and knees.
    const clamp=x=>Math.max(0,Math.min(1,x));
    for(let y=57-lift;y<78;y++){
      const v=clamp((y+lift-57)/19);
      const row=Math.round(y+lift*(1-v));
      const cloth=lean+Math.round(cloak*v);
      const panel=lean+Math.round(sway*v);
      const foot=Math.round(2*clamp((row-69)/6)*Math.sin(frame*Math.PI/6)**2);
      const strip=(from,to,dx,up=0)=>{
        const sy=row+up;
        if(sy<78)ctx.drawImage(sprite,from,sy,to-from,1,from+dx,y,to-from,1);
      };
      // Dark fold under the tabard bridges the two moving soles.
      strip(7,57,lean);
      if(row>=70)ctx.clearRect(23,y,34,1);
      strip(7,26,cloth);
      strip(25,42,Math.round(left*v),frame<6?foot:0);
      strip(47,57,Math.round(right*v),frame>=6?foot:0);
      strip(38,54,panel);
      strip(57,70,lean);
    }
  }));
}

export function spriteMotion(sprite,id) {
  if(id===10)return {flying:false,gait:19,walk:priestStride(sprite),strikes:null};
  const gait=id===30?13:id===36?12:hover.has(id)?23:wheels.has(id)?19:16;
  return {
    flying:hover.has(id),
    gait,
    walk:stride.map((_,i)=>walkPose(sprite,id,i)),
    strikes:attacks.has(id)?phases.map(power=>connectedStrike(sprite,id,power)):null,
  };
}
