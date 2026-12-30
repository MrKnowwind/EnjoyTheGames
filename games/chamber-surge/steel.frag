#version 300 es
precision highp float;
in vec3 p,n,albedo,m;
in vec2 tex,localXY;
uniform sampler2D steel;
uniform vec4 flash,effect;
uniform vec3 roundColor;
out vec4 pixel;
vec3 direct(vec3 v,vec3 l,vec3 base,float rough){
    vec3 h=normalize(v+l);
    float nl=max(dot(n,l),0.),nv=max(.01,dot(n,v)),nh=max(dot(n,h),0.);
    float a=rough*rough;
    float den=nh*nh*(a*a-1.)+1.;
    float D=a*a/(3.14159*den*den);
    float k=(rough+1.)*(rough+1.)*.125;
    vec3 f=mix(vec3(.04),base,m.x);
    f+=(1.-f)*pow(1.-clamp(dot(v,h),0.,1.),5.);
    return nl*((1.-f)*(1.-m.x)*base+.25*f*D/(mix(nl,1.,k)*mix(nv,1.,k)));
}
float cloud(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    vec4 h=fract(sin(dot(i,vec2(41.,289.))+vec4(0.,41.,289.,330.))*43758.54);
    return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}
void main(){
    if(effect.x==7.){pixel=vec4(roundColor+effect.y*.16,effect.y);return;}
    if(effect.x==1.){pixel=vec4(.008,.021,.033,.76*(1.-smoothstep(15.,29.,p.y))*(1.-smoothstep(.2,.89,length(localXY))));return;}
    vec3 v=normalize(vec3(0.,0.,2.2)-p);
    float grain=texture(steel,tex*3.).r;
    vec3 base=albedo*grain;
    if(effect.x==6. && m.z>0. && effect.w>0.)base=roundColor;
    if(effect.x==8.){
        float shell=pow(1.-abs(dot(n,v)),2.);
        pixel=vec4(roundColor,effect.y*(.14+shell));
        return;
    }
    vec3 lamp=vec3(0.,floor((p.y+3.)/6.)*6.,8.)-p;
    vec3 fire=flash.xyz-p;
    float r=m.y+.13*(1.-grain);
    vec3 color=base*(.23+.17*n.z)+vec3(.003,.007,.012);
    color+=direct(v,normalize(lamp),base,r)*vec3(1.9,2.6,3.);
    color+=direct(v,normalize(vec3(-.5,-1.,.68)),base,r)*vec3(2.2,1.75,1.38);
    color+=direct(v,normalize(fire),base,r)*flash.w*vec3(6.,2.,.46)/(.25+dot(fire,fire));
    float rim=pow(1.-max(0.,dot(n,v)),3.);
    color+=rim*vec3(.012,.091,.15);
    float strip=abs(mod(p.y+3.,6.)-3.);
    float wall=abs(abs(p.x)-6.82);
    color*=.46+.54*exp(-.48*strip);
    color+=vec3(.002,.37,.62)*exp(-2.6*strip-1.9*wall-1.35*max(0.,abs(p.z-3.9)-1.2));
    color+=vec3(.01,.34,.53)*exp(-4.8*abs(abs(p.x)-5.4)-p.z*p.z*3.);
    color+=vec3(.03,.32,.52)*exp(-2.*strip-1.9*abs(p.z-9.18)-max(abs(p.x)-2.,0.));
    color+=base*m.z*2.2*(1.+.16*sin(4.*effect.z+p.y));
    if(effect.x==3.)color=mix(color,vec3(.03,.73,1.6),.54)+rim*vec3(.47,1.,1.);
    if(effect.x==4.)color+=vec3(1.8,.18,.006)*(.72+.44*sin(effect.z*17.+p.x*8.+p.z*4.));
    if(effect.x==5.)color+=vec3(.36,.025,.55);
    color+=effect.y*1.6;
    color=mix(color,vec3(.012,.091,.16),smoothstep(6.,56.,length(p))*.69);
    color=max(color,vec3(.0001));
    vec3 mapped=(color*(2.51*color+.03))/(color*(2.43*color+.59)+.14);
    vec3 rgb=pow(mapped,vec3(.4545));
    if(p.y>11.){
        vec2 ray=(p.xz-vec2(0.,2.2))*22./p.y;
        vec2 drift=vec2(.18,-.095)*effect.z;
        float w=cloud(ray*.37+drift);
        w=.69*w+.31*cloud(ray*1.12-drift+w);
        float depth=p.y+4.*(w-.5);
        float haze=smoothstep(13.,31.,depth);
        if(effect.x>=2. && effect.x<=5. && m.z>0.) haze=smoothstep(22.,34.,depth);
        vec3 mist=vec3(.004,.008,.015)+vec3(.052,.075,.093)*w*w;
        rgb=mix(rgb,mist,haze);
    }
    pixel=vec4(rgb,1.);
}


