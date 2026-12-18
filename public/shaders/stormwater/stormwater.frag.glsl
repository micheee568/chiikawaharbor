precision highp float;
precision highp int;

uniform vec4 deepColor;
uniform float waterLevel;
uniform sampler2D reflectionMap;
uniform bool reflectionMapProvided;
uniform mat4 reflectionPV;

varying vec3 vWorldPosition;
varying vec3 vNormal;

void main() {
    vec3 N = normalize(vNormal);
    float shade = 0.3 + 0.7 * max(dot(N, normalize(vec3(0.3, 0.4, 1.0))), 0.0);
    vec3 color = deepColor.rgb * shade;

    if (reflectionMapProvided) {
        vec4 c = reflectionPV * vec4(vWorldPosition.xy, waterLevel, 1.0);
        vec2 ruv = clamp(c.xy / c.w * 0.5 + 0.5, 0.0, 1.0);
        color = texture2D(reflectionMap, ruv).rgb;
    }

    gl_FragColor = vec4(color, 1.0);
}
