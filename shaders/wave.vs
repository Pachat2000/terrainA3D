#version 100
precision mediump float;
const float PI = 3.14159265359;

// Matrices
uniform mat4 uMVMatrix;
uniform mat4 uPMatrix;
uniform mat3 uNormalMatrix;

uniform bool uNormalizing;
uniform vec4 uMaterialColor;
uniform vec3 uLightPos;

// vertex attributes
attribute vec3 aVertexPosition;
//attribute vec3 aNormals;
attribute vec2 aTexCoords;

varying vec2 texCoords;
//varying vec3 normals;
varying vec3 vPosition;
varying vec3 vViewVec;  
varying vec3 vLightVec;

//uniform int uLambda;
uniform float uOrientation;
uniform float uDeltaProfil;
uniform float uFreqency;
uniform float uVelocity;
uniform float uDeltaDeep;
//uniform int uNtiles;
uniform float uWeight;
uniform float uT;

uniform bool DEBUG;
varying vec4 vDebugColor;

uniform sampler2D uExemplar;
mat3 getT(vec2 u){
    mat3 TFrequency = mat3(
        vec3(uFreqency, 0.0, 0.0),
        vec3(0.0, uFreqency , 0.0),
        vec3(0.0, 0.0, 1.0)
    );

    mat3 TOrientation = mat3(
        vec3(cos(uOrientation), sin(uOrientation), 0.0),
        vec3(-sin(uOrientation), cos(uOrientation) , 0.0),
        vec3(0.0, 0.0, 1.0)
    );

    mat3 TVelocity = mat3(
        vec3(1.0, 0.0, 0.0),
        vec3(0.0, 1.0, 0.0),
        vec3(2.0 * PI * uVelocity * uT, 0.0, 1.0)
    );

    mat3 T = TFrequency*TOrientation*TVelocity;

    return T;
}

vec2 getG(vec2 u){
    float c = cos(uOrientation);
    float s = sin(uOrientation);

    mat3 T = getT(u);


    vec2 uv = (T * vec3(u, 1.0)).xy;;

    return uDeltaProfil* (texture2D(uExemplar, uv).rg * 2.0 - 1.0);
}

float getH(float phi, float delta){ 
    return cos(phi + delta * sin(phi));
}

float getHeight(float H){
    return H / (2.0 * PI * uFreqency);
}

float getDelta(vec2 G){
    float x = length(G);
    float e2x = exp(2.0 * x);
    return (e2x - 1.0) / (e2x + 1.0);
}

float getPhi(vec2 G){
    return atan(G.y, G.x);
}

float getO(vec2 u, float t){
    vec2 G = getG(u);
    float H = getHeight(getH(getPhi(G), getDelta(G)));
    return H;
}

void main(void) {
    //vec3 normal = uNormalMatrix * aNormals;
    vec3 tmp = aVertexPosition;
    
    if(DEBUG){
        float h = getO(aTexCoords, uT);
        float normH = clamp(h * 5.0 + 0.5, 0.0, 1.0);
        vDebugColor = vec4(normH, 1.0 - abs(normH - 0.5) * 2.0, 1.0 - normH, 1.0);
    }
    else{
        tmp.z += getO(aTexCoords,uT);
    }
    vPosition = tmp;
    vec4 pos=uMVMatrix*vec4(tmp, 1.0);
    //normals = normal;
    texCoords = aTexCoords;

    vViewVec = -pos.xyz;
    vLightVec = uLightPos - pos.xyz;
    gl_Position= uPMatrix*pos;
	//gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0);
}
