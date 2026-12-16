// GLES uses integer handles and client-side buffers. WebGL needs object
// handles, typed arrays and bound GPU buffers even for static meshes.
export class NativeBuffer {
  constructor(size){this.data=new Uint8Array(size);this.cursor=0}
  asFloatBuffer(){this.data=new Float32Array(this.data.buffer);return this}
  asShortBuffer(){this.data=new Uint16Array(this.data.buffer);return this}
  put(v){
    if(typeof v==='number')this.data[this.cursor++]=v;
    else {this.data.set(v,this.cursor);this.cursor+=v.length}
    return this;
  }
  clear(){this.cursor=0}
  rewind(){this.cursor=0}
  flip(){this.end=this.cursor;this.cursor=0}
  limit(){return this.end??this.data.length}
  position(n){if(n!==undefined)this.cursor=n;return this.cursor}
}

export function graphics(canvas,version){
  const gl=canvas.getContext(version,{alpha:false,antialias:true});
  if(!gl)throw Error('浏览器无法启动 '+version);
  const textures=[],buffers=[];
  function bind(target,buf){
    if(!buf.gpu){
      buf.gpu=gl.createBuffer();
      gl.bindBuffer(target,buf.gpu);
      gl.bufferData(target,buf.data,gl.STATIC_DRAW);
    }else gl.bindBuffer(target,buf.gpu);
  }
  const api={
    getShaderiv(s,k,a,i){a[i]=+gl.getShaderParameter(s,k)},
    getProgramiv(s,k,a,i){a[i]=+gl.getProgramParameter(s,k)},
    genTextures(n,ids,o){for(let i=0;i<n;i++)ids[o+i]=textures.push(gl.createTexture())},
    genBuffers(n,ids,o){for(let i=0;i<n;i++)ids[o+i]=buffers.push(gl.createBuffer())},
    bindTexture(t,id){gl.bindTexture(t,textures[id-1])},
    bindBuffer(t,id){gl.bindBuffer(t,buffers[id-1])},
    texImage2D(t,l,f,w,h,b,fmt,type,buf){gl.texImage2D(t,l,f,w,h,b,fmt,type,buf?.data??null)},
    texSubImage2D(t,l,x,y,w,h,fmt,type,buf){gl.texSubImage2D(t,l,x,y,w,h,fmt,type,buf.data)},
    bufferData(t,n,buf,usage){gl.bufferData(t,buf.data.subarray(0,n/4),usage)},
    uniform4fv(loc,count,v,o){gl.uniform4fv(loc,v.subarray(o,o+4*count))},
    vertexAttribPointer(i,n,type,norm,stride,buf){
      if(typeof buf==='number')gl.vertexAttribPointer(i,n,type,norm,stride,buf);
      else {
        bind(gl.ARRAY_BUFFER,buf);
        gl.vertexAttribPointer(i,n,type,norm,stride,4*buf.position());
      }
    },
    drawElements(mode,n,type,buf){
      bind(gl.ELEMENT_ARRAY_BUFFER,buf);
      gl.drawElements(mode,n,type,0);
    }
  };
  return new Proxy(api,{get(target,key){
    if(!(key in target))target[key]=typeof gl[key]==='function'?gl[key].bind(gl):gl[key];
    return target[key];
  }});
}
