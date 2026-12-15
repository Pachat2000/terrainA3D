#version 300 es
precision highp float;

in vec3 vWorldPos;
out vec4 fragColor;

uniform mat4 uInvModelViewMatrix;
uniform float uDensity;
uniform float uAlt;
uniform float uThickness;
uniform float uDensityA;
uniform highp sampler3D uCloudTex;


void main(void) {
    // Calculer l'origine (ro) et la direction (rd) du rayon
    vec3 ro = uInvModelViewMatrix[3].xyz;

    vec3 rd = normalize(vWorldPos - ro);

    vec3 boxMin = vec3(-uThickness, -uThickness, uAlt);
    vec3 boxMax = vec3(uThickness, uThickness, uThickness + uAlt);

    // les deux points qui rentre et sort du notre rayon depuis la caméra, 
    // on sait pas qui est le plus petit par conte
    vec3 t0 = (boxMin - ro) / rd;
    vec3 t1 = (boxMax - ro) / rd;

    vec3 tmin = min(t0, t1);
    vec3 tmax = max(t0, t1);
    float tNear = max(tmin.x, max(tmin.y, tmin.z));
    tNear = max(tNear, 0.0);
    float tFar = min(tmax.x, min(tmax.y, tmax.z));
    if(tNear > tFar) discard;

    vec3 c = vec3(0.0, 0.0, 0.0);
    int steps = 128; // pour plutard
    // limière de départ
    float T = 1.0;
    // divise la distance traversée dans la boîte
    float delta = (tFar - tNear)/float(steps);
    // la lumière qui passe
    float DELTA_T;
    // lumière retenue
    float opacite;
    float alpha = 0.0;
    // démarre au milieu du premier pas
    // distance courante    
    float t = tNear + 0.5 * delta;
    // rajouter t float t = tNear + 0.5 * dt; l'add dans la boucle avec delta 
    // un autre truc a rajouter dans la boucle une pos 
    for (int i = 0; i < steps; i++) {
        // Tout point le long de ton rayon s'écrit en fonction d'une distance t depuis la caméra
        vec3 pos = ro + t * rd;
        // normalisation de coordonnée
        vec3 uvw = (pos - boxMin) / (boxMax - boxMin);
        float density = texture(uCloudTex, uvw).r * uDensityA;

        if(density > 0.001){
            // opa local
            DELTA_T = exp(-density* delta);
            opacite = 1.0 - DELTA_T;

            // accumulation de la couleur
            c += (1.0 - alpha) * opacite * vec3(0.95); 
            // on remet  jours l'opasité cumulé 
            alpha += (1.0 - alpha) * opacite;

            // on à déjjà le max d'oppacité 
            if (alpha > 0.99) break;
        }

        t += delta;
    }
    if (alpha < 0.01) discard;
    // on évite une seconde multiplication de webgl
    fragColor = vec4(c / alpha, alpha);
}