#version 300 es

precision highp float;
const float PI = 3.14159265359;


uniform vec3 uLightPos;
uniform vec4 uAmbiantLight;
uniform bool uLighting;
uniform vec4 uLightColor; //L_diff
uniform vec4 uLightSpecular;

uniform vec4 uMaterialColor; // C_mat
uniform vec4 uMaterialSpecular;
uniform float uMaterialShininess; 


uniform sampler2D uTextureUnit; // texture
uniform sampler2D uSampler; // bumpmap
uniform bool uTexturing;

uniform mat3 uNormalMatrix;

uniform bool uNormalizing;

in vec3 vPosition;
in vec2 texCoords;
in vec3 vViewVec;  
in vec3 vLightVec;

uniform float uLambda[3];
uniform float uOrientation[3];
uniform float uDeltaProfil;
uniform float uDeltaDeep;
uniform float uNtiles;
uniform float uT;
uniform sampler2D uExemplar;

uniform int DEBUG;

out vec4 fragColor;
in vec2 vWorldPos;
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
        add += weights[i] *getO(u, t, frequency, orientation, velocity);
    }
    return add;
}

vec3 computeWaveNormal(vec2 u) {
    float h = waveCalculate(u, uT);
    vec2 dh = vec2(dFdx(h), dFdy(h));
    mat2 J = mat2(dFdx(u), dFdy(u));

    float det = J[0][0] * J[1][1] - J[0][1] * J[1][0];
    if (abs(det) < 1e-8) return vec3(0.0, 0.0, 1.0);
    mat2 invJ = mat2(J[1][1], -J[0][1], -J[1][0], J[0][0]) / det;

    vec2 slope = invJ * dh;
    return normalize(vec3(-slope.x, -slope.y, 1.0));
}



void main(void)
{
    //vec4 color = uMaterialColor;
	vec4 color = vec4(0.05, 0.35, 0.65, 1.0);
	if(DEBUG == 1){

        float h = waveCalculate(vWorldPos, uT);
        float normH = clamp(h * 5.0 + 0.5, 0.0, 1.0);
        vec4 vDebugColor = vec4(normH, 1.0 - abs(normH - 0.5) * 2.0, 1.0 - normH, 1.0);
		fragColor = vDebugColor;
		return;
	}
    if (DEBUG == 2) {
        vec3 normalMap = computeWaveNormal(vWorldPos);
        fragColor = vec4(normalMap * 0.5 + 0.5, 1.0);
        return;
    }
	if(uTexturing) color = texture(uTextureUnit,texCoords) * uMaterialColor;
	
	if (uLighting)
	{
		vec3 normalMap = computeWaveNormal(vWorldPos);
		vec3 normal = normalize(uNormalMatrix * normalMap);
		
		//vec3 normal = vec3(normalMap.x, normalMap.z, -normalMap.y);
		//vec3 pos = normalize(vPosition);

		vec3 v = normalize(vViewVec);
		vec3 l = normalize(vLightVec);
		vec3 h = normalize(l + v);

		float nDotL = max(dot(normal, l), 0.0);
		float nDotH = max(dot(normal, h), 0.0);
		
		vec4 diffuse = color * (uAmbiantLight + nDotL * uLightColor);
		vec4 specular = vec4(0.0);
		if (nDotL > 0.0) {
			float specWeight = pow(nDotH, uMaterialShininess); // (n.h)^b 
			specular = uLightSpecular * specWeight * uMaterialSpecular;
		}
	  	fragColor =  diffuse + specular;;
    }
	else fragColor =  color;
	

	// LAMBERT
	//vec3 normal = texture2D(uSampler, texCoords).rgb * 2.0 - 1.0;
	//vec3 pos = vPosition;
	//if (uNormalizing) normal=normalize(normal);
	//vec3 lightdir=normalize(uLightPos-pos.xyz);
	//float weight = max(dot(normal, lightdir),0.0);
	//gl_FragColor = color*(uAmbiantLight+weight*uLightColor);

	// BUMP MAP BASE
	//gl_FragColor = texture2D(uSampler, texCoords);;

    // test affichage
	//vec3 colorSample = texture2D(uSampler, texCoords).rgb;
    //gl_FragColor = vec4(colorSample, 1.0);
}