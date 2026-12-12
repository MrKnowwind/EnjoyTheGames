// Indexed by faction and sprite coat. Basic attacks usually carry CLASSIC.
const tech={
  14:['ram','#ff7339'],0:['ram','#68ddeb'],1:['pulse','#80bcff'],2:['magnet','#61efff'],3:['wheel','#fead59'],
  4:['piston','#67cfff'],5:['salvo','#80f6fa'],6:['blade','#bcbbff'],7:['piston','#ffb561'],
  8:['coil','#79efff'],9:['twin','#61e8d6'],10:['packet','#82ffd5'],11:['rail','#abffef'],
  12:['ram','#84aaff'],13:['coil','#bba3ff'],15:['wheel','#fa6046'],18:['claw','#74e7c2'],
  19:['tracer','#ffdd8c'],20:['ram','#ffd479'],24:['salvo','#ffad56'],25:['tracer','#74e0ff']
};
const magic={
  0:['blade','#cea1ff'],1:['arrow','#ffbc64'],2:['ice','#a6deff'],3:['petal','#ffaacc'],
  4:['eclipse','#fa8f61'],5:['twin','#ad78ef'],6:['blade','#bcbbff'],7:['ember','#ff8437'],
  8:['petal','#97efa3'],9:['gale','#8afae0'],10:['iceBlade','#a9dffa'],11:['fang','#d0f66e'],
  12:['axe','#ff504e'],13:['sun','#ffdc81'],14:['bind','#cf96fd'],15:['star','#f4c1ff'],
  16:['meteor','#ff9963'],17:['star','#ffec9d'],19:['claw','#dbc2ae'],23:['thorn','#f796cc'],
  24:['void','#c794ff'],26:['rock','#ddab79'],28:['blade','#ffa4a2']
};
const white='#fff6df';

function sweep(ctx,r,phase,tone,tilt) {
  ctx.save();
  ctx.rotate(tilt);
  const top=r*(1.4*phase-.74);
  ctx.beginPath();
  ctx.moveTo(-r*.45,top-r*.81);
  ctx.quadraticCurveTo(r*1.6,top-r*.3,r*.12,top+r);
  ctx.quadraticCurveTo(r*.81,top-r*.17,-r*.45,top-r*.81);
  ctx.fillStyle=tone;ctx.fill();
  ctx.beginPath();ctx.moveTo(-r*.19,top-r*.73);
  ctx.quadraticCurveTo(r*1.32,top-r*.25,r*.16,top+r*.93);
  ctx.strokeStyle=white;ctx.lineWidth=1;ctx.stroke();
  ctx.restore();
}

export function makeStrikes(ctx,{line,rect,oval,diamond,stamp,discharge,reduced}) {
  function melee(style,color,r,p) {
    switch(style) {
      case 'ram': case 'piston': case 'rock':
        for(const d of [-1,1]) {
          line(-r*.75,d*r*.6,r*.31,d*r*.38,color,2);
          line(r*.31,d*r*.38,r*.54,0,white,1.5);
        }
        if(style==='rock') stamp('debris',0,2,r*2);
        else if(style==='ram') rect(r*.58,-r*.51,2,r,color);
        else {rect(-r,-2,r*1.6,4,color); rect(-r,-1,r*1.5,1,white)}
        break;
      case 'wheel':
        for(let i=0;i<8;i++) {
          const a=i*Math.PI/4+p*3;
          line(Math.cos(a)*r*.53,Math.sin(a)*r*.53,Math.cos(a+.32)*r*.84,Math.sin(a+.32)*r*.84,color,2);
        }
        oval(0,0,r*.54,r*.54,white);
        break;
      case 'claw': case 'fang': case 'twin':
        for(let i=0;i<(style==='claw'?3:2);i++) {
          line(-8,i*4-9,8,i*4+3,color,2);
          line(-2,i*4-5,8,i*4+3,white);
        }
        if(style==='fang') stamp('venom',7,5,12);
        if(style==='twin') line(-9,9,9,-6,color,2);
        break;
      case 'void':
        for(let i=0;i<3;i++) oval(0,i*4-4,r*(.48+i*.21),3,color);
        diamond(0,0,5,white);
        break;
      default:
        if(style==='iceBlade') stamp('ice',5,1,17);
        if(style==='gale') sweep(ctx,r*.75,p,'#78bdf8',-.8);
        if(style==='sun') diamond(3,0,r*.9,white);
        sweep(ctx,style==='axe'?r*1.44:r,p,color,style==='axe'?-.54:.28);
    }
  }

  return function draw(fx,t) {
    const {actor,side,x,y,toX,toY,kind,seed}=fx;
    // The second projectile in an orbital volley has no coat in the combat event.
    const secondary=kind==='ARROW'&&side===0&&actor===-1;
    const profile=secondary?tech[5]:(side===0?tech:magic)[actor];
    if(!profile) return false;
    const [style,color]=profile;
    const dx=toX-x,dy=toY-y;
    const p=1-(1-t)**3;
    ctx.globalAlpha=kind==='SWING'?(1-t)**.63:.98;
    if(kind==='SWING') {
      ctx.translate(x+(dx<0?-1:1)*(8+p*7),y-13+dy*.28);
      ctx.scale(dx<0?-1:1,1);
      if(actor===6) {
        for(const d of [-1,1]) line(-7,d*6,9,0,d===1?'#99e4ff':'#edbcff',1.7);
        diamond(10,0,3,white);
      } else if(side===0&&actor===14) {
        stamp('ember',2,0,17);
        for(const d of [-1,1]) line(-8,d*6,8,d*3,color,2);
      } else if(side===1&&actor===28) {
        sweep(ctx,15,p,color,-.92);
        line(-9,7,11,-8,white,1.15);
      } else melee(style,color,8+6*p,reduced()?.5:p);
      return true;
    }
    const lift=style==='meteor'?29:kind==='RUNE'?10:0;
    const tail=Math.max(0,t-(style==='rail'?.55:kind==='ARROW'?.28:.17));
    const px=x+dx*t,py=y-13+dy*t-Math.sin(Math.PI*t)*lift;
    const sx=x+dx*tail,sy=y-13+dy*tail-Math.sin(Math.PI*tail)*lift;
    const angle=Math.atan2(dy-Math.PI*lift*Math.cos(Math.PI*t),dx);
    if(style==='coil') {
      discharge(ctx,sx,sy,px,py,seed,t*.6,actor===13?'astral':'plasma',reduced(),.74);
    } else {
      line(sx,sy,px,py,color+'70',style==='rail'?4:3);
      line(sx,sy,px,py,color,1.2);
    }
    ctx.translate(px,py);ctx.rotate(angle);
    switch(style) {
      case 'salvo': case 'pulse': case 'tracer': case 'rail': case 'arrow':
        rect(-6,-1,9,2,white);
        if(style==='salvo'&&!secondary) for(const d of [-1,1]) rect(-11,d*3,7,1,color);
        if(style==='pulse') oval(-4,0,2,4,color);
        if(style==='rail') rect(-15,0,18,1,white);
        if(style==='arrow') for(const d of [-1,1]) line(3,0,-2,d*3,color,1.5);
        break;
      case 'meteor': case 'ember':
        stamp(style==='meteor'?'flame':'ember',0,0,style==='meteor'?21:15,16,Math.PI/2);
        rect(-2,-1,4,2,white);break;
      case 'eclipse':
        oval(0,0,5,5,color,2);rect(-3,-3,6,6,'#301f42');oval(0,0,8,2,white);break;
      case 'ice': case 'thorn':
        for(const d of [-1,1]) line(-7,0,0,d*3,color,2);
        line(-5,0,5,0,white,1.4);diamond(1,0,3,color);break;
      case 'bind': case 'packet':
        for(let i=0;i<3;i++) diamond(-5*i,0,4-i,color);
        if(style==='packet') rect(-2,-2,4,4,white);
        break;
      case 'magnet': case 'coil':
        oval(0,0,4,4,color,1.4);
        if(style==='magnet') oval(0,0,2,7,white);
        diamond(0,0,2,white);break;
      case 'star': case 'petal':
        if(!reduced()) ctx.rotate(t*4);
        if(style==='petal') stamp(actor===3?'petals':'bloom',0,0,16);
        else {diamond(0,0,5,color,1.7);rect(-7,0,15,1,white);rect(0,-6,1,13,white)}
        break;
      default: diamond(0,0,4,color);
    }
    return true;
  };
}
