#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in vec3 base;
layout(location=4) in vec3 material;
layout(location=5) in float bone;
uniform vec3 gait;
uniform mat4 model,vp;
uniform vec4 effect;
out vec3 p,n,albedo,m;
out vec2 tex,localXY;
// Rotate a rigid leg segment between its bind and solved directions.
vec3 swing(vec3 v,vec3 a,vec3 b){
    a=normalize(a); b=normalize(b);
    vec3 k=cross(a,b);
    return v+cross(k,v)+cross(k,cross(k,v))/(1.+dot(a,b));
}
void main(){
    vec3 local=position;
    vec3 norm=normal;
    if(effect.x>=2. && effect.x<=5.){
        float beat=gait.x*6.283185;
        vec3 shift=vec3(.046*sin(beat),.034*cos(beat*2.)+effect.y*.11,
                        .04+.052*sin(beat*2.)-.1*gait.y-.22*gait.z);
        shift.z+=.048*position.x*sin(beat)+.036*position.y*cos(beat*2.);
        if(abs(bone)<.5){
            local+=shift;
            // Paired ivory mandibles close during a dive and snap apart on contact.
            if(position.y<-.64 && position.z<1.05 && albedo.r>.9 && albedo.b>.23){
                float bite=.21*sin(beat*.5)-.38*gait.y+.32*gait.z;
                float angle=sign(position.x)*bite;
                mat2 jaw=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
                vec2 pivot=vec2(sign(position.x)*.52,-.74);
                local.xy=pivot+jaw*(position.xy-pivot)+shift.xy;
                norm.xy=jaw*normal.xy;
            }
        }else{
            float side=sign(bone), j=mod(abs(bone)-1.,3.);
            float y=j*.65-.62;
            vec3 hip=vec3(side*.55,y*.64,.85);
            vec3 knee=vec3(side*(1.42+.18*mod(j,2.)),y,1.22-j*.15);
            vec3 foot=vec3(side*1.79,y*1.8,0.);
            float phase=fract(gait.x+.5*(j+step(0.,side)));
            float lift=clamp((phase-.58)/.42,0.,1.);
            float stride=1.72*(phase-.29-smoothstep(0.,1.,lift));
            vec3 end=foot+vec3(-side*.25*gait.y,stride,.42*sin(lift*3.14159)+.51*gait.y);
            vec3 start=hip+shift;
            vec3 axis=normalize(end-start);
            float d=length(end-start);
            float a=length(knee-hip), b=length(foot-knee);
            float along=(a*a-b*b+d*d)/(2.*d);
            vec3 bend=knee-hip;
            vec3 joint=start+axis*along+normalize(bend-axis*dot(axis,bend))*sqrt(max(.001,a*a-along*along));
            bool lower=abs(bone)>3.5 && abs(bone)<6.5;
            vec3 oldDir=lower?foot-knee:hip-knee;
            vec3 newDir=lower?end-joint:start-joint;
            local=joint+swing(position-knee,oldDir,newDir);
            norm=swing(normal,oldDir,newDir);
        }
    }
    vec4 pos=model*vec4(local,1.);
    p=pos.xyz;
    n=normalize(mat3(model)*norm);
    albedo=base;
    m=material;
    tex=uv; localXY=position.xy;
    gl_Position=vp*pos;
}


