// Rasterise on the battlefield's native 640 × 312 grid.
const {sin,cos,round,PI,min,max,abs}=Math;
function dot(g,x,y,c,w=1,h=w){
  g.fillStyle=c;
  g.fillRect(round(x),round(y),w,h);
}
function filament(g,x,y,X,Y,c,w=1){
  const n=Math.ceil(max(abs(X-x),abs(Y-y)))||1;
  for(let i=0;i<=n;i++)dot(g,x+(X-x)*i/n,y+(Y-y)*i/n,c,w);
}

export function skyStrike(g,x,y,seed,p,quiet){
  g.save();
  g.translate(x,y);
  g.scale(.5,.5);
  let s=round(seed*131)+71;
  const rand=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
  const h=y*2, sign=rand()<.5?-1:1;
  const bolt=[[0,0]];
  function fork(ax,ay,bx,by,noise,depth,list){
    if(!depth){list.push([bx,by]);return}
    const mx=(ax+bx)/2+(rand()-.5)*noise,my=(ay+by)/2+(rand()-.5)*noise*.28;
    fork(ax,ay,mx,my,noise*.58,depth-1,list);
    fork(mx,my,bx,by,noise*.58,depth-1,list);
  }
  fork(0,0,sign*43,-h-8,86,6,bolt);
  const alpha=g.globalAlpha,flash=quiet?.4:.6+.4*Math.exp(-((p-.36)**2)/.004);
  for(let i=8;i<57;i+=9){
    const branch=[bolt[i]],d=i%2?1:-1;
    const [a,b]=bolt[i];
    fork(a,b,a+d*(18+rand()*32),b+16+rand()*31,25,4,branch);
    for(let j=1;j<branch.length;j++){
      g.globalAlpha=alpha*(1-j/19);
      filament(g,...branch[j-1],...branch[j],j<8?'#eefbff':'#abdafa',j<5?2:1);
      if(j===6||j===10){
        const [u,v]=branch[j];
        filament(g,u,v,u+d*9,v+4,'#a8a2ff');
        filament(g,u+d*9,v+4,u+d*13,v+11,'#9282ff');
      }
    }
  }
  for(const [w,c,opacity] of [[13,'#535cf6',.046],[7,'#928fff',.15],[4,'#90dfff',.5],[2,'#fffefa',1]]){
    g.globalAlpha=alpha*(w===2?1:flash)*opacity;
    for(let j=1;j<bolt.length;j++){
      const [a,b]=bolt[j-1],[u,v]=bolt[j],off=w>>1;
      filament(g,a-off,b-off,u-off,v-off,c,w);
    }
  }
  g.globalAlpha=alpha;
  for(let i=0;i<16;i++){
    const a=i*2.4,r=(quiet?9:5+p*30)*(.6+rand()*.55);
    const X=r*cos(a),Y=r*sin(a)*.4-(i%2?sin(p*PI)*rand()*24:0);
    filament(g,X*.69,Y*.7,X,Y,i%3?'#92bdff':'#fffbe0');
  }
  for(let j=-9;j<=9;j++){
    const w=round(26/(1+abs(j)*2));
    dot(g,-w,j,'#fffef1',2*w,1);
  }
  g.restore();
}

export function galeCut(g,f,back){
  const p=min(1,f.age/f.duration),spin=1-(1-p)**3;
  const r=2*(f.radius||28)*(.46+.54*min(1,spin*1.4));
  g.save();
  g.translate(f.x,f.y-9);
  g.scale(.5,.5);
  const alpha=g.globalAlpha*min(1,(1-p)*2.7);
  for(let strand=0;strand<3;strand++){
    const head=spin*7.2+p*2.2+strand*PI*2/3;
    for(let j=0;j<=158;j++){
      const t=j/158,a=head-t*2.28;
      const u=cos(a),v=sin(a);
      if((v<0)!==back)continue;
      const spread=sin(PI*t)**.78;
      const width=spread*(10+3*cos(a*2))*(1-p*.6);
      const rad=r*(1-.22*t)+2*sin(t*7+strand);
      const y=q=>v*q*.55-u*8+5*t;
      g.globalAlpha=alpha*(1-t*.86);
      for(let k=0;k<width;k++){
        const q=rad-k;
        dot(g,u*q,y(q),k<1?'#ecffef':k<3?'#8bf9e8':k<width*.55?'#48c3ca':'#4285aaba');
      }
      const q=rad+3+spread*(2+p*4);
      if(j<107||j>117&&j<137)dot(g,u*q,y(q)-1,'#c3fff4');
      if(j>10&&j<102)dot(g,u*(rad-width-4),y(rad-width-4)+1,'#7bd6ee');
    }
    for(let i=0;i<6;i++){
      const a=head+i*2.37,q=r+4+i*1.8;
      if((sin(a)<0)!==back)continue;
      g.globalAlpha=alpha*.85;
      const x=q*cos(a),y=sin(a)*q*.55-12*p;
      filament(g,x,y,x+sin(a)*5,y-cos(a)*3,'#a5f7d2');
      dot(g,x,y,'#f1fff3',2,1);
    }
  }
  g.restore();
}

export function closeArena(g,k,time,wall,top,bottom){
  const x=160*k,w=320-2*x,h=bottom-top;
  g.save();
  g.beginPath();
  g.rect(0,0,320,156);
  g.rect(x,top,w,h);
  g.clip('evenodd');
  g.globalCompositeOperation='saturation';
  const dusk=g.createLinearGradient(0,0,0,wall+12);
  dusk.addColorStop(0,'#8884');
  dusk.addColorStop(1,'#888');
  g.fillStyle=dusk;
  g.fillRect(0,0,320,156);
  g.globalCompositeOperation='source-over';
  const shade=g.createLinearGradient(0,0,0,wall+12);
  shade.addColorStop(0,'#0709162a');
  shade.addColorStop(1,'#07091672');
  g.fillStyle=shade;
  g.fillRect(0,0,320,156);
  g.scale(.5,.5);
  for(let i=0;i<94;i++){
    const u=(i*173)%640,v=312-(i*37+time*(6+i%11))%(312-2*wall);
    dot(g,u,v,i%3?'#9c9bb04d':'#ccd0e068',i%4?1:3,1);
  }
  g.restore();
  if(w<2||h<2)return;
  g.save();
  g.translate(x,top);
  g.scale(.5,.5);
  for(const len of [w,h,w,h]){
    const n=round(len*2);
    for(const [off,c,d] of [[-10,'#e028391d',7],[-6,'#ff382e42',5],[-3,'#bb2439',4],[-1,'#ff8050',2],[0,'#fff2ba',1]])
      dot(g,0,off,c,n,d);
    for(let i=0;i<n;i+=2){
      const wave=sin(i*.175-time*5)+sin(i*.48+time*7)+cos(i*.049-time*2);
      const height=round(4+wave*1.45);
      dot(g,i,-height-2,'#ff663790',2,height);
      if(i%8===0)dot(g,i,-height*1.7-4,'#ffba64',1,2);
    }
    for(let j=18;j<n-12;j+=42){
      for(let i=-5;i<=5;i++)dot(g,j+i,5-abs(i)*.7,'#ffcb80',1,2);
    }
    g.translate(len*2,0);g.rotate(PI/2);
  }
  g.restore();
}

export function thunderMark(g,x,y,radius,landed,age){
  g.save();
  g.translate(x,y);
  g.scale(.5,.5);
  const p=landed?min(1,age/.42):min(1,max(0,age+1));
  const r=radius*2;
  const a=g.globalAlpha;
  if(!landed){
    for(let j=-round(r*.73);j<=r*.73;j++){
      const w=round(Math.sqrt(max(0,r*r-(j/.73)**2)));
      dot(g,-w,j,'#ff384333',w*2,1);
    }
    for(let i=-8;i<8;i++){
      const dx=i<0?-i*.6-1:-i*.6+1;
      dot(g,dx-1,i,'#fff5c5',i===0?7:3,1);
    }
  }
  const n=Math.ceil(r*9);
  for(let i=0;i<n;i++){
    const t=i/n,b=t*PI*2-PI/2;
    const u=cos(b),v=sin(b)*.73;
    const size=landed?r*(.25+.8*Math.sqrt(p)):r;
    g.globalAlpha=a*(landed?1-p:1);
    dot(g,u*size,v*size,landed?'#a9bfff':'#ff704e',2);
    if(landed){
      const q=size*(.79+.055*sin(b*19+7*p)+.03*sin(b*47));
      if(i%14<11)dot(g,u*q,v*q,'#f6feff');
    }else{
      if(t<p)dot(g,u*(size-2),v*(size-2),'#fff3b8',2);
      if(t*12%1<.11)dot(g,u*(size+3),v*(size+3),'#ffba77',2);
    }
  }
  g.restore();
}
