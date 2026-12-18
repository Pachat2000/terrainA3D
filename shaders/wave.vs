#version 300 es
precision highp float;
precision highp int;
const float PI = 3.14159265359;
#define MAX_WAVES 8

// Matrices
uniform mat4 uMVMatrix;
uniform mat4 uPMatrix;
uniform mat3 uNormalMatrix;

uniform bool uNormalizing;
uniform vec4 uMaterialColor;
uniform vec3 uLightPos;

// vertex attributes
in vec3 aVertexPosition;
//attribute vec3 aNormals;
in vec2 aTexCoords;

out vec2 texCoords;
//varying vec3 normals;
out vec3 vPosition;
out vec3 vViewVec;  
out vec3 vLightVec;

uniform int uNumWaves;
uniform float uLambda[MAX_WAVES];
uniform float uOrientation[MAX_WAVES];
uniform float uDeltaProfil;
uniform float uNtiles;
uniform float uT;

uniform sampler2D uExemplar;
out vec2 vWorldPos;
uniform sampler2D uProfileMap;


mat3 getT(vec2 u, float frequency, float orientation, float velocity){
    // on divise par le nombre de cycle de exemplar
    float texFreq = frequency / 8.0;
    mat3 TFrequency = mat3(
        vec3(texFreq, 0.0, 0.0),
        vec3(0.0, texFreq , 0.0),
        vec3(0.0, 0.0, 1.0)
    );

    mat3 TOrientation = mat3(
        vec3(cos(orientation), -sin(orientation), 0.0),
        vec3(sin(orientation), cos(orientation) , 0.0),
        vec3(0.0, 0.0, 1.0)
    );

    mat3 TVelocity = mat3(
        vec3(1.0, 0.0, 0.0),
        vec3(0.0, 1.0, 0.0),
        vec3(-velocity * uT, 0.0, 1.0)
    );

    // vitesse constante meme selon l'angle 
    mat3 T = TFrequency * TVelocity * TOrientation;

    return T;
}

// integration de la gestion des tiles //

vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
}

void hexGrid(vec2 uv, float gridScale, out vec2 u1, out vec2 u2, out vec2 u3, out vec3 weights) {
    vec2 scaledUv = uv * gridScale;

    const mat2 gridToSkewed = mat2(
        vec2(1.0, 0.0),
        vec2(-0.57735027, 1.15470054)
    );
    const mat2 skewedToGrid = inverse(gridToSkewed);

    vec2 skewed = gridToSkewed * scaledUv;
    ivec2 baseId = ivec2(floor(skewed));
    vec3 temp = vec3(fract(skewed), 0.0);
    temp.z = 1.0 - temp.x - temp.y;

    ivec2 vert1, vert2, vert3;
    vec3 w;
    if (temp.z > 0.0) {
        w = vec3(temp.z, temp.y, temp.x);
        vert1 = baseId + ivec2(0, 0);
        vert2 = baseId + ivec2(0, 1);
        vert3 = baseId + ivec2(1, 0);
    } else {
        w = vec3(-temp.z, 1.0 - temp.x, 1.0 - temp.y);
        vert1 = baseId + ivec2(1, 1);
        vert2 = baseId + ivec2(0, 1);
        vert3 = baseId + ivec2(1, 0);
    }

    u1 = (skewedToGrid * vec2(vert1)) / gridScale;
    u2 = (skewedToGrid * vec2(vert2)) / gridScale;
    u3 = (skewedToGrid * vec2(vert3)) / gridScale;

    float norm = sqrt(dot(w, w));
    weights = w / norm;
}


vec2 getG(vec2 u, float frequency, float orientation, float velocity, float lambda, float seed) {
    float gridScale = uNtiles / (2.0 * lambda);

    vec2 u1, u2, u3;
    vec3 w;
    hexGrid(u, gridScale, u1, u2, u3, w);
    

    vec2 centres[3];
    centres[0] = u1;
    centres[1] = u2;
    centres[2] = u3;

    vec2 G = vec2(0.0);

    for (int i = 0; i < 3; i++) {
        vec2 ui = centres[i];
        float wi = (i == 0) ? w.x : ((i == 1) ? w.y : w.z);

        vec2 hi = hash22(floor(ui * gridScale + 0.5)+ vec2(seed * 13.7, seed * 29.3));
        mat3 T = getT(ui, frequency, orientation, velocity);
        vec2 uv = (T * vec3(u - ui, 1.0)).xy + hi;
        vec2 sampleE = textureLod(uExemplar, uv, 0.0).rg * 2.0 - 1.0;
        G += wi * sampleE;
    }

    return uDeltaProfil * G;
}

float getDelta(vec2 G){
    return tanh(length(G));
}

float getPhi(vec2 G){
    return atan(G.y, G.x);
}

vec2 getH(float phi, float delta) {
    float u = phi / (2.0 * PI);
    float v = clamp(delta, 0.0, 1.0);
    return textureLod(uProfileMap, vec2(u, v), 0.0).rg;
}

vec3 getDisplacement(vec2 profile, float frequency, float orientation) {
    float scale = 1.0 / (2.0 * PI * frequency);
    vec2 dir = vec2(cos(orientation), sin(orientation));
    return vec3(dir * profile.x, profile.y) * scale;
}

vec3 getO(vec2 u, float t, float frequency, float orientation, float velocity, float lambda, float seed) {
    vec2 G = getG(u, frequency, orientation, velocity, lambda, seed);
    vec2 profile = getH(getPhi(G), getDelta(G));
    return getDisplacement(profile, frequency, orientation);
}

vec3 waveCalculate(vec2 u, float t) {
    vec3 disp = vec3(0.0);
    for (int i = 0; i < MAX_WAVES; i++) {
        if (i >= uNumWaves) break;
        float lambda = uLambda[i];
        float orientation = radians(uOrientation[i]);
        float frequency = 1.0 / lambda;
        float velocity = sqrt((lambda * 9.81) / (2.0 * PI));
        disp += getO(u, t, frequency, orientation, velocity, lambda, float(i));
    }
    return disp;
}




void main(void) {
    //vec3 normal = uNormalMatrix * aNormals;

    vec3 tmp = aVertexPosition;
    vWorldPos = aVertexPosition.xy;
    tmp += waveCalculate(aVertexPosition.xy, uT);
    vPosition = tmp;
    vec4 pos=uMVMatrix*vec4(tmp, 1.0);
    //normals = normal;
    texCoords = aTexCoords;

    vViewVec = -pos.xyz;
    vLightVec = uLightPos - pos.xyz;
    gl_Position= uPMatrix*pos;
	//gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0);
}
