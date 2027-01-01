import {tether, halo, orbit, facets} from './visuals.mjs?v=1.2.4';
const PI = Math.PI;
const TAU = 2*PI;
const clamp = value => Math.min(1,Math.max(0,value));
const ice='#b8edff', cyan='#73e2ee', amber='#ffc579', gold='#ebbc75', cream='#fff1c9';

export function makeWardEffects(ctx, reduced) {
  function stroke(color,width=1) {
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke();
  }

  function ellipse(x,y,rx,ry,color,width=1,start=0,end=TAU,tilt=0) {
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,tilt,start,end);
    stroke(color,width);
  }

  function polygon(points,fill,edge,width=1) {
    ctx.beginPath();
    for (const [i,[x,y]] of points.entries()) {
      if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle=fill; ctx.fill(); }
    if (edge) stroke(edge,width);
  }

  function line(x,y,tx,ty,color,width=1) {
    ctx.beginPath();
    ctx.moveTo(x,y); ctx.lineTo(tx,ty);
    stroke(color,width);
  }

  function diamond(x,y,w,h,color,edge) {
    polygon([[x,y-h],[x+w,y],[x,y+h],[x-w,y]],color,edge);
  }

  function hex(x,y,r,ry=r*Math.sqrt(3)/2) {
    return [[x-r,y],[x-r*.5,y-ry],[x+r*.5,y-ry],[x+r,y],[x+r*.5,y+ry],[x-r*.5,y+ry]];
  }

  function bands(x,y,rx,back,time,kind,color) {
    const warm=kind==='salvo', rune=kind==='blessing';
    const tilt=rune?.13:0;
    const start=back?PI:0;
    const ry=rx*.35;
    const head=.4+.27*Math.sin(time*3);
    ellipse(x,y,rx,ry,back?color+'91':color+'d0',warm?1.8:1.45,start+.08,start+PI-.08,tilt);
    if (!back) {
      ellipse(x,y+3,rx*.90,ry*.80,color+'82',1,.26,2.84,tilt);
      if (rune) {
        for(let i=0;i<3;i++) {
          const a=head+.46+i*.70;
          const px=x+Math.cos(a)*rx;
          const py=y+Math.sin(a)*ry+Math.cos(a)*rx*tilt;
          diamond(px,py,1.15,2,cream);
        }
      } else {
        for(const d of [-1,1]) {
          const px=x+d*rx;
          polygon([[px-d*4,y-3],[px+d*2,y-2],[px+d*3,y+1],[px-d*1,y+3],[px-d*4,y+1]],
            warm?'#9d513e':'#17465c',color,.75);
          line(px-d*2,y,px+d*1,y,color,1.2);
        }
        ellipse(x,y,rx,ry,warm?cream:'#dafcff',1.5,head,head+.43,tilt);
      }
    }
  }

  function flankPlates(x,y,rx,ry,facing,time) {
    // Cover troops carry a forward plate. The shield infantry has paired fins.
    for(const d of [-1,1]) {
      if(facing && d!==facing) continue;
      const px=x+d*rx, h=ry*(facing?.77:.56);
      const edge=facing?amber:cyan;
      polygon([[px-d*4,y-h],[px+d*2,y-h*.62],[px+d*2,y+h*.58],
        [px-d*3,y+h],[px-d*5,y+h*.55],[px-d*5,y-h*.73]],'#19466780',edge,1.1);
      line(px-d*3,y-h*.43,px-d*3,y+h*.43,'#9dfaef9e',1);
      const py=y+h*.47*Math.sin(time*3);
      line(px-d*2,py,px+d,py,cream,1.6);
      if(facing) for(const offset of [-3,3]) {
        line(px-6*d,y+offset-2,px-3*d,y+offset,amber);
        line(px-6*d,y+offset+2,px-3*d,y+offset,amber);
      }
    }
  }

  function wings(x,cy,rx,ry,time,holy) {
    const tone=holy?'#ffce71':'#cbb5ff';
    const lift=Math.sin(time*2.8)*1.6;
    for(const d of [-1,1]) {
      for(let i=0;i<3;i++) {
        const px=x+d*(rx-3-i*.6),py=cy+i*3;
        const tip=px+d*(7-i*1.3),top=py-ry*.62+lift;
        polygon([[px-d*3,py+4],[px,py-3],[tip,top],[tip-d,py-2]],
          holy?'#bc6a335e':'#64499d66',tone,.84);
      }
    }
    if(holy) {
      ellipse(x,cy-ry,rx*.62,2.6,cream,1.1);
      diamond(x,cy-ry+2,2,4,gold,cream);
    }
  }

  function petals(x,cy,rx,ry,back,time) {
    for(let i=0;i<5;i++) {
      const a=i*TAU/5+time*1.2;
      if((Math.sin(a)<0)!==back) continue;
      const px=x+Math.cos(a)*rx, py=cy+Math.sin(a)*ry*.49+Math.sin(a*2)*2;
      ctx.save();ctx.translate(px,py);ctx.rotate(.55*Math.cos(a));
      polygon([[0,4],[-3,0],[-2,-3],[0,-2],[2,-3],[3,0]],'#a734679c','#ffb3d4',.85);
      line(0,3,0,0,'#ffebdd');
      ctx.restore();
    }
    const a=back?PI:0;
    ellipse(x,cy,rx,ry*.49,'#ff9ec285',.9,a,a+PI);
  }

  function grid(x,cy,rx,ry,back,time) {
    const rim=hex(x,cy,rx,ry);
    if (back) {
      polygon(rim,'#235c751f','#3f94b168',1.35);
      return;
    }
    polygon(rim,null,'#61cdeabe',1.45);
    ctx.save();
    ctx.clip();
    const r=Math.max(4,rx*.27), half=r*.866;
    for(let col=-2;col<=2;col++) for(let row=-2;row<=2;row++) {
      const px=x+col*r*1.5;
      const py=cy+(2*row+(col%2?1:0))*half;
      const shine=col+row===Math.floor(2.9*Math.sin(time*2));
      polygon(hex(px,py,r,half),shine?'#9cf6ef1e':null,shine?'#92eafa85':'#6bc4d954',.7);
    }
    ctx.restore();
    line(x-rx*.43,cy-ry,x-rx*.10,cy-ry,'#defdff',1.55);
    line(x+rx*.23,cy+ry,x+rx*.46,cy+ry,'#defdffc9',1.15);
  }

  function frostWard(x,cy,rx,ry,back,time) {
    ctx.translate(x,cy);
    const crown=[0,-ry], tip=[0,ry];
    for (const d of [-1,1]) {
      const shoulder=[d*rx*.82,-ry*.63], rim=[d*rx,ry*.14];
      const base=[d*rx*.65,ry*.73];
      if (back) {
        polygon([crown,shoulder,rim,base,tip],'#60ceff28','#77c9ffb0',1);
        polygon([crown,shoulder,[d*rx*.57,-ry*.5]],'#cdfaff7a');
        continue;
      }
      const peak=[d*rx*.94,-ry*.51], inner=[d*rx*.76,ry*.19];
      polygon([peak,[d*rx*1.08,ry*.08],base,tip,inner],'#397bce8c',ice,.9);
      polygon([peak,rim,inner],'#83f3ffbf');
      polygon([inner,base,tip],'#a3eaff82');
      line(...peak,...inner,'#f2ffff',1);
      const shimmer=(time*.65+(d+1)*.25)%1;
      const py=ry*(.6-shimmer*1.35);
      const glow=Math.sin(PI*shimmer);
      diamond(d*(rx+1),py,1.35*glow,3*glow,'#efffff');
    }
    diamond(0,-ry,2.2,3.3,'#7ddaff','#eaffff');
    diamond(0,ry*.87,2.5,3.4,'#dfffff','#549fd6');
  }

  function roundWard(x,cy,rx,ry,back,time) {
    const light="#dfb7fb";
    if (back) {
      const glass=ctx.createRadialGradient(x-rx*.26,cy-ry*.32,1,x,cy,rx*1.16);
      glass.addColorStop(0,light+'05');
      glass.addColorStop(.70,light+'19');
      glass.addColorStop(1,light+'6e');
      ctx.beginPath(); ctx.ellipse(x,cy,rx,ry,0,0,TAU);
      ctx.fillStyle=glass; ctx.fill();
    } else {
      ellipse(x,cy,rx,ry,light+'ae',1.2,0,TAU);
      ellipse(x,cy,rx*.85,ry*.85,'#fff3ffd5',1.35,3.50,4.46);
      ellipse(x,cy,rx*.84,ry*.84,light+'a5',.8,.45,1.08);
      const a=.36+time%1*.53;
      diamond(x+Math.cos(a)*rx,cy+Math.sin(a)*ry,.8,1.7,"#f9deff");
    }
  }

  function sanctuary(x,cy,rx,ry,back,time) {
    const arch=[[x-rx,cy+ry*.58],[x-rx,cy-ry*.12],[x-rx*.68,cy-ry*.65],[x,cy-ry],
      [x+rx*.68,cy-ry*.65],[x+rx,cy-ry*.12],[x+rx,cy+ry*.58],[x,cy+ry*.90]];
    if (back) {
      const glow=ctx.createLinearGradient(x,cy-ry,x,cy+ry);
      glow.addColorStop(0,'#f4c9843f');
      glow.addColorStop(.48,'#f4c9840f');
      glow.addColorStop(1,'#e4a46b29');
      polygon(arch,glow,'#c49b6688',1.1);
    } else {
      polygon(arch,null,'#f8cc8cab',1.32);
      diamond(x,cy-ry,2.7,3.9,cream,gold);
      for(const d of [-1,1]) {
        const px=x+d*rx*.75;
        const py=cy-ry*.35+(reduced()?0:Math.sin(time*3+d)*2);
        line(px,py+ry*.56,px,py,'#f7cd73b2');
        diamond(px,py,1.6,3.2,'#ffe5a0');
      }
      ellipse(x,cy+ry*.66,rx*.70,ry*.21,'#fff0c1a1',1.1,.34,2.80);
    }
  }

  function bladeWard(x,cy,rx,ry,back,time,deploy) {
    const tilt=.32;
    const middle=cy+ry*.12;
    const orbit=ry*.37;
    if (back) {
      const haze=ctx.createRadialGradient(x,cy,1,x,cy,rx*1.14);
      haze.addColorStop(0,'#56c7ff07');
      haze.addColorStop(.77,'#52e6fb19');
      haze.addColorStop(1,'#5ae1ff00');
      ctx.beginPath();
      ctx.ellipse(x,cy,rx*1.1,ry,0,0,TAU);
      ctx.fillStyle=haze;
      ctx.fill();
      ellipse(x,middle,rx,orbit,'#2673c6a6',1.15,PI+.15,TAU-.15,tilt);
      return;
    }
    const highlight=.26+(.5+.5*Math.sin(time*6))*.48;
    for (const side of [-1,1]) {
      const edge=x+side*(rx-1);
      const y=cy+side*ry*.24;
      polygon([[edge-side*3,y-ry*.48],[edge+side*2,y-ry*.27],[edge+side*2,y+ry*.29],
        [edge-side*2,y+ry*.46],[edge-side*4,y+ry*.21]],'#278ed74d','#72dafaac',.78);
      line(edge+side*2,y-ry*.22,edge+side*2,y+ry*.12,'#ddffffc7',1.3);
    }
    ellipse(x,middle,rx,orbit,'#60d9f8b9',1.20,.13,PI-.13,tilt);
    ellipse(x,middle,rx,orbit,'#e4ffff',1.25,highlight,highlight+.43,tilt);
    ellipse(x,middle+3,rx*.87,orbit*.67,'#2d89cfa4',.80,.65,2.50,tilt);
    if (deploy>.08 && !reduced()) {
      ctx.globalAlpha*=deploy*.68;
      ellipse(x,middle,rx*(1+.23*(1-deploy)),orbit+2,'#b9f7ff',.85,.18,PI-.18,tilt);
    }
  }

  // A translucent field with separate rear and front passes keeps the body readable.
  // Daybreak's two wing plates open around the wearer, leaving the sword hand clear.
  const plume=[
    '          13','         143','       13432','     1234321','   12344321 ','  13443211  ',
    ' 134321  12 ','123211 1232 ','13211234321 ','1212343211  ','12343211    ',
    '134321  12  ','1321123431  ','112343211   ',' 123211     ',' 121        '
  ];
  function dawnWard(unit,x,y,w,h,back,time){
    const hit=reduced()?0:clamp(unit.hit/.13);
    const colors=['','#552948','#ae5d38','#ffbf52',hit?'#fff':'#fff5bc'];
    const glow=.5+.5*Math.sin(4*time);
    ctx.save();ctx.translate(x,y);
    if(back){
      ellipse(0,0,w,h,'#ffb54535',3);
      for(let i=0;i<12;i++){
        const a=i*TAU/12;
        ellipse(0,0,w,h,i%3?'#ffd7759e':'#fff5bf',i%3 ? .65 : 1.1,a+.035,a+.47);
        diamond(w*Math.cos(a),h*Math.sin(a),.75,1.3,'#fff1a9');
      }
    }else{
      ellipse(0,h*.78,w*.84,h*.18,'#e49841aa',.8,0,PI);
      for(const side of [-1,1]){
        ctx.save();ctx.scale(side,1);
        ctx.translate(w*.88,-1-glow);
        for(let j=0;j<plume.length;j++)for(let i=0;i<12;i++){
          const color=colors[plume[j][i]];
          if(color){ctx.fillStyle=color;ctx.fillRect(i*.65-1,j*.75-9,.7,.8)}
        }
        diamond(0,0,3,6,'#70344c','#ffc655');
        diamond(0,0,1.5,3.8,'#ffe898',cream);
        for(let i=0;i<3;i++){
          const p=(time*.55+i/3)%1;
          ctx.fillStyle='#ffeabb';ctx.fillRect(2+i*1.5,-3-p*h*.7,1,1.5);
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }
  function bossWard(unit,x,y,w,h,back,time) {
    const art=unit.shieldArt;
    const heavy=art==='QUAKE';
    const solar=art==='WILDFIRE', moon=art==='BLOODAXE';
    const [deep,mid,light]=solar?['#984722','#ffae47','#fff6bf']:
      moon?['#7b174a','#ff608e','#ffe9dc']:unit.side?['#542494','#b578ff','#f8deff']:
      heavy?['#2f5079','#ffb554','#fff4d2']:['#185091','#50dafa','#ebffff'];
    const pulse=time*2.2,charge=1-(unit.shieldDeploy||0);
    const start=back?PI:0;
    ctx.save();
    ctx.translate(x,y);
    const jewel=(px,py,r)=>{
      diamond(px,py,r,r*1.6,deep,mid);
      diamond(px,py,r*.52,r,light,light);
    };
    if(heavy||moon) {
      const field=ctx.createRadialGradient(0,0,.12,0,0,1);
      field.addColorStop(0,deep+'00');
      field.addColorStop(.76,mid+'0b');
      field.addColorStop(.96,mid+'40');
      field.addColorStop(1,light+'80');
      ctx.save();ctx.scale(w,h);
      ctx.beginPath();ctx.ellipse(0,0,1,1,0,0,TAU);
      ctx.fillStyle=field;ctx.fill();ctx.restore();
      ellipse(0,0,w,h,mid+'ab',.65,start,start+PI);
      ellipse(0,h*.73,w*.77,h*.24,mid+'aa',.55,start,start+PI);
      if(!back)for(const d of [-1,1]){
        ctx.save();ctx.scale(d,1);
        const spread=(heavy?.87:1.08)*(.74+.26*charge);
        ellipse(0,0,w,h,deep+'aa',2.6,-spread,spread);
        ellipse(0,0,w,h,mid,1.3,-spread,spread);
        ellipse(0,0,w+.45,h,light,.5,-spread,spread);
        for(let j=-2;j<=2;j++){
          const a=j*spread*.39;
          ellipse(0,0,w-1.8,h-1,mid+'ad',.7,a-.13,a+.13);
          if(j!==0)ellipse(0,0,w+1.7,h,light,.58,a-.045,a+.045);
        }
        const glint=Math.sin(pulse)*spread*.8;
        ellipse(0,0,w,h,light,1.25,glint-.12,glint+.12);
        jewel(w,0,heavy?2.25:1.8);
        ctx.restore();
      }
    }else{
      const n=art==='RAGE'?4:6,tilt=art==='NIGHTFALL'?-.24:.16;
      ctx.rotate(tilt);
      w*=1.14;h*=art==='VOLLEY'?.38:.49;
      ellipse(0,0,w,h,deep+'a0',2,start,start+PI);
      ellipse(0,0,w,h,mid+'b8',.7,start,start+PI);
      ellipse(0,0,w-1.7,h-1.2,mid+'60',.5,start,start+PI);
      for(let i=0;i<n;i++){
        const a=i*TAU/n+pulse*.36;
        if((Math.sin(a)<0)!==back)continue;
        for(let j=0;j<4;j++)ellipse(0,0,w,h,j===0?light:mid+['ff','bb','80','44'][j],1.2-j*.2,a-(j+1)*.14,a-j*.14);
        jewel(w*Math.cos(a),h*Math.sin(a),1.55+.28*Math.sin(pulse+i));
      }
    }
    ctx.restore();
  }

  // The rim is aligned to the pixel grid. Orbiting jewels and arcs must snap
  // independently, or they shift by a pixel as the unit walks.
  function runeJewel(rows) {
    const tile=document.createElement('canvas');
    tile.width=tile.height=rows.length;
    const brush=tile.getContext('2d');
    const colors=['#382050','#704390','#ac82e6','#e1bdff','#fff6ff'];
    rows.forEach((row,j)=>{
      for(let i=0;i<row.length;i++)if(row[i]!=='.'){
        brush.fillStyle=colors[row[i]];
        brush.fillRect(i,j,1,1);
      }
    });
    return tile;
  }
  // Reuse the same scanline widths, keeping fractional placement for translucent glass.
  let glass;
  function runeGlass(x,y,w,h) {
    const width=Math.round(w*2),height=Math.round(h*2);
    if(glass?.width!==width || glass.height!==height) {
      const rows=[];
      for(let j=-height;j<=height;j++) {
        const end=Math.round(width*Math.sqrt(1-(j/height)**2));
        rows.push({dy:j*.5,end:end*.5,split:Math.round(end*.78)*.5});
      }
      glass={width,height,rows};
    }
    for(const {dy,end,split} of glass.rows) {
      ctx.fillStyle='#ac82e612';
      ctx.fillRect(x-split,y+dy,split*2+.5,.5);
      if(end===split) continue;
      ctx.fillStyle='#ac82e638';
      ctx.fillRect(x-end,y+dy,end-split,.5);
      ctx.fillRect(x+split,y+dy,end-split,.5);
    }
  }

  let runeFront,largeRune,smallRune;
  // Reuse local arc coordinates. Snap only after adding the individual shield's center.
  const runeArcs=[];
  function drawRuneFront(x,y,rx,ry,time) {
    const w=Math.max(rx,ry*.89);
    const width=Math.round(w*2), height=Math.round(ry*2);
    if (!runeFront) {
      largeRune=runeJewel(['...0...','..030..','.03420.','0344210','.02310.','..010..','...0...']);
      smallRune=runeJewel(['.3.','343','.2.']);
      const tile=document.createElement('canvas');
      tile.width=tile.height=96;
      const brush=tile.getContext('2d');
      brush.translate(48,48);
      brush.globalAlpha=.89;
      runeFront={tile,brush};
    }
    const {tile,brush}=runeFront;
    if (runeFront.time!==time || runeFront.width!==width || runeFront.height!==height) {
      brush.clearRect(-48,-48,96,96);
      let previous=0;
      const dot=(x,y,color)=>{brush.fillStyle=color;brush.fillRect(x,y,1,1)};
      for(let j=-height;j<=height;j++){
        const u=j/height,end=Math.round(width*Math.sqrt(1-u*u));
        for(const d of [-1,1]){
          const sweep=Math.cos(time*2.1+u*4+d*1.3);
          for(let k=Math.min(previous,end)+1;k<Math.max(previous,end);k++){
            const row=end>previous?j-1:j;
            dot(d*k,row,'#e1bdff');
            dot(d*k,row-Math.sign(u),'#ac82e6ab');
          }
          dot(d*end,j,sweep>.6?'#fff6ff':'#e1bdff');
          dot(d*(end-1),j,'#ac82e6ae');
          if(Math.abs(u)<.86 && sweep>.28)dot(d*(end-3),j,'#e1bdffbd');
        }
        previous=end;
      }
      Object.assign(runeFront,{time,width,height});
    }
    ctx.globalAlpha=1;
    ctx.drawImage(tile,Math.round(x*2)/2-24,Math.round(y*2)/2-24,48,48);
    ctx.globalAlpha=.89;
    let index=0;
    const arc=(a,b,start,end,color)=>{
      const points=runeArcs[index++]??=[];
      if(points.a!==a || points.b!==b || points.start!==start || points.end!==end) {
        const steps=Math.ceil(Math.max(a,b)*(end-start)*2.2);
        points.a=a; points.b=b; points.start=start; points.end=end;
        points.length=0;
        for(let j=0;j<=steps;j++) {
          const angle=start+j*(end-start)/steps;
          points.push(a*Math.cos(angle),b*Math.sin(angle));
        }
      }
      ctx.fillStyle=color;
      // Merge adjacent pixels only. Repeated pixels must retain their alpha buildup.
      for(let j=0;j<points.length;) {
        const px=Math.round((x+points[j])*2),py=Math.round((y+points[j+1])*2);
        j+=2;
        let dx=0,dy=0,n=1;
        while(j<points.length) {
          const tx=Math.round((x+points[j])*2)-px,ty=Math.round((y+points[j+1])*2)-py;
          if(n===1) {
            if(Math.abs(tx)+Math.abs(ty)!==1) break;
            dx=tx; dy=ty;
          } else if(tx!==dx*n || ty!==dy*n) break;
          n++; j+=2;
        }
        ctx.fillRect((px+(dx<0?1-n:0))*.5,(py+(dy<0?1-n:0))*.5,dx?n*.5:.5,dy?n*.5:.5);
      }
    };
    for(const d of [-1,1])for(let i=-1;i<=1;i++){
      const angle=(d>0?0:PI)+time*.38+i*PI/3;
      arc(w-1.6,ry-1.6,angle-.34,angle+.34,'#ac82e6cc');
      const jewel=i===0?largeRune:smallRune;
      const cx=Math.round((x+w*Math.cos(angle))*2),cy=Math.round((y+ry*Math.sin(angle))*2);
      ctx.drawImage(jewel,(cx-(jewel.width>>1))/2,(cy-(jewel.height>>1))/2,jewel.width/2,jewel.height/2);
    }
    arc(w-2.5,ry-2.5,3.65,4.24,'#fff6ffa8');
    arc(w-3.5,ry-3.5,3.83,4.07,'#fff6ff91');
  }

  function drawShield(unit,x,y,top,width,size,back,time) {
    const art=unit.shieldArt;
    const p=1-unit.shieldDeploy;
    const build=reduced()?1:.87+.13*(1-(1-p)**3);
    const rx=Math.max(width*.49+2.2,size*.43)*build;
    const ry=((y-top)*.49+size*.09)*build;
    const cy=(top+y)*.5;
    const phase=reduced()?0:time;
    ctx.save();
    ctx.globalAlpha=unit.hidden?.48:.89;
    if (art==='CLASSIC' && unit.side===1 && unit.barrier>0 &&
        !unit.blockCharges && !unit.shieldDeploy && !unit.hidden && !reduced() && rx<20 && ry<20) {
      if(back) runeGlass(x,cy,Math.max(rx,ry*.89),ry);
      else drawRuneFront(x,cy,rx,ry,phase);
      ctx.restore();
      return;
    }
    if(unit.barrier>0&&(art==='DAWN'||art==='EXECUTE')){
      dawnWard(unit,x,cy,rx,ry,back,phase);
      ctx.restore();return;
    }
    const boss=unit.tier===2 && art===unit.identity && art!=='BULWARK';
    if (unit.barrier>0 && boss) bossWard(unit,x,cy,rx,ry,back,phase);
    const custom=unit.barrier>0 && (boss || ((!reduced() || art==='BULWARK') && facets(ctx,unit,x,cy,rx,ry,back,phase)));
    if (unit.barrier>0&&!custom) {
      if(!reduced()&&(art==='LASER_BLADE'||art==='ROSE_GUARD')){halo(ctx,unit,x,cy,rx,ry,back,phase)}else if (art==='LASER_BLADE') {
        bladeWard(x,cy,rx,ry,back,phase,unit.shieldDeploy);
      } else if (art==='PRAYER') {
        if (unit.selfPrayerWard) sanctuary(x,cy,rx,ry,back,phase);
        else bands(x,cy+ry*.30,rx*1.07,back,phase,'blessing',gold);
      } else if (unit.side===0) {
        if (art==='BULWARK') grid(x,cy,rx*1.11,ry,back,phase);
        else if(art==='BUCKSHOT'||art==='CLASSIC'||art==='WARD') {
          if(back) ellipse(x,cy+ry*.36,rx,ry*.29,'#6edfff75',.95,PI,TAU);
          else flankPlates(x,cy,rx,ry,art==='BUCKSHOT'?(unit.facing||1):0,phase);
        }
        else if(art==='QUAKE'||art==='BULKHEAD') {
          const heavy=art==='QUAKE';
          if(back) ellipse(x,y,rx,rx*.36,'#68d6ee80',1);
          else for(const d of [-1,1]) {
            const count=heavy?4:3;
            for(let i=0;i<count;i++) {
              const h=ry*1.6/count, py=cy-ry*.8+i*h;
              const px=x+d*rx*(.94+.11*Math.sin(i*Math.PI/(count-1)));
              polygon([[px,py],[px+d*3,py+2],[px+d*3,py+h],[px,py+h-1]],
                heavy?'#30517caa':'#64d8ef42',heavy?'#ffc57e':'#a9f4ff',.9);
            }
          }
        } else if(art==='RAGE') {
          ellipse(x,cy,rx,ry*.48,back?'#5985ff88':'#91eaff',1,back?PI:0,back?TAU:PI,.34);
          if(!back) for(const d of [-1,1]) diamond(x+d*rx,cy+d*ry*.26,2,3,cream,cyan);
        }
        else bands(x,cy+ry*.16,rx*1.17,back,phase,'tech',cyan);
      } else if (art==='NIGHTFALL'||art==='WILDFIRE') {
        const sun=art==='WILDFIRE',tone=sun?amber:'#c0a2ff';
        for(let i=0;i<6;i++) {
          const a=i*TAU/6+phase*.64;
          if((Math.sin(a)<0)!==back) continue;
          const px=x+Math.cos(a)*rx*1.15,py=cy+ry*.48*Math.sin(a);
          diamond(px,py,2,4,sun?'#bc5037':'#553389',tone);
          ellipse(x,cy,rx*1.15,ry*.48,tone,.9,a-.31,a+.31);
        }
      } else if(art==='ROSE_GUARD') {
        petals(x,cy+ry*.18,rx*1.15,ry,back,phase);
      } else if(art==='GRIFFIN') {
        if(!back) wings(x,cy,rx,ry,phase,false);
        else ellipse(x,cy,rx,ry*.79,'#d7c1ff70',1,PI,TAU);
      } else {
        const drawWard=art==='RIME_GUARD'?frostWard:roundWard;
        drawWard(x,cy,Math.max(rx,ry*.89),ry,back,phase);
      }
    }
    if(!custom && unit.barrier>0 && !back && !reduced() && unit.shieldDeploy>0) {
      const py=cy+ry*(1-2*p);
      const extent=rx*Math.sqrt(Math.max(0,4*p*(1-p)));
      const ink=art==='RIME_GUARD'?ice:unit.side===0?'#b0fcff':'#ffe1ff';
      for(const d of [-1,1]) line(x+d*extent*.62,py,x+d*extent,py,ink,1.5);
    }
    if (unit.blockCharges>0 && unit.identity==='PHASE_GUARD') {
      if(!reduced()){facets(ctx,unit,x,cy,rx,ry,back,phase,true);ctx.restore();return}
      const left=x-rx-1, right=x+rx+1;
      if (back) {
        polygon([[left,cy-ry*.5],[x,cy-ry*.90],[right,cy-ry*.5],[right,cy+ry*.62],
          [x,cy+ry*.91],[left,cy+ry*.62]],'#46c6ee16',null);
        ellipse(x,cy+ry*.41,rx,ry*.24,'#5ebbd68a',.75,PI,TAU,-.16);
      } else {
        for (const d of [-1,1]) {
          const px=x+d*rx;
          polygon([[px-d*5,cy-ry*.73],[px,cy-ry*.54],[px+d*1,cy+ry*.45],[px-d*3,cy+ry*.63]],
            '#69dff122',d===1?'#9beefdca':'#6bcae7ab',.8);
        }
        ellipse(x,cy+ry*.41,rx,ry*.24,'#91ebffb9',1.1,.18,PI-.18,-.16);
        diamond(x+(reduced()?0:Math.sin(phase*4)*rx*.63),cy+ry*.7,1.35,1.65,'#dcfdff');
      }
    } else if (unit.blockCharges>0) {
      bands(x,cy,rx*1.10,back,phase,'salvo',amber);
      if (!back) for(let i=0;i<unit.blockCharges;i++) {
        const angle=(i-1)*.75+PI/2+(reduced()?0:Math.sin(phase*3)*.17);
        ellipse(x,cy,rx*1.22,rx*.49,cream,1.75,angle-.23,angle+.23);
      }
    }
    ctx.restore();
  }

  function drawPrayer(x,y,remaining,time,overlap) {
    const elapsed=4.8-remaining;
    const opening=clamp(elapsed/.35);
    const pulse=clamp(elapsed%.5/.34);
    const r=58*(.74+.26*opening), ry=r*.73;
    ctx.save();
    ctx.globalAlpha=Math.min(.89,.40+opening*.48)*clamp(remaining/.30)*(overlap?.42:1);
    ctx.beginPath(); ctx.ellipse(x,y,r,ry,0,0,TAU);
    ctx.fillStyle='#a05f3a18'; ctx.fill();
    ellipse(x,y,r,ry,'#d79c697c',1.55);
    ellipse(x,y,r-3,ry-2,'#f0c88985',.85);
    const phase=reduced()?0:time*.14;
    for(let i=0;i<12;i++) {
      const a=phase+i*TAU/12;
      const c=Math.cos(a), s=Math.sin(a);
      const px=x+c*(r-3), py=y+s*(ry-2);
      if (i%3===0) diamond(px,py,2.6,2.2,'#dcac70',cream);
      else line(px,py,px-c*3,py-s*2.5,'#f4c689ae');
    }
    const inner=15+(reduced()?14:pulse*39);
    ellipse(x,y,inner,inner*.73,'#ffd89a7a',1.1+(1-pulse)*.6);
    const points=Array.from({length:8},(_,i)=>{
      const a=i*PI/4-PI/2;
      const r=i%2?5:16;
      return [x+Math.cos(a)*r,y+Math.sin(a)*r*.72];
    });
    polygon(points,'#f7ba7748',gold,.95);
    ctx.restore();
  }

  function drawBinding(x,y,size,remaining,back) {if(!reduced())return tether(ctx,x,y,size,remaining,back);
    const snap=reduced()?1:clamp((2.35-remaining)/.29);
    const radius=(size*.29+6)*(1.34-.34*snap);
    const ink='#ab73e0', glow='#e8b9ff';
    ctx.save();
    ctx.globalAlpha=clamp(remaining/.26);
    if (back) {
      ctx.beginPath(); ctx.ellipse(x,y,radius,radius*.37,0,0,TAU);
      ctx.fillStyle='#3f245a94'; ctx.fill();
      ellipse(x,y,radius,radius*.37,'#8652a8a1',1.35,PI,TAU);
    } else {
      ellipse(x,y,radius,radius*.37,ink,1.15,.12,3.02);
      for(const side of [-1,1]) {
        const peg=x+side*radius;
        diamond(peg,y,2.35,2.6,'#673f8f',glow);
        const top=y-size*.49;
        const to=x-side*radius*.46;
        line(peg,y,to,top,'#3c205e',2.2);
        for(let i=1;i<=4;i++) {
          const p=i*.20;
          diamond(peg+(to-peg)*p,y+(top-y)*p,1.8,1.25,'#7851aa',glow);
        }
      }
      diamond(x,y-1,2.8,3.8,'#684094',glow);
    }
    ctx.restore();
  }

  function drawBuds(unit,x,y,back) {
    if (!unit.buds) return;if(!reduced())return orbit(ctx,unit,x,y,back);
    ctx.save();
    for(const bud of unit.buds) {
      ctx.globalAlpha=Math.min(1,bud.life/.40);
      const dx=bud.x-unit.x, dy=(bud.y-unit.y)*.73;
      if ((dy<0)!==back) continue;
      const px=x+dx, py=y+dy-8;
      if (!reduced()) {
        for(let i=1;i<=3;i++) {
          const tx=px+dy*i*.14, ty=py-dx*i*.10;
          diamond(tx,ty,1.4-i*.28,1.4-i*.24,'#f3a5cc7c');
        }
      }
      polygon([[px-3,py-1],[px,py-2],[px+3,py-1],[px+1,py+3],[px-1,py+3]],'#92cf8b','#324c44',.75);
      polygon([[px-3.7,py-1],[px-4.1,py-4],[px-2.3,py-4.6],[px,py-2],[px+1.5,py-4.5],
        [px+3.8,py-5.2],[px+4.4,py-2],[px+2.1,py+.3],[px-1.5,py+.6]],'#d176ae','#512a52',.85);
      line(px-2.9,py-3.4,px-.8,py-1.7,'#ffbadb',.95);
      line(px+2.7,py-3.7,px+1.1,py-1.4,'#ffdee8',1.15);
      diamond(px,py-1.8,.8,1.04,'#ffdf9e');
    }
    ctx.restore();
  }

  return {drawShield,drawPrayer,drawBinding,drawBuds};
}
