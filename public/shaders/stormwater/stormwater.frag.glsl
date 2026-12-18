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
uniform float reflectionDistortion;

varying vec3 vWorldPosition;
varying vec3 vNormal;

void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(eyePosition - vWorldPosition);
    vec3 L = normalize(moonPosition - vWorldPosition);

    // water color lightly lit by moon
    float diffuse = 0.3 + 0.7 * max(dot(N, L), 0.0);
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
    vec3 color = mix(waterColor, reflection, F);

    // moon light
    vec3 H = normalize(L + V);
    color += vec3(1.0) * pow(max(dot(N, H), 0.0), 200.0);

    gl_FragColor = vec4(color, 1.0);
}
