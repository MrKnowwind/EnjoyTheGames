attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec2 aUv;
uniform vec3 uCenter;
uniform vec3 uSize;
uniform vec2 uYaw;
uniform vec2 uPitch;
uniform vec2 uViewport;
varying mediump vec3 vNormal;
varying mediump vec2 vUv;
varying mediump vec3 vWorld;

vec3 rotatePart(vec3 point) {
    vec3 tilted = vec3(point.x, point.y*uPitch.x-point.z*uPitch.y,
                       point.y*uPitch.y+point.z*uPitch.x);
    return vec3(tilted.x*uYaw.x-tilted.y*uYaw.y, tilted.x*uYaw.y+tilted.y*uYaw.x, tilted.z);
}

void main() {
    vec3 world = uCenter + rotatePart(aPosition * uSize);
    float height = world.y * 0.8 - world.z * 0.6;
    float depth = world.y * 0.6 + world.z * 0.8;
    gl_Position = vec4(world.x / 200.0 - 1.0, 1.0 - 2.0*(height-uViewport.x)/uViewport.y,
                       0.82 - depth*0.0016, 1.0);
    vWorld = world;
    vNormal = rotatePart(aNormal / max(uSize, vec3(0.1)));
    vUv = aUv;
}
