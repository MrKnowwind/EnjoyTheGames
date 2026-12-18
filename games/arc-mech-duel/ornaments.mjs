// Draw the enamel badges at native resolution so OS emoji fonts never affect the HUD.
const badges = {
  CLEAR: [
    '       3       ','       4       ','  4    2    4  ','   3  111  3   ',
    '     23332     ','    2344332    ','   134443321   ','342134433221243',
    '   133332221   ','    2332221    ','     12211     ','   3  111  3   ',
    '  4    2    4  ','       4       ','       3       '],
  THUNDERSTORM: [
    '               ','      333      ','     34443     ','    3322333    ',
    '  33322222333  ',' 3422222111233 ','342221155511123','322211554111122',
    ' 1111555111111 ','    355555  3  ','  3    55  2   ',' 2    55     3 ',
    '     55  3  2  ','    5   2      ','               '],
  SANDSTORM: [
    '               ','        333    ','       4   3   ','       2   3   ',
    '   23333332    ',' 2          22 ','333333333333  3','            33 ',
    '  23333332     ','      2  32  2 ','  2     23     ','     2332  22  ',
    '  222   22222  ','233333333333332','               '],
  ECLIPSE: [
    '       4       ','     33333     ','   332111233   ','  42111111123  ',
    '  31111111113  ',' 3211111111123 ',' 3111111111113 ','431111111111134',
    ' 3111111111113 ',' 3211111111124 ','  31111111124  ','  23111111244  ',
    '   332112344   ','     33444     ','       4       ']
};
export function weatherBadge(kind) {
  const colors={
    CLEAR:['9b511f','ec9029','ffd04f','fff9b1'],
    THUNDERSTORM:['344477','618cd1','91deff','efffff','ffe179'],
    SANDSTORM:['9e5637','db8c44','ffd580','fff0c4'],
    ECLIPSE:['17102d','84368c','ff8187','ffed9e']
  };
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=15;
  const g=canvas.getContext('2d');
  badges[kind].forEach((row,y)=>[...row].forEach((value,x)=>{
    if(value===' ')return;
    g.fillStyle='#'+colors[kind][Number(value)-1];
    g.fillRect(x,y,1,1);
  }));
  return canvas;
}

// A separate engraved sky chart for the space around the board.
export function backdrop() {
  const c=document.createElement('canvas');
  c.width=640;c.height=360;
  const g=c.getContext('2d');
  const dot=(x,y,color,w=1,h=1)=>{
    g.fillStyle='#'+color;g.fillRect(Math.round(x),Math.round(y),w,h);
  };
  let seed=449;
  const rand=n=>(seed=seed*16807%2147483647)*n/2147483647;
  dot(0,0,'0c1020',640,360);
  for(let y=0;y<360;y+=8)for(let x=0;x<640;x+=8){
    dot(x,y,rand(2)<1?'101527':'0f1425',8,8);
    dot(x,y,'171d30');
  }
  for(const side of [-1,1]){
    const cx=320+side*308;
    const tone=side<0?'294258':'433055';
    for(let i=0;i<2400;i++){
      const x=rand(280),y=rand(360);
      if(rand(300)>x)dot(320+side*x,y,side<0?'182337':'211932',rand(12),1);
    }
    for(const r of [37,41,66,73,76,104,126,129,175]){
      for(let j=0;j<r*7;j++){
        const a=j/(r*7)*Math.PI*2;
        if(r===104&&j%32>22)continue;
        dot(cx+Math.cos(a)*r,180+Math.sin(a)*r,r===73?tone:'1d2236');
      }
    }
    for(let j=0;j<96;j++){
      const a=j*Math.PI/48;
      for(let r=76;r<(j%8?79:86);r++)dot(cx+Math.cos(a)*r,180+Math.sin(a)*r,tone);
      if(j%8===0){
        const x=cx+Math.cos(a)*104,y=180+Math.sin(a)*104;
        for(let k=-4;k<=4;k++)dot(x-4+Math.abs(k),y+k,tone,9-2*Math.abs(k));
        dot(x,y,'93795b');
      }
    }
  }
  for(let i=0;i<760;i++){
    const x=rand(640),y=rand(360);
    dot(x,y,i%4?'292d40':'414058');
    if(i%37===0){dot(x-2,y,'645340',5);dot(x,y-2,'645340',1,5);dot(x,y,'bba073')}
  }
  return 'url('+c.toDataURL()+')';
}

// Engraved faction insignia. The bronze inlay is shared, the cores use different cuts.
export function insignia(arcane) {
  const c=document.createElement('canvas');
  c.width=128;c.height=54;
  const g=c.getContext('2d');
  const ink='#090c1b',metal='#745440',gold='#d39b57',light='#ffe1a2';
  const [shade,mid,glint,white]=arcane?
    ['#392357','#8351ad','#df9aff','#ffecff']:['#163954','#337ea2','#72eaff','#eaffff'];
  const p=(x,y,color,w=1,h=1)=>{
    g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h);
  };
  const gem=(x,y,w,h)=>{
    for(let i=-h;i<=h;i++){
      const n=Math.round((1-Math.abs(i)/h)*w);
      p(x-n-1,y+i,ink,2*n+3);
      p(x-n,y+i,i<0?glint:mid,n+1);
      p(x+1,y+i,i<0?mid:shade,n);
      p(x,y+i,i<0?white:glint);
    }
  };
  const ring=(r,color)=>{
    for(let j=0;j<r*8;j++)p(64+r*Math.cos(j*Math.PI/(4*r)),25+r*Math.sin(j*Math.PI/(4*r)),color);
  };
  for(const side of [-1,1]){
    for(let j=0;j<4;j++){
      const span=45-7*j;
      for(let i=0;i<span;i++){
        const y=20+j*4-Math.floor(i*.23)-Math.max(0,i-span+7);
        const x=64+side*(i+13);
        const h=Math.ceil((span-i)*6/span);
        p(x,y,ink,1,h+2);
        p(x,y+1,arcane?mid:metal,1,h);
        p(x,y+1,i%12===0?light:arcane?glint:gold);
        if(h>3)p(x,y+3,shade,1,h-3);
      }
    }
    gem(64+side*35,20,3,5);
    gem(64+side*51,25,1,2);
    for(let i=0;i<10;i++)p(64+side*(35+i),28-i*.3,metal);
    for(let i=0;i<10;i++)p(64+side*24,28+i,i%2?metal:gold);
    gem(64+side*24,39,2,3);
    for(let i=0;i<12;i++)p(64+side*(41+i),34+Math.floor(i/4),i%4?shade:mid);
  }
  for(let r=17;r>0;r--)ring(r,ink);
  for(const [r,col] of [[18,metal],[17,gold],[15,shade],[14,mid],[12,metal]])ring(r,col);
  if(arcane){
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      gem(64+Math.cos(a)*16,25+Math.sin(a)*16,2,j%2?3:5);
    }
    for(let i=0;i<14;i++)for(const s of [-1,1]){
      p(64+s*(9-i*.5),25-i,light);
      p(64+s*(9-i*.5),25+i,gold);
    }
    gem(64,25,6,14);
    gem(64,25,3,7);
  }else{
    for(let i=-16;i<=16;i++)for(let j=-16;j<=16;j++){
      const r=Math.hypot(i,j),a=Math.atan2(j,i);
      const tooth=Math.cos(a*12)>.1;
      if(r>7&&r<(tooth?15:12))p(64+i,25+j,r>(tooth?13.6:10.8)?(j<0?light:gold):j<0?gold:metal);
    }
    ring(7,ink);ring(6,mid);ring(5,glint);
    gem(64,25,3,4);
  }
  for(let j=0;j<5;j++)p(64,44+j,j%2?metal:light);
  gem(64,49,2,3);
  return 'url('+c.toDataURL()+')';
}
