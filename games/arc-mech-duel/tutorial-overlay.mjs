function visibleViewport() {
  const viewport={left:0,top:0,right:innerWidth,bottom:innerHeight};
  if (frameElement) {
    const frame=frameElement.getBoundingClientRect();
    viewport.left=Math.max(0,-frame.left);
    viewport.top=Math.max(0,-frame.top);
    viewport.right=Math.min(innerWidth,parent.innerWidth-frame.left);
    viewport.bottom=Math.min(innerHeight,parent.innerHeight-frame.top);
  }
  return viewport;
}

function intersect(a,b) {
  return {
    left:Math.max(a.left,b.left), top:Math.max(a.top,b.top),
    right:Math.min(a.right,b.right), bottom:Math.min(a.bottom,b.bottom),
  };
}

function position(element,x,y,width,height) {
  element.style.left=x+'px';
  element.style.top=y+'px';
  if (width!==undefined) element.style.width=width+'px';
  if (height!==undefined) element.style.height=height+'px';
}

export function makeTutorialOverlay(layer,dismiss) {
  const mask=layer.querySelector('#tutorial-mask');
  const outlines=layer.querySelector('#tutorial-outlines');
  const pointer=layer.querySelector('#tutorial-pointer');
  const guide=layer.querySelector('#tutorial-guide');
  const progress=layer.querySelector('#tutorial-progress');
  const message=layer.querySelector('#tutorial-text');
  const skip=layer.querySelector('#tutorial-dismiss');
  let targets=[], highlights=[], frame=0;

  function place() {
    if (layer.hidden) return;
    const view=visibleViewport();
    if (view.bottom<=view.top || view.right<=view.left) return;
    const popup=layer.parentElement.matches('dialog')?layer.parentElement:null;
    const hitArea=popup?intersect(view,popup.getBoundingClientRect()):view;
    const holes=highlights.map(target=>{
      const {left,top,right,bottom}=target.getBoundingClientRect();
      return intersect({left:left-1,top:top-1,right:right+1,bottom:bottom+1},hitArea);
    }).filter(hole=>hole.right>hole.left && hole.bottom>hole.top);
    const cuts=holes.map(({left,top,right,bottom})=>'M'+left+' '+top+'H'+right+'V'+bottom+'H'+left+'Z');
    mask.style.clipPath='path(evenodd,"M0 0H'+innerWidth+'V'+innerHeight+'H0Z '+cuts.join(' ')+'")';
    outlines.replaceChildren(...holes.map(({left,top,right,bottom})=>{
      const border=document.createElement('i');
      position(border,left,top,right-left,bottom-top);
      return border;
    }));
    const first=holes[0];
    const point=targets.map(target=>intersect(target.getBoundingClientRect(),hitArea))
      .find(rect=>rect.right>rect.left && rect.bottom>rect.top);
    pointer.hidden=!point;
    if (point) {
      const x=Math.max(point.left+8,point.right-13);
      position(pointer,x,point.bottom-7);
    }
    const width=Math.min(310*parseFloat(getComputedStyle(guide).fontSize)/13.44,view.right-view.left-20);
    const left=Math.min(...holes.map(hole=>hole.left));
    const right=Math.max(...holes.map(hole=>hole.right));
    const top=Math.min(...holes.map(hole=>hole.top));
    const bottom=Math.max(...holes.map(hole=>hole.bottom));
    const sideWidth=first?left-view.left-22:0;
    guide.style.width=(sideWidth>=160 && top-view.top<130?Math.min(width,sideWidth):width)+'px';
    const height=guide.offsetHeight, guideWidth=guide.offsetWidth;
    const below=first && top-view.top<height+20 && bottom+height+20<=view.bottom;
    const beside=first && !below && top-view.top<height+20 && sideWidth>=160;
    const x=beside?left-guideWidth-12:first?(left+right-guideWidth)/2:view.left+10;
    const y=beside?first.top:first?(below?bottom+17:top-height-14):view.top+10;
    const guideX=Math.max(view.left+10,Math.min(view.right-guideWidth-10,x));
    const guideY=Math.max(view.top+8,Math.min(view.bottom-height-8,y));
    guide.dataset.tail=first?(beside?'right':guideY+height<=top?'down':guideY>=bottom?'up':''):'';
    if (point) guide.style.setProperty('--tail-x',Math.max(14,Math.min(guideWidth-19,(point.left+point.right)/2-guideX-4))+'px');
    position(guide,guideX,guideY);
  }

  function refresh() {
    if (!frame && !layer.hidden) frame=requestAnimationFrame(()=>{
      frame=0;
      place();
    });
  }
  window.addEventListener('resize',refresh);
  window.addEventListener('scroll',refresh,{capture:true,passive:true});
  if (frameElement) parent.addEventListener('scroll',refresh,{passive:true});
  document.addEventListener('keydown',event=>{
    if (layer.hidden) return;
    if (event.key==='Escape' && layer.parentElement===document.body) {
      event.preventDefault();
      dismiss();
    }
    if (event.key!=='Tab') return;
    event.preventDefault();
    const choices=[...targets,skip];
    const index=choices.indexOf(document.activeElement);
    const next=index<0?0:(index+(event.shiftKey?-1:1)+choices.length)%choices.length;
    choices[next].focus();
  });
  skip.onclick=dismiss;

  return {
    show(label,text,controls,container=document.body,regions=controls) {
      const changed=layer.hidden || controls.length!==targets.length ||
        controls.some((control,index)=>control!==targets[index]);
      if (layer.parentElement!==container) container.append(layer);
      targets=controls;
      highlights=regions;
      layer.hidden=false;
      if (progress.textContent!==label) progress.textContent=label;
      if (message.textContent!==text) message.textContent=text;
      const first=targets[0];
      if (changed) {
        const view=visibleViewport(), target=first.getBoundingClientRect();
        if (target.top<view.top+10 || target.bottom>view.bottom-12) {
          first.scrollIntoView({block:'center',inline:'nearest'});
        }
        first.focus({preventScroll:true});
      }
      place();
    },
    hide() {
      layer.hidden=true;
      if (layer.parentElement!==document.body) document.body.append(layer);
    },
  };
}
