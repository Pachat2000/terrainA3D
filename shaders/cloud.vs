#version 300 es
precision highp float;

in vec3 aVertexPosition;

uniform mat4 uPMatrix;
uniform mat4 uModelViewMatrix;

out vec3 vWorldPos;

uniform mat4 uInvModelViewMatrix;
uniform float uDensity;
uniform float uAlt;
uniform float uThickness;



void main(void) {
    vWorldPos = aVertexPosition;
    gl_Position = uPMatrix * uModelViewMatrix * vec4(aVertexPosition, 1.0);
}