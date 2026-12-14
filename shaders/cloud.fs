#version 300 es
precision highp float;

in vec3 vWorldPos;
out vec4 fragColor;

uniform mat4 uInvModelViewMatrix;
uniform float uDensity;
uniform float uAlt;
uniform float uThickness;


float hash(float n)
{
    return fract(sin(n) * 43758.5453);
}

///
/// Noise function
///
float noise(in vec3 x)
{
    vec3 p = floor(x);
    vec3 f = fract(x);
    
    f = f * f * (3.0 - 2.0 * f);
    
    float n = p.x + p.y * 57.0 + 113.0 * p.z;
    
    float res = mix(mix(mix(hash(n +   0.0), hash(n +   1.0), f.x),
                        mix(hash(n +  57.0), hash(n +  58.0), f.x), f.y),
                    mix(mix(hash(n + 113.0), hash(n + 114.0), f.x),
                        mix(hash(n + 170.0), hash(n + 171.0), f.x), f.y), f.z);
    return res;
}

void main(void) {
    // 1. Calculer l'origine (ro) et la direction (rd) du rayon
    vec3 ro = uInvModelViewMatrix[3].xyz;

    vec3 rd = normalize(vWorldPos - ro);

    vec3 boxMin = vec3(-uThickness, -uThickness, uAlt);
    vec3 boxMax = vec3(uThickness, uThickness, uThickness + uAlt);

    vec3 t0 = (boxMin - ro) / rd;
    vec3 t1 = (boxMax - ro) / rd;
    vec3 tmin = min(t0, t1);
    vec3 tmax = max(t0, t1);
    float tNear = max(tmin.x, max(tmin.y, tmin.z));
    tNear = max(tNear, 0.0);
    float tFar = min(tmax.x, min(tmax.y, tmax.z));
    vec3 ptNear = ro + tNear * rd;
    vec3 ptFar = ro + tFar * rd;
    if(tNear >= tFar) discard;
    vec3 c = vec3(0.0, 0.0, 0.0);
    int steps = 1; // pour plutard
    float T = 1.0;
    float delta = (tFar - tNear)/float(steps);
    float DELTA_T = exp(-uDensity* delta);
    float opacite = 1.0 - DELTA_T;
    // rajouter t float t = tNear + 0.5 * dt; l'add dans la boucle avec delta 
    // un autre truc a rajouter dans la boucle une pos 
    for (int i = 0; i < steps; i++) {
        // on calcule la lumière 
        c += T * opacite * vec3(0.95);
        // on remet  jours la lumière 
        T *= DELTA_T;
        if (T < 0.01) break;
    }
    float alphaFinal = 1.0 - T;
    fragColor = vec4(c / max(alphaFinal, 0.0001), alphaFinal);
}