precision highp float;
precision highp int;

uniform sampler2D inputMap;
uniform sampler2D inputDepthMap;

uniform float near;
uniform float far;
uniform mat4 inverseProjection;
uniform mat4 cameraWorld;
uniform vec3 cameraWorldPosition;
// 0: final image, 1: linear depth, 2: world height bands
uniform int fogDebugView;

varying vec2 vUv;

float linearDepth(float d) {
    float zNdc = 2.0 * d - 1.0;
    return 2.0 * near * far / (far + near - zNdc * (far - near));
}

vec3 worldPositionAt(vec2 uv, float d) {
    vec4 ndc = vec4(2.0 * uv - 1.0, 2.0 * d - 1.0, 1.0);
    vec4 eye = inverseProjection * ndc;
    eye /= eye.w;
    return (cameraWorld * eye).xyz;
}

void main() {
    vec3 color = texture(inputMap, vUv).rgb;
    float d = texture(inputDepthMap, vUv).r;

    if (fogDebugView == 1) {
        color = vec3(linearDepth(d) / far);
    } else if (fogDebugView == 2) {
        color = vec3(fract(worldPositionAt(vUv, d).z));
    }
    gl_FragColor = vec4(color, 1.0);
}
