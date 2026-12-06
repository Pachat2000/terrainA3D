#version 300 es
precision highp float;
const float PI = 3.14159265359;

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

uniform float uLambda[3];
uniform float uOrientation[3];
uniform float uDeltaProfil;
uniform float uDeltaDeep;
uniform float uNtiles;
uniform float uT;

uniform sampler2D uExemplar;
out vec2 vWorldPos;


// mat3 getT(vec2 u){
//     // on divise par le nombre de cycle de exemplar
//     float texFreq = uFreqency / 8.0;
//     mat3 TFrequency = mat3(
//         vec3(texFreq, 0.0, 0.0),
//         vec3(0.0, texFreq , 0.0),
//         vec3(0.0, 0.0, 1.0)
//     );

//     mat3 TOrientation = mat3(
//         vec3(cos(uOrientation), -sin(uOrientation), 0.0),
//         vec3(sin(uOrientation), cos(uOrientation) , 0.0),
//         vec3(0.0, 0.0, 1.0)
//     );

//     mat3 TVelocity = mat3(
//         vec3(1.0, 0.0, 0.0),
//         vec3(0.0, 1.0, 0.0),
//         vec3(-uVelocity * uT, 0.0, 1.0)
//     );

//     mat3 T = TFrequency*TOrientation*TVelocity;

//     return T;
// }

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

    mat3 T = TFrequency*TOrientation*TVelocity;

    return T;
}

// integration de la gestion des tiles //

vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
}

void hexGrid(vec2 uv, out vec2 u1, out vec2 u2, out vec2 u3, out vec3 weights) {
    mat2 gridToSkewed = mat2(1.0, -0.57735027, 0.0, 1.15470054);
    vec2 skewed = gridToSkewed * uv;

    vec2 baseId = floor(skewed);
    vec3 temp = vec3(fract(skewed), 0.0);
    temp.z = 1.0 - temp.x - temp.y;

    vec2 v1, v2, v3;
    if (temp.z > 0.0) {
        weights = vec3(temp.z, temp.y, temp.x);
        v1 = baseId;
        v2 = baseId + vec2(0.0, 1.0);
        v3 = baseId + vec2(1.0, 0.0);
    } else {
        weights = vec3(-temp.z, 1.0 - temp.y, 1.0 - temp.x);
        v1 = baseId + vec2(1.0, 1.0);
        v2 = baseId + vec2(1.0, 0.0);
        v3 = baseId + vec2(0.0, 1.0);
    }

    mat2 skewedToGrid = mat2(1.0, 0.5, 0.0, 0.8660254);
    u1 = skewedToGrid * v1;
    u2 = skewedToGrid * v2;
    u3 = skewedToGrid * v3;
}
// vec2 getG(vec2 u) {
//     float tileScale = 1.0 / uNtiles;
//     vec2 uGrid = u * uNtiles;

//     vec2 u1, u2, u3;
//     vec3 w;
//     hexGrid(uGrid, u1, u2, u3, w);

//     vec2 centres[3];
//     centres[0] = u1 * tileScale;
//     centres[1] = u2 * tileScale;
//     centres[2] = u3 * tileScale;

//     vec2 G = vec2(0.0);

//     for (int i = 0; i < 3; i++) {
//         vec2 ui = centres[i];
//         float wi = (i == 0) ? w.x : ((i == 1) ? w.y : w.z);

//         vec2 hi = hash22(ui);
//         mat3 T = getT(ui);
//         vec2 uv = (T * vec3(u - ui, 1.0)).xy + hi;
//         vec2 sampleE = textureLod(uExemplar, uv, 0.0).rg * 2.0 - 1.0;
//         G += wi * sampleE;
//     }

//     G /= sqrt(dot(w, w));
//     return uDeltaProfil * G;
// }

vec2 getG(vec2 u, float frequency, float orientation, float velocity) {
    float tileScale = 1.0 / uNtiles;
    vec2 uGrid = u * uNtiles;

    vec2 u1, u2, u3;
    vec3 w;
    hexGrid(uGrid, u1, u2, u3, w);

    vec2 centres[3];
    centres[0] = u1 * tileScale;
    centres[1] = u2 * tileScale;
    centres[2] = u3 * tileScale;

    vec2 G = vec2(0.0);

    for (int i = 0; i < 3; i++) {
        vec2 ui = centres[i];
        float wi = (i == 0) ? w.x : ((i == 1) ? w.y : w.z);

        vec2 hi = hash22(ui);
        mat3 T = getT(ui, frequency, orientation, velocity);
        vec2 uv = (T * vec3(u - ui, 1.0)).xy + hi;
        vec2 sampleE = textureLod(uExemplar, uv, 0.0).rg * 2.0 - 1.0;
        G += wi * sampleE;
    }

    G /= sqrt(dot(w, w));
    return uDeltaProfil * G;
}

/* old getG()

vec2 getG(vec2 u){
    float c = cos(uOrientation);
    float s = sin(uOrientation);

    mat3 T = getT(u);


    vec2 uv = (T * vec3(u, 1.0)).xy;;

    return uDeltaProfil* (texture2D(uExemplar, uv).rg * 2.0 - 1.0);
}
*/

float getH(float phi, float delta){ 
    return cos(phi + delta * sin(phi));
}

// float getHeight(float H){
//     return H / (2.0 * PI * uFreqency);
// }

float getHeight(float H, float frequency){
    return H / (2.0 * PI * frequency);
}

float getDelta(vec2 G){
    return tanh(length(G));
}

float getPhi(vec2 G){
    return atan(G.y, G.x);
}

// float getO(vec2 u, float t){
//     vec2 G = getG(u);
//     float H = getHeight(getH(getPhi(G), getDelta(G)));
//     return H;
// }

float getO(vec2 u, float t, float frequency, float orientation, float velocity){
    vec2 G = getG(u, frequency, orientation, velocity);
    float H = getHeight(getH(getPhi(G), getDelta(G)), frequency);
    return H;
}

float waveCalculate(vec2 u, float t){
    float add = 0.0;
    // rajout de poids afin que les vague ne se marche pas entre eux
    float weights[3] = float[3](1.0, 0.45, 0.20);
    for(int i = 0; i < 3; i++){
        float lambda = uLambda[i];
        float orientation = uOrientation[i];
        float frequency = 1.0/lambda;
        float velocity = sqrt((lambda*9.81)/(2.0*PI));
        add += weights[i] * getO(u, t, frequency, orientation, velocity);
    }
    return add;
}

void main(void) {
    //vec3 normal = uNormalMatrix * aNormals;

    vec3 tmp = aVertexPosition;
    vWorldPos = aVertexPosition.xy;
    tmp.z += waveCalculate(aVertexPosition.xy,uT);
    vPosition = tmp;
    vec4 pos=uMVMatrix*vec4(tmp, 1.0);
    //normals = normal;
    texCoords = aTexCoords;

    vViewVec = -pos.xyz;
    vLightVec = uLightPos - pos.xyz;
    gl_Position= uPMatrix*pos;
	//gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0);
}
