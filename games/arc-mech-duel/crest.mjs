// Two heraldic profiles, drawn facing right on a 120 x 112 pixel grid.
// Scan-convert the contours at native resolution, including one-pixel inlays.
const {sin,cos,PI,round,abs,min,max}=Math;
const ink='#100f21',gold='#d8995c',ivory='#ffe0a1';
const cool=['#101326','#1c2a45','#304966','#53708d','#95b5cd','#d5e5e6','#f6f5df','#29bad7','#92ffff'];
const warm=['#110e25','#231638','#41245f','#704099','#ab70d6','#dda6f3','#fff0ff','#b06bff','#ffeaff'];
const blood=['#180e21','#341226','#601933','#ae2c46','#e85c58','#ffac75','#fff0d2','#be73ff','#fff2ff'];
function surface(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c;
}
function px(g,x,y,c,w=1,h=1){
  g.fillStyle=c;
  g.fillRect(round(x),round(y),w,h);
}
function polygon(g,color,points){
  const ys=points.filter((_,i)=>i%2);
  for(let y=min(...ys);y<max(...ys);y++){
    const row=[];
    for(let i=0,j=points.length-2;i<points.length;j=i,i+=2){
      const a=points[i+1],b=points[j+1];
      if((a>y)!==(b>y))row.push(round(points[i]+(points[j]-points[i])*(y-a)/(b-a)));
    }
    row.sort((a,b)=>a-b);
    for(let i=0;i<row.length;i+=2)px(g,row[i],y,color,row[i+1]-row[i]);
  }
}
function gem(g,x,y,r,c){
  for(let j=-r;j<=r;j++)px(g,x-r+abs(j),y+j,c,2*(r-abs(j))+1);
}
function profile(arcane){
  const c=surface(120,112),g=c.getContext('2d'),p=arcane?blood:cool;
  const paint=(i,...pts)=>polygon(g,p[i]||i,pts);
  if(!arcane){
    // Neck piston and three interlocking shoulder plates.
    paint(0,9,82,33,64,55,58,76,55,85,78,108,88,87,96,64,108,32,100);
    paint(2,58,66,69,64,83,80,101,88,78,86,70,78);
    paint(5,73,67,84,78,104,87,87,83);
    paint(3,65,67,78,81,72,82,60,69);
    paint(7,61,71,76,89,73,89,58,73);
    paint(1,13,83,32,68,52,66,67,85,63,103,29,97);
    paint(3,8,85,29,67,48,62,63,74,37,72);
    paint(5,12,82,29,66,48,61,59,69,46,65,30,69);
    paint(2,18,86,40,75,56,77,42,82,31,95);
    paint(7,23,87,39,80,35,85,26,89);
    paint(3,46,83,58,78,52,95,39,99);
    paint(0,18,25,51,26,63,19,83,23,99,38,97,45,102,48,95,56,93,69,86,74,71,68,46,61,31,49);
    paint(2,24,28,54,30,64,21,83,25,94,38,71,42,56,39);
    paint(4,43,31,64,20,82,23,95,36,78,32,64,34);
    paint(6,51,28,64,19,82,22,91,30,79,25,64,23);
    paint(3,33,16,61,30,72,42,51,37);
    paint(5,32,15,61,29,67,35,55,29);
    paint(1,15,30,57,40,70,51,42,45);
    paint(7,19,31,49,38,55,42,32,36);
    paint(1,22,47,48,47,51,54,37,57);
    paint(4,73,35,89,34,101,44,95,44,82,41);
    paint(6,78,34,91,33,101,43,89,37);
    paint(1,58,39,76,42,85,49,73,50);
    paint(7,64,42,85,46,104,46,95,50,77,51);
    paint(8,76,46,99,46,91,48,81,48);
    paint(3,76,54,94,51,91,59,91,67,85,70);
    paint(5,82,54,95,51,90,56,89,64);
    paint(2,55,53,68,51,82,68,68,64);
    paint(4,61,54,68,53,77,64,66,59);
    paint(7,72,56,84,69,79,66);
    for(const [r,i] of [[11,0],[9,3],[8,1],[5,7],[4,0],[2,8]])gem(g,55,49,r,p[i]);
    for(let j=0;j<3;j++)paint(0,83+j*2,60+j,84+j*2,60+j,87+j*2,65+j,86+j*2,65+j);
    // Split titanium plates, temple intake and visor gasket.
    paint(0,45,29,61,24,54,28,72,34,55,34);
    paint(4,54,28,64,23,73,23,66,25,61,28,69,31);
    paint(6,61,28,67,24,78,25,68,26);
    paint(2,70,33,79,28,88,33,82,32,78,31);
    paint(1,39,20,57,30,63,36,49,31);
    paint(6,37,18,55,28,48,26);
    paint(0,39,35,54,38,64,43,54,42);
    paint(4,62,36,74,39,82,44,74,42);
    paint(1,68,44,85,48,100,47,92,52,80,51);
    paint(7,69,43,86,46,101,46,92,49,81,49);
    paint(8,80,46,99,46,92,48,85,48);
    paint(6,92,53,95,51,91,59);
    paint(1,72,52,81,55,87,67,78,59);
    paint(4,76,54,80,55,84,61);
    paint(0,52,56,63,59,71,69,61,65);
    paint(3,52,57,62,61,64,64);
    paint(2,35,48,45,50,50,56,39,54);
    paint(0,15,84,36,71,53,69,61,75,40,73);
    paint(4,21,77,34,69,49,65,37,70);
    paint(2,31,92,43,80,57,77,55,81,42,85);
    paint(0,37,96,45,87,53,84,48,93);
    paint(4,49,93,54,84,61,82,57,85);
    paint(2,57,97,66,84,78,91,67,89);
    paint(7,54,96,59,88,62,87,58,94);
    paint(1,67,78,81,83,88,91,80,88);
    paint(4,76,81,86,84,92,88,85,86);
    paint(0,73,71,80,75,83,81);
    for(let j=0;j<3;j++){
      const u=36+j*4;
      paint(1,u,70-j,u+2,69-j,u+4,71-j,u+2,72-j);
      px(g,27+j*3,82-j,p[6],2);
      px(g,52+j*3,49-j,p[8]);
      px(g,61+j*3,32+j,p[5],2);
    }
    for(const [x,y] of [[58,27],[43,75],[76,40],[68,62],[81,85]]){
      gem(g,x,y,1,p[0]);px(g,x,y,ivory);
    }
    for(const [x,y] of [[47,68],[69,28],[35,73],[89,39]]){gem(g,x,y,2,p[1]);px(g,x,y,ivory)}
  }else{
    // Moonlit mane in three locks, with the lower curls crossing the gorget.
    paint(0,8,47,26,40,34,22,49,13,64,18,76,39,60,67,40,74,14,68,29,57);
    paint('#ba6a8d',7,42,22,39,36,19,46,15,66,22,59,44,41,54,20,60,32,46,19,49);
    paint('#e8aebe',4,39,19,40,29,31,38,17,49,13,64,18,68,31,53,26,43,33,36,46,22,54,31,41,16,46);
    paint('#fff2eb',10,40,22,37,36,18,47,12,59,14,66,20,49,17,39,23,31,35,22,41);
    paint('#fff5fa',26,34,36,18,48,12,57,14,45,15,38,20);
    paint('#eed2ff',12,56,27,52,45,34,41,46,30,55,16,60);
    paint(0,14,82,39,66,64,55,86,74,106,89,83,99,58,108,29,99);
    paint(2,47,65,75,70,98,89,74,84,62,103,51,85);
    paint(4,69,71,82,74,101,88,81,82);
    paint(3,15,80,38,65,60,69,72,86,47,78);
    paint(5,15,80,38,64,56,68,39,68,27,76);
    for(let i=0;i<3;i++){
      const x=14+i*5,y=83+i*7;
      paint(1,x,y,x+30,y-6,x+46,y+1,x+24,y+2,x+6,y+6);
      paint(3,x,y,x+30,y-7,x+46,y+1,x+28,y-3);
      paint(4,x,y,x+29,y-7,x+18,y-2);
    }
    paint(0,42,43,53,27,69,22,86,31,99,47,95,48,99,56,94,59,93,71,81,76,58,67,32,69);
    paint(2,46,40,56,28,71,24,84,31,93,42,75,38);
    paint(3,52,36,60,27,72,25,83,31,87,37,70,31);
    paint(5,54,32,61,26,71,23,83,29,69,26);
    paint(3,45,42,34,24,32,6,40,20,57,31,63,41);
    paint(5,32,6,42,20,58,30,62,35,39,22);
    paint(0,38,48,66,38,86,38,104,48,80,45,57,50);
    paint(4,37,47,67,37,87,37,104,47,86,40,66,41);
    paint(5,76,36,86,34,96,23,103,5,102,23,96,38,88,43);
    paint(3,86,40,99,23,103,5,103,24,97,37);
    paint(6,82,36,96,21,103,4,98,22,90,33);
    paint(7,75,45,94,49,85,52);
    paint(8,84,48,94,49,87,50);
    paint(3,72,51,84,56,93,51,99,56,90,56,84,60);
    paint(4,80,59,90,62,101,58,94,66,87,65);
    paint(5,87,61,93,61,101,57,95,63);
    paint(2,80,64,93,68,91,72,83,71);
    paint(5,94,52,99,55,94,55);
    for(let k=0;k<3;k++){
      const x=43-k*4,y=47+7*k;
      paint(2,x,y,x+22,y-3,x+29,y+5,x+8,y+7);
      paint(4,x,y,x+22,y-3,x+27,y,x+21,y-1);
      for(let j=0;j<3;j++)px(g,x+8+j*5,y+2,p[5],2,2);
    }
    // Layered violet lacquer with a metal light edge and a silk underlayer.
    paint('#873952',6,42,21,43,31,37,21,48);
    paint('#ffccd4',13,43,23,42,38,26,32,37,21,45);
    paint('#f7e5ff',19,49,29,42,25,47);
    paint('#77569e',28,34,34,23,44,19,37,24);
    paint('#fff1ed',32,28,40,19,55,16,42,22);
    paint('#fff1fd',17,56,29,51,36,43,32,50,24,55);
    paint(1,46,32,51,22,62,20,53,25);
    paint(4,53,31,65,26,76,27,83,32,69,29);
    paint(5,56,30,65,25,76,27,64,27);
    paint(2,59,34,70,30,75,34,71,33);
    paint(1,39,26,56,33,60,40,52,36);
    paint(gold,35,16,41,23,56,32,58,35,41,25);
    paint(ivory,34,13,42,21,55,30,42,23);
    paint(gold,81,36,94,26,101,14,97,28,88,38);
    paint(ivory,94,29,101,14,98,26);
    paint(0,76,38,88,34,96,26,93,34,88,40);
    paint(5,64,38,87,36,96,42,84,39);
    paint(2,73,45,86,46,97,50,88,53);
    paint(7,74,45,95,49,87,52,81,50);
    paint(8,80,47,95,49,86,50);
    paint(5,87,56,94,51,98,55,93,54);
    paint(2,89,57,98,56,91,60);
    paint(1,79,57,88,62,95,63,89,66,82,63);
    paint(4,81,66,89,69,94,67,91,71);
    paint(gold,91,60,95,60,99,58,95,62);
    paint(3,70,48,76,57,84,61,75,60,71,55);
    paint(4,69,50,75,57,81,60,74,58);
    paint(2,71,60,84,65,83,70,77,68);
    paint(0,64,64,80,72,71,72);
    for(let j=0;j<3;j++){
      const x=14+j*5,y=83+j*7;
      paint(2,x,y+1,x+27,y-4,x+40,y,x+25,y-1,x+6,y+5);
      paint(5,x+2,y,x+26,y-6,x+21,y-3);
      for(let k=0;k<3;k++)px(g,x+12+k*5,y-k,p[4],2,2);
    }
    paint(4,42,70,51,71,63,79,53,75);
    paint(1,51,65,69,69,80,83,70,80);
    paint(3,60,68,71,71,80,81,70,76);
    paint(5,64,69,71,70,76,76);
    paint(2,66,87,81,83,91,91,79,88,68,94);
    paint(4,69,89,80,84,84,87,78,86);
    paint(gold,50,68,67,78,74,91,65,80);
    gem(g,66,80,5,ink);gem(g,66,80,4,gold);gem(g,66,80,3,p[7]);gem(g,66,79,1,p[8]);
    for(let j=0;j<3;j++){
      const x=43-j*4,y=47+j*7;
      paint(j===0?gold:p[4],x+1,y,x+22,y-3,x+17,y-1);
      px(g,x+4,y+1,p[7],3,1);
    }
    gem(g,68,41,6,ink);gem(g,68,41,4,gold);gem(g,68,41,3,p[7]);gem(g,68,40,1,p[8]);
  }
  // Crisp silhouette outline independent of the scenery behind the masks.
  const edged=surface(124,116),o=edged.getContext('2d');
  for(let y=0;y<=4;y++)for(let x=0;x<=4;x++){
    if(abs(x-2)+abs(y-2)<=2)o.drawImage(c,x,y);
  }
  o.globalCompositeOperation='source-in';
  px(o,0,0,ink,124,116);
  o.globalCompositeOperation='source-over';
  o.drawImage(c,2,2);
  return edged;
}

// Each inner group is a separate piece of the moving type.
const type=[
 [
  [[3,15,23,15,20,22,0,22],[10,4,21,0,18,61,9,68],[11,19,14,29,0,51,1,39],[15,23,25,31,22,39,15,33]],
  [[26,14,57,14,64,11,61,20,24,20],[23,24,29,23,29,44,24,56,17,61,23,44],[33,24,39,22,39,54,33,59],[20,34,42,34,40,40,19,40]],
  [[41,3,49,0,49,31,53,48,58,55,65,45,62,66,55,64,47,55,42,38],[51,4,58,5,60,12,55,11],[57,24,64,23,54,44,40,61,32,65,48,41]]
 ],
 [
  [[3,18,52,18,64,14,60,26,0,26],[26,4,38,0,36,61,25,69],[42,5,52,6,57,16,48,14]],
  [[25,23,31,32,18,49,1,60,-4,60,12,42],[37,23,49,39,66,53,54,60,43,46,35,30]]
 ],
 [
  [[1,10,21,10,31,6,29,20,21,42,10,57,-4,65,7,49,17,29,20,18,-1,18],[1,22,11,25,32,48,28,58,19,45]],
  [[31,17,57,17,65,13,63,25,28,25],[46,4,57,0,56,60,50,68,34,55,46,57],[30,28,41,34,43,47,35,43]]
 ],
 [
  [[1,6,14,11,17,23,6,18],[-1,50,18,30,12,55,3,64]],
  [[19,13,46,13,56,9,56,35,47,36,47,21,16,21],[16,32,56,32,65,28,63,40,13,40]],
  [[28,4,39,0,38,30,34,46,23,60,8,67,23,48,28,33],[37,36,48,46,68,58,58,67,43,54,33,39]]
 ]
];
function forge(groups,magic){
  const colors=magic?['#fff6ee','#f4dfff','#d0adfa','#a574db','#7546ac','#4a2773','#271739']:
    ['#fbfff3','#dae7ea','#afcbda','#738fab','#476587','#2b3f63','#192645'];
  const shade=magic?'#271844':'#162540';
  const edge=magic?'#e98af1':'#73eaff';
  const face=surface(84,86),g=face.getContext('2d');
  g.translate(9,5);
  for(const group of groups)for(const stroke of group)polygon(g,'white',stroke);
  const data=g.getImageData(0,0,84,86).data;
  const on=i=>data[i*4+3]>0;
  g.resetTransform();g.clearRect(0,0,84,86);
  const outline=surface(84,86),o=outline.getContext('2d');
  for(let y=3;y<76;y++)for(let x=2;x<82;x++){
    const i=y*84+x;
    if(!on(i))continue;
    px(o,x-2,y-2,ink,5,10);
    const b=y+Math.floor(x*.32);
    let s=b<28?1:b<34?2:b<38?1:b<47?2:3;
    if(!on(i-84)||!on(i-1))s=0;
    else if(!on(i+84)||!on(i+1))s=5;
    else if(!on(i-168))s=1;
    else if(!on(i+168))s=4;
    else if((x+2*y)%51<3)s=max(0,s-1);
    else if(!on(i+252)&&s>=2)s=4;
    px(g,x,y,colors[s]);
    if(!on(i+84)){
      px(g,x,y+1,shade,1,3);
      px(g,x,y+4,on(i-1)?colors[4]:edge);
      if(y>45&&x%19<9)px(g,x,y+3,edge);
      if(magic&&on(i-1)&&on(i+1)&&x%27<17)px(g,x,y+2,gold);
    }
  }
  // Engrave only the interior of broad strokes.
  for(let y=8;y<71;y++)for(let x=6;x<79;x++){
    const i=84*y+x;
    if(!on(i)||!on(i-2)||!on(i+2)||!on(i-168)||!on(i+168))continue;
    if((x+y*2)%57===14&&y>33&&x%17<9){
      px(g,x,y,colors[5]);
      px(g,x,y+1,edge);
    }
  }
  o.drawImage(face,0,0);
  return outline;
}
function seal(){
  const s=surface(76,57),g=s.getContext('2d');
  for(const d of [-1,1]){
    g.save();g.translate(38,24);g.scale(d,1);
    polygon(g,ink,[0,-21,13,-12,32,-12,25,10,0,29]);
    polygon(g,gold,[0,-19,13,-10,29,-10,23,9,0,26]);
    polygon(g,ivory,[0,-19,13,-10,29,-10,20,-7,11,-9]);
    polygon(g,d<0?cool[1]:warm[1],[0,-16,12,-8,26,-8,21,8,0,23]);
    polygon(g,d<0?cool[3]:warm[3],[0,18,21,7,0,22]);
    g.restore();
  }
  const vsInk=['#301727','#f8b365','#fff6c5'];
  for(let i=0;i<3;i++){
    g.save();
    g.translate(21,17+(i===0?2:0));
    if(i===2){g.beginPath();g.rect(0,0,36,7);g.clip()}
    polygon(g,vsInk[i],[1,0,9,0,7,2,9,12,15,2,14,0,21,0,8,18,5,18]);
    polygon(g,vsInk[i],[19,3,23,0,35,0,32,5,31,3,24,3,22,6,31,9,31,13,26,17,13,17,16,12,17,14,25,14,26,12,17,8]);
    g.restore();
  }
  gem(g,38,12,4,gold);gem(g,38,12,2,ivory);
  gem(g,38,41,3,ivory);gem(g,38,41,1,'#ed8ee3');
  return s;
}

const clamp=x=>max(0,min(1,x));
const arrive=t=>1-(1-clamp(t))**3;
const recoil=t=>t>0?sin(t*32)*Math.exp(-t*11):0;

export function mountCrest(host,motion){
  const canvas=surface(512,165),g=canvas.getContext('2d');
  host.replaceChildren(canvas);
  const marks=[profile(false),profile(true)],vs=seal();
  const glyphs=type.map((groups,i)=>({
    set:forge(groups,i>=2),parts:groups.map(group=>forge([group],i>=2))
  }));
  const portrait=matchMedia('(orientation:portrait)');
  const home=host.closest('#home');
  let raf,start,last;
  function flash(x,y,p,color){
    if(p<=0)return;
    const r=round(7*p);
    px(g,x-r,y,color,r*2+1);
    px(g,x,y-r,color,1,r*2+1);
    gem(g,x,y,round(2*p),'#fffdea');
  }
  function burst(t,x,y){
    if(t<0||t>.38)return;
    const p=t/.38;
    flash(x,y,(1-p)**3*2,ivory);
    for(let i=0;i<18;i++){
      const a=i*2.4,r=(15+(i*23)%38)*p;
      px(g,x+cos(a)*r,y+sin(a)*r+12*p*p,p<.3?'#fff':p<.6?ivory:gold,p<.55?3:1);
    }
  }
  // The wisp coils out of the armour, bends in the wind and sheds a second tongue.
  function wisp(x,y,h,phase){
    const tick=Math.floor(phase*18)/18;
    const height=round(h*(.92+.1*sin(tick*5)));
    const flicker=sin(tick*3.4);
    const glow=g.createRadialGradient(x,y-h*.33,0,x,y-h*.33,h*.78);
    glow.addColorStop(0,'#b957ff94');glow.addColorStop(1,'#913aff00');
    g.fillStyle=glow;g.fillRect(x-h,y-1.2*h,2*h,2*h);
    const bulb=round(h*.23);
    for(let j=1;j<=bulb;j++){
      const w=round(Math.sqrt(bulb*bulb-j*j));
      px(g,x-w,y+j,'#7234d7',2*w+1);
      px(g,x-w*.7,y+j,'#b769ff',round(w*1.6));
      if(j<bulb*.68)px(g,x-w*.4,y+j,'#f6ccff',w);
    }
    for(let j=0;j<height;j++){
      const v=j/height;
      const a=tick*4-7*v;
      const u=x-h*(.22*v+.23*sin(a)*v+.17*v*v);
      const r=h*(.24*(1-v)**1.8+.03)*(1+.27*sin(a+1));
      const Y=y-j;
      const tail=sin(a)*v*6;
      const core=u+r*.23;
      const w=max(1,round(r));
      px(g,u-w-1,Y,'#7739ed86',2*w+3);
      px(g,u-w,Y,v>.76?'#b168ff':'#7338d4',w*2);
      if(v<.78)px(g,core-w*.76,Y,'#c076ff',max(1,round(w*1.4)));
      if(v<.52+.11*flicker)px(g,core-w*.37,Y,'#f4cfff',max(1,w));
      if(v<.23)px(g,core,Y,'#fff5ff',max(1,round(w*.6)));
      if(v>.14&&v<.68){
        const width=round(h*.12*sin((v-.14)*5.8));
        px(g,x+h*.2+tail-width,Y,'#b25aff',width);
      }
    }
    for(let i=0;i<4;i++){
      const k=(tick*1.1+i*.26)%1;
      px(g,x+sin(i*4+tick*3)*7-k*h*.49,y-h*k-i*1.3,k<.5?'#fbe2ff':'#ae68ff',1,k<.7?2:1);
    }
  }
  function mane(t){
    // Tapered locks with a delayed wave travelling from the tie to each tip.
    for(let j=0;j<3;j++){
      const n=55-j*8;
      for(let i=0;i<n;i++){
        const q=i/n,x=-29-i;
        const y=-23+j*10+q*(j*10-5)+sin(q*6-t*3+j*.8)*q*8;
        const w=round((1-q)*8+2*sin(PI*q));
        px(g,x,y-2,ink,1,w+5);
        px(g,x,y,'#ac6180',1,w+1);
        px(g,x,y,'#ffccd3',1,round(w*.72));
        px(g,x,y,'#fff3ef',1,round(w*.32));
      }
    }
  }
  function ionBlade(t,k){
    const tip=round(105*arrive(k));
    g.save();
    g.translate(-34,41);
    for(let j=-29;j<tip;j++){
      const y=-round(j*.49);
      if(j<0){
        px(g,j,y-3,ink,1,7);
        px(g,j,y-2,j%5===0?gold:cool[3],1,3);
        continue;
      }
      const width=min(6,round((tip-j)*.65));
      px(g,j,y-6,'#1adfff35',1,12);
      px(g,j,y-4,'#124471',1,width+3);
      px(g,j,y-3,'#16bdda',1,width+1);
      px(g,j,y-2,'#76ffff',1,width-1);
      px(g,j,y-1,'#f2ffff',1,min(2,width));
    }
    polygon(g,ink,[-16,-10,-6,-6,2,-7,8,4,8,15,-3,7]);
    polygon(g,cool[3],[-13,-8,-4,-4,1,-5,6,4,7,12,-3,5]);
    polygon(g,cool[6],[-13,-8,-4,-4,0,-5,-2,-1]);
    gem(g,-2,0,5,ink);gem(g,-2,0,4,gold);gem(g,-2,0,2,cool[8]);
    const sweep=(t*.75)%1;
    flash(9+sweep*89,-5-sweep*43,sin(PI*sweep)*.82,cool[8]);
    g.restore();
  }
  function vanes(t){
    for(let j=0;j<3;j++){
      const x=-92+j*9,y=-28+j*23;
      polygon(g,ink,[x,y,-14,y+12,-14,y+28,x+21,y+12]);
      polygon(g,cool[2],[x+4,y+2,-26,y+12,-17,y+22,x+24,y+11]);
      polygon(g,cool[4],[x+4,y+2,-27,y+12,-48,y+11,x+20,y+6]);
      polygon(g,cool[7],[x+17,y+6,-30,y+15,-35,y+17,x+24,y+9]);
      const v=(t*1.12+j*.22)%1;
      px(g,x+45-26*v,y+10-4*v,cool[8],5,1);
    }
  }
  function insignia(i,t){
    const d=i*2-1,p=i?warm:cool;
    const dt=t-.76,k=arrive(t/.76);
    const gap=portrait.matches?68:148;
    const y=portrait.matches?-48:5;
    g.save();
    g.translate(256+d*round(gap+132*(1-k)-12*recoil(dt)),round(y+20*(1-k)+sin(t*2+i)));
    g.scale(-d,1);g.globalAlpha=k;
    if(i){
      wisp(-61,26,49,t);
      wisp(-22,-25,36,t+1);
      mane(t);
    }else{

      vanes(t);
    }
    g.drawImage(marks[i],-62,-56);
    if(i){
      wisp(-48,32,43,t+.5);
      wisp(-70,-9,31,t+1.7);
      wisp(51,21,22,t+2.4);
    }else{
      ionBlade(t,(t-.65)/.52);
      for(let j=0;j<3;j++){
        const v=(t*1.2+j*.32)%1;
        px(g,25+v*22,-6+j*2,'#5cdeff',round(6*(1-v)),1);
      }
    }
    // A travelling light along the crest and a counterpoint at the collar.
    const z=(t*.41+i*.37)%1;
    if(z<.55){
      const u=z/.55;
      const x=i?22+20*u:-23+24*u;
      const y=i?-17-32*u**1.55:-36+13*u;
      flash(x,y,.62*sin(PI*u)**3,p[8]);
    }
    const jewel=sin(t*2+i)*.5+.5;
    gem(g,i?8:-5,i?-13:-5,2,p[7]);
    if(jewel>.45)gem(g,i?8:-5,i?-13:-5,1,p[8]);
    flash(i?29:31,-7,.9*max(0,sin(t*2.8+i))**8,p[8]);
    g.restore();
  }
  function draw(now){
    if(home.hidden)return;
    const still=motion.matches;
    if(!still)raf=requestAnimationFrame(draw);
    const t=still?3:(now-start)/1000;
    if(!still&&now-last<(t<2?15:32))return;
    last=now;
    g.clearRect(0,0,canvas.width,canvas.height);
    g.translate(portrait.matches?-96:0,portrait.matches?113:61);
    g.save();
    g.translate(0,round(3*recoil(t-.76)+4*recoil(t-1.03)+5*recoil(t-1.48)));
    for(let i=0;i<2;i++)insignia(i,t);
    for(let i=0;i<4;i++){
      const dt=t-([1.03,.76,.76,1.03][i]),d=i<2?-1:1;
      const x=round(256+(i-1.5)*68-42-d*7*recoil(dt)),y=23+(i===0||i===3?4:0);
      const {set,parts}=glyphs[i];
      if(dt>=0)g.drawImage(set,x,y);
      else parts.forEach((part,j)=>{
        const q=clamp(1+dt/(.6-j*.07));
        if(!q)return;
        g.globalAlpha=clamp(q*2);
        g.drawImage(part,round(x+d*(1-q*q)*(98+j*30)),round(y+(1-q*q)*(j%2?105:-90)));
        g.globalAlpha=1;
      });
    }
    for(const d of [-1,1]){
      const k=clamp((t-.79)/.5);
      g.save();g.translate(256+d*round(147*(1-k*k)-7*recoil(t-1.29)),122);g.scale(d,1);
      g.globalAlpha=k;
      const p=d<0?cool:warm;
      for(let j=0;j<3;j++){
        const n=137-j*28,y=j*5;
        polygon(g,ink,[13,y-6,n,y-14,n-14,y-4,20,y+6]);
        polygon(g,p[3],[18,y-4,n-5,y-12,n-15,y-6,21,y+4]);
        polygon(g,j===0?ivory:p[5],[18,y-4,n-5,y-12,n-12,y-10,20,y-2]);
      }
      for(let j=0;j<3;j++){
        const x=39+j*29,y=-1-j*2;
        polygon(g,ink,[x,y-5,x+6,y-5,x,y+1,x-3,y+1]);
        polygon(g,p[4],[x+3,y-5,x+5,y-5,x+1,y-1,x,y-1]);
      }
      const q=(t*.65)%1;
      gem(g,63,-4,5,ink);gem(g,63,-4,3,gold);gem(g,63,-4,2,p[8]);
      if(t>1.5)flash(29+q*94,-4-q*6,sin(q*PI)*.65,p[8]);
      g.restore();
      burst(t-1.03,256+d*68,71);
    }
    if(t>1.04){
      const q=clamp((t-1.04)/.44);
      g.drawImage(vs,218,round(96-159*(1-q*q)+9*recoil(t-1.48)));
    }
    burst(t-.76,256,63);burst(t-1.48,256,123);
    if(t>1.5){
      const q=(t-1.5)%4.6;
      if(q<1.1){
        g.globalCompositeOperation='source-atop';
        for(let j=0;j<79;j++){
          const x=round(82+q*355-j*.38);
          px(g,x,24+j,'#fff7d72a',11);
          px(g,x,24+j,'#fff8dd62',3);
        }
      }
      g.globalCompositeOperation='source-over';
      flash(256,108,max(0,cos(t*3))**6,ivory);
    }
    g.restore();
    g.resetTransform();
  }
  function reset(event){
    cancelAnimationFrame(raf);
    canvas.width=portrait.matches?320:512;
    canvas.height=portrait.matches?278:226;
    if(event?.type!=='change'||!start)start=performance.now();
    last=-100;
    if(!home.hidden)draw(start);
  }
  new MutationObserver(reset).observe(home,{attributes:true,attributeFilter:['hidden']});
  portrait.addEventListener('change',reset);
  motion.addEventListener('change',reset);
  reset();
}

// The two power rails fill toward the shield as the actual resources arrive.
export function loadingMark(canvas){
  const g=canvas.getContext('2d'),badge=seal();
  return value=>{
    g.clearRect(0,0,256,82);
    for(const d of [-1,1]){
      g.save();
      g.translate(128,39);g.scale(d,1);
      const colors=d<0?cool:warm;
      for(let i=0;i<4;i++){
        const n=124-18*i,h=i*7;
        polygon(g,ink,[16,h-12,n,h-30,n-12,h-17,21,h]);
        polygon(g,colors[3],[20,h-10,n-5,h-27,n-16,h-19,21,h-3]);
        polygon(g,colors[6],[20,h-10,n-5,h-27,n-10,h-24,21,h-8]);
      }
      for(let j=0;j<10;j++){
        const x=100-7*j,y=-15+j;
        gem(g,x,y,3,ink);
        gem(g,x,y,2,j*10<value?colors[8]:colors[2]);
      }
      gem(g,48,15,4,gold);gem(g,48,15,3,colors[7]);
      g.restore();
    }
    g.drawImage(badge,90,14);
  };
}

// Each leaf is painted once on its own pixel grid. The right leaf mirrors the lock teeth.
const seam=y=>320+round((156-y)/6)+(abs(y-156)<44?0:abs(y-156)%48<18?6:0);
function doorLeaf(magic){
  const c=surface(360,312),g=c.getContext('2d'),p=magic?warm:cool;
  const bar=(x,y,w,h,color)=>px(g,x,y,color,w,h);
  const line=(x,y,u,v,color,w=1)=>{
    const n=max(abs(x-u),abs(y-v),1);
    for(let i=0;i<=n;i++)bar(x+(u-x)*i/n,y+(v-y)*i/n,w,w,color);
  };
  const disk=(x,y,r,color)=>{
    for(let j=-r;j<=r;j++){
      const k=Math.floor(Math.sqrt(r*r-j*j));
      bar(x-k,y+j,2*k+1,1,color);
    }
  };
  function stud(x,y){
    disk(x,y,4,ink);disk(x,y-1,3,'#9c6849');bar(x-2,y-3,4,1,ivory);bar(x-1,y-1,3,1,ink);
  }
  function jewel(x,y,r){
    for(const [k,color] of [[r,ink],[r-2,gold],[r-4,p[1]],[r-5,p[7]]])gem(g,x,y,k,color);
    gem(g,x-1,y-2,2,p[8]);
  }
  bar(0,0,360,312,p[0]);
  const X=153,Y=156;
  if(!magic){
    // Stepped armour, recessed vents and brass rails.
    for(let y=-3;y<312;y+=53){
      for(const [j,color] of [[0,p[3]],[2,p[1]],[6,p[2]]]){
        polygon(g,color,[0,y+j,251,y+j,270-j,y+18,270-j,y+48-j,0,y+48-j]);
      }
      bar(0,y+1,250,1,p[4]);bar(0,y+46,267,3,ink);
      for(let i=0;i<6;i++){
        const x=8+i*7;
        line(x,y+33,x+10,y+14,ink,4);line(x,y+34,x+10,y+15,p[3]);
      }
      stud(63,y+11);stud(241,y+36);
    }
    for(const y of [32,274]){
      bar(0,y-5,282,15,ink);bar(0,y-3,276,10,'#73483a');
      bar(0,y-3,274,2,ivory);bar(0,y+1,276,2,gold);
      for(let x=12;x<265;x+=35)stud(x,y);
    }
    for(let i=0;i<24;i++){
      const a=PI*i/12;
      const loc=(r,b)=>[X+round(r*cos(a+b)),Y+round(r*sin(a+b))];
      polygon(g,ink,[...loc(98,-.11),...loc(115,-.08),...loc(115,.08),...loc(98,.11)]);
      polygon(g,p[3],[...loc(98,-.09),...loc(112,-.06),...loc(112,.06),...loc(98,.09)]);
      line(...loc(112,-.06),...loc(112,.06),p[4]);
    }
  }else{
    // A pointed vault with violet glass and a radiating rose window.
    for(let x=8;x<320;x+=35){
      for(let j=0;j<4;j++){
        const h=18+j*4;
        polygon(g,[p[3],p[0],p[2],p[1]][j],[x+j*2,64,x+16,h,x+32-j*2,64,x+32-j*2,248,x+16,312-h,x+j*2,248]);
      }
      for(let y=74;y<270;y+=44)gem(g,x+16,y,3,p[3]);
    }
    for(let i=0;i<16;i++){
      const a=i*PI/8;
      const at=(r,b)=>[X+round(r*cos(a+b)),Y+round(r*sin(a+b))];
      const r=i%2?114:138;
      for(let j=0;j<3;j++){
        let w=.136-.023*j;
        polygon(g,[gold,p[0],p[3]][j],[...at(84,0),...at(104,-w),...at(r-5*j,0),...at(104,w)]);
      }
      line(...at(94,0),...at(r-6,0),p[5]);
      gem(g,...at(r,0),3,ivory);
    }
    for(const x of [18,275]){
      for(const [w,color] of [[8,ink],[6,'#956073'],[4,p[2]],[1,gold]])bar(x-w,0,w*2,312,color);
      for(const y of [52,156,260])jewel(x,y,12);
    }
  }
  for(const [r,color] of [[103,ink],[100,'#865249'],[98,gold],[97,p[1]],[90,p[3]],[88,ink],[84,p[2]],[81,p[0]],[71,p[3]],[70,p[1]]]) disk(X,Y,r,color);
  for(let i=0;i<96;i++){
    const a=PI*i/48;
    const at=r=>[X+round(cos(a)*r),Y+round(sin(a)*r)];
    line(...at(i%4?92:90),...at(95),i%4?p[3]:ivory);
    if(i%12===0)jewel(...at(87),9);
    if(i%12===6)stud(...at(92));
    if(i%3===0)line(...at(74),...at(78),p[3]);
  }
  // Fine tooling marks on the dark faces.
  for(let i=0;i<1650;i++){
    let x=i*101%309,y=(i*149+Math.floor(i*i/97))%312;
    bar(x,y,1+i%4,1,i%2?'#07081c25':'#fff1ca12');
  }
  g.drawImage(profile(magic),X-60,Y-56);
  for(let y=0;y<312;y++){
    const end=magic?640-seam(y):seam(y);
    g.clearRect(end,y,360-end,1);
    for(const [n,color] of [[24,ink],[22,'#996346'],[21,p[2]],[17,p[3]],[15,p[0]],[9,gold],[8,'#7a4744'],[5,ink],[3,p[7]],[1,p[8]]])bar(end-n,y,n,1,color);
    if(y%12<7)bar(end-13,y,2,1,p[7]);
  }
  for(const y of [4,9,301,306])bar(0,y,280,2,y%2?gold:p[3]);
  return c;
}

export const latchTime=.39,gateDuration=1.21;
export function createGate(canvas){
  const leaves=[doorLeaf(false),doorLeaf(true)],badge=seal();
  const g=canvas.getContext('2d');
  g.imageSmoothingEnabled=false;
  return t=>{
    const close=clamp(t/latchTime),open=clamp((t-.69)/(gateDuration-.69));
    const gap=round(360*(1-close*close*(1.5-.5*close)+open*open*(2-open)));
    canvas.style.setProperty('--veil',String(clamp((close-open)*1.08)));
    const age=t-latchTime,impact=age<0?0:Math.exp(-age*14);
    g.clearRect(0,0,640,312);
    for(let i=0;i<2;i++){
      const p=i?warm:cool;
      g.save();g.translate(i?640:0,0);g.scale(i?-1:1,1);g.translate(-gap,0);
      g.drawImage(leaves[i],0,0);
      // A ratchet advances along the dial, followed by a short light trail.
      for(let j=0;j<8;j++)for(let k=0;k<16;k++){
        const a=j*PI/4+.75*close-.54*open-k*.016;
        px(g,152+round(84*cos(a)),155+round(84*sin(a)),k<3?p[8]:k<10?p[7]:p[3],3,3);
      }
      for(const d of [-1,1]){
        const y=156+d*round(42+76*(1-arrive((age+.08)/.16)+arrive(open*4)));
        const x=i?640-seam(y):seam(y);
        gem(g,x-12,y,9,ink);gem(g,x-12,y,7,gold);gem(g,x-12,y,5,p[2]);gem(g,x-12,y,3,p[8]);
      }
      g.restore();
    }
    if(age<0||open>=.24)return;
    g.save();
    g.globalAlpha=clamp(1-open/.24);
    const v=round(4*recoil(age));
    g.drawImage(badge,282,129+v);
    const length=round(155*arrive(age/.17));
    for(let j=30;j<length;j++)for(const d of [-1,1]){
      const y=156+d*j,w=1+round(7*impact+3*(j/length)**5);
      px(g,seam(y)-w,y,'#ffdb8477',w*2);px(g,seam(y)-1,y,'#fffde1',2);
    }
    for(let i=0;i<20;i++){
      const a=i*2.4,l=34+arrive(age/.4)*(27+i%6*9);
      const x=320+round(cos(a)*l),y=156+round(sin(a)*l+age*age*132);
      gem(g,x,y,i%3?1:2,i%3?ivory:i%2?cool[8]:warm[5]);
    }
    g.restore();
  };
}
