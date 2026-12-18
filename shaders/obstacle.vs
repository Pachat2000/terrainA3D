#version 300 es
precision highp float;

uniform mat4 uMVMatrix;
uniform mat4 uPMatrix;
uniform mat3 uNormalMatrix;
uniform vec3 uLightPos;

in vec3 aVertexPosition;
in vec3 aVertexNormal;

out vec3 vNormal;
out vec3 vLightVec;

void main(void) {
    vec4 pos = uMVMatrix * vec4(aVertexPosition, 1.0);
    vNormal = normalize(uNormalMatrix * aVertexNormal);
    vLightVec = uLightPos - pos.xyz;
    gl_Position = uPMatrix * pos;
}