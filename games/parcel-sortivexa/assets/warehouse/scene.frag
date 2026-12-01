precision mediump float;
uniform vec4 uMaterial;
uniform float uTime;
varying vec3 vNormal;
varying vec2 vUv;
varying vec3 vWorld;

void main() {
    vec3 n = normalize(vNormal);
    vec3 light = normalize(vec3(-0.47, 0.31, 0.86));
    vec3 eye = vec3(0.0, 0.6, 0.8);
    float paper = step(0.5,uMaterial.a) * (1.0-step(1.5,uMaterial.a));
    float metal = step(1.5,uMaterial.a) * (1.0-step(2.5,uMaterial.a));
    float belt = step(2.5,uMaterial.a);
    float fiber = sin(vUv.y*287.0 + 1.2*sin(vUv.x*179.0));
    float brushing = sin(vUv.x*235.0 + sin(vUv.y*31.0));
    float edge = min(min(vUv.x,vUv.y),min(1.0-vUv.x,1.0-vUv.y));
    float ao = 0.91 + 0.09*smoothstep(0.0,0.12,edge);
    vec3 normal = normalize(n + paper*0.035*vec3(fiber,0.5*brushing,0.0));
    vec3 base = uMaterial.rgb * (1.0 + 0.032*paper*fiber + 0.024*metal*brushing);
    float diffuse = max(dot(normal,light),0.0);
    float rough = mix(16.0,48.0,metal) + 3.0*brushing;
    float spec = pow(max(dot(normal,normalize(light+eye)),0.0),rough);
    float rim = pow(1.0-clamp(dot(normal,eye),0.0,1.0),3.0);
    float seam = smoothstep(0.88,0.985,fract(vWorld.y*0.045-uTime*1.35));
    float sweep = 1.0 - smoothstep(0.02,0.14,abs(fract(vWorld.y*0.004-uTime*0.35+vWorld.x*0.0009)-0.5));
    vec3 color = base * (0.64+0.47*diffuse) * ao;
    color += spec * mix(vec3(0.11),vec3(0.34,0.39,0.40),metal) + rim*0.07;
    color += belt*vec3(0.11,0.23,0.19)*(0.44*seam+0.32*sweep)*max(normal.z,0.0);
    gl_FragColor = vec4(color,1.0);
}
