precision highp float;
precision highp int;

uniform vec4 deepColor;
uniform float waterLevel;
uniform sampler2D reflectionMap;
uniform bool reflectionMapProvided;
uniform mat4 reflectionPV;
uniform vec3 eyePosition;
uniform vec3 moonPosition;
uniform float fresnelBias;
uniform float reflectionStrength;
uniform float reflectionDistortion;
uniform float toonBands;
uniform float toonAmount;
uniform float foamAmount;
uniform float foamStorm;
uniform float time;

varying vec3 vWorldPosition;
varying vec3 vNormal;
varying float vWaveHeight;

//quantizes a value in [0, 1] into toonBands flat levels
float toonLevel(float d) {
    float x = d * toonBands;
    float w = max(fwidth(x), 0.001);
    float level = 0.0;
    for (int k = 1; k < 6; k++) {
        if (float(k) >= toonBands) break;
        level += smoothstep(float(k) - w, float(k) + w, x);
    }
    return level / max(toonBands - 1.0, 1.0);
}

float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
}

vec2 hash22(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
}

void cells(vec2 p, out float f1, out float f2) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f1 = 8.0;
    f2 = 8.0;
    for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y));
            vec2 r = g + hash22(i + g) - f;
            float d = dot(r, r);
            if (d < f1) { f2 = f1; f1 = d; }
            else if (d < f2) { f2 = d; }
        }
    }
    f1 = sqrt(f1);
    f2 = sqrt(f2);
}

void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(eyePosition - vWorldPosition);
    vec3 L = normalize(moonPosition - vWorldPosition);

    // water color lightly lit by moon
    float lit = max(dot(N, L), 0.0);
    float diffuse = 0.3 + 0.7 * mix(lit, toonLevel(lit), toonAmount);
    vec3 waterColor = deepColor.rgb * diffuse;

    vec3 reflection = waterColor;
    if (reflectionMapProvided) {
        // projects the point on flat water plane through mirrored camera
        vec4 c = reflectionPV * vec4(vWorldPosition.xy, waterLevel, 1.0);
        vec2 ruv = c.xy / c.w * 0.5 + 0.5;

        //wave slope shifts lookup so mirror image ripples, clamped so that texture edge is not smeared
        ruv = clamp(ruv + N.xy * reflectionDistortion, 0.001, 0.999);
        reflection = texture2D(reflectionMap, ruv).rgb;
    }

    // schlick fresnel
    float cosTheta = max(dot(N, V), 0.0);
    float F = clamp(0.02 + 0.98 * pow(1.0 - cosTheta, 5.0) + fresnelBias, 0.0, 1.0);
    F = mix(F, toonLevel(F), toonAmount) * reflectionStrength;
    vec3 color = mix(waterColor, reflection, F);

    // moon light
    vec3 H = normalize(L + V);
    color += vec3(1.0) * pow(max(dot(N, H), 0.0), 200.0);

    // foam
    float thr = mix(0.85, 0.45, foamAmount);
    float stormFoam = 0.3 + 0.7 * foamStorm;
    float crestWide = smoothstep(thr - 0.45, thr + 0.05, vWaveHeight);
    vec2 bp = vWorldPosition.xy + vec2(time * 0.2, 0.0);
    float a1, a2, b1, b2;
    cells(bp * 3.5, a1, a2);
    cells(bp * 8.0 + 11.0, b1, b2);
    float rims = max(1.0 - smoothstep(0.0, 0.14, a2 - a1), 0.7 * (1.0 - smoothstep(0.0, 0.18, b2 - b1)));
    float froth = 0.7 + 0.3 * rims;

    //foam clusters
    float cluster = smoothstep(0.45, 0.7, valueNoise(bp * 0.5 + vec2(0.0, time * 0.04)));
    float region = mix(0.25, 1.0, crestWide);
    float foam = cluster * region * froth * stormFoam;

    //darker around foam lit by the moon
    color *= 1.0 - 0.12 * crestWide * (1.0 - foam) * stormFoam;
    vec3 foamColor = vec3(0.97, 0.99, 1.0) * (0.78 + 0.22 * lit);
    color = mix(color, foamColor, clamp(foam, 0.0, 1.0) * 0.9);

    gl_FragColor = vec4(color, 1.0);
}
