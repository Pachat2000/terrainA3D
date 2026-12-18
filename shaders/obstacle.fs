#version 300 es
precision highp float;

uniform vec4 uColor;

in vec3 vNormal;
in vec3 vLightVec;

out vec4 fragColor;

void main(void) {
    vec3 n = normalize(vNormal);
    vec3 l = normalize(vLightVec);

    float ambient = 0.35;
    float diffuse = max(dot(n, l), 0.0) * 0.65;

    fragColor = vec4(uColor.rgb * (ambient + diffuse), uColor.a);
}