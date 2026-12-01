#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec3 vWorld;
in vec3 vNormal;
in vec2 vUv;
uniform sampler2DArray uBase;
uniform sampler2DArray uNormal;
uniform sampler2DArray uSurface;
uniform vec2 uRepeat;
uniform float uLayer;
uniform float uShadow;
out vec4 outColor;

void main() {
    if (uShadow > 0.0) {
        float alpha = pow(max(1.0 - length(vUv * 2.0 - 1.0), 0.0), 1.75);
        alpha *= uShadow;
        outColor = vec4(vec3(0.11, 0.17, 0.13) * alpha, alpha);
        return;
    }

    vec3 normal = normalize(vNormal);
    vec3 view = normalize(vec3(0.0, 0.64, 0.7684));
    vec2 uv = vUv * uRepeat;
    vec3 dx = dFdx(vWorld);
    vec3 dy = dFdy(vWorld);
    vec2 tx = dFdx(uv);
    vec2 ty = dFdy(uv);
    float determinant = tx.x * ty.y - ty.x * tx.y;
    vec3 tangent = (dx * ty.y - dy * tx.y) * sign(determinant);
    vec3 bitangent = (dy * tx.x - dx * ty.x) * sign(determinant);
    tangent -= normal * dot(normal, tangent);
    bitangent -= normal * dot(normal, bitangent);
    tangent *= inversesqrt(max(dot(tangent, tangent), 1e-12));
    bitangent *= inversesqrt(max(dot(bitangent, bitangent), 1e-12));
    mat3 tbn = mat3(tangent, bitangent, normal);

    vec4 surface = texture(uSurface, vec3(uv, uLayer));
    if (uLayer == 2.0 || uLayer == 4.0 || uLayer == 5.0) {
        vec2 angle = vec2(dot(tangent, view), dot(bitangent, view));
        uv -= angle * ((surface.a - 0.5) * 0.028 / max(dot(normal, view), 0.35));
        surface = textureGrad(uSurface, vec3(uv, uLayer), tx, ty);
    }
    vec3 mapped = textureGrad(uNormal, vec3(uv, uLayer), tx, ty).xyz * 2.0 - 1.0;
    normal = normalize(tbn * vec3(mapped.xy * 0.69, max(0.1, mapped.z)));
    vec3 albedo = pow(textureGrad(uBase, vec3(uv, uLayer), tx, ty).rgb, vec3(2.2));

    vec3 light = normalize(vec3(-0.48, 0.89, 0.40));
    vec3 halfVector = normalize(light + view);
    float ndl = max(dot(normal, light), 0.0);
    float ndh = max(dot(normal, halfVector), 0.0);
    float ndv = max(dot(normal, view), 0.02);
    float roughness = clamp(surface.g, 0.15, 0.92);
    float a = roughness * roughness;
    float a2 = a * a;
    float d = ndh * ndh * (a2 - 1.0) + 1.0;
    float distribution = a2 / max(3.14159 * d * d, 0.001);
    float k = (roughness + 1.0) * (roughness + 1.0) * 0.125;
    float geometry = ndl / mix(ndl, 1.0, k) * ndv / mix(ndv, 1.0, k);
    vec3 reflectance = mix(vec3(0.045), albedo, surface.b);
    vec3 fresnel = reflectance + (1.0 - reflectance) * pow(1.0 - max(dot(halfVector, view), 0.0), 5.0);
    vec3 specular = fresnel * min(2.2, distribution * geometry / max(4.0 * ndl * ndv, 0.001));
    float sky = 0.5 + 0.5 * normal.y;
    vec3 ambient = mix(vec3(0.38, 0.45, 0.50), vec3(0.79, 0.82, 0.75), sky);
    vec3 rim = vec3(0.28, 0.48, 0.53) * pow(1.0 - ndv, 3.0);
    vec3 color = albedo * (ambient * surface.r + ndl * vec3(0.69, 0.61, 0.49) * (1.0 - surface.b))
               + specular * ndl * 1.15 + rim * (0.06 + albedo * 0.16);
    outColor = vec4(pow(max(color, 0.0), vec3(1.0 / 2.2)), 1.0);
}

