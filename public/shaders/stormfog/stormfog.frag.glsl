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

uniform vec3 fogColor;
uniform float fogDensity;
uniform float fogHeightFalloff;
uniform float waterLevel;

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

// density at height z: sigma0 * exp(-(z - waterLevel) / H), capped at the water's value below the surface
float fogDensityAt(float z) {
    return fogDensity * exp(-max(z - waterLevel, 0.0) / fogHeightFalloff);
}

float fogAmount(vec2 uv, float d) {
    if (d >= 0.9999) {
        // sky: no surface, so fog by elevation, full at the horizon and none 25 degrees up,
        // at most as thick as fog all the way to the far plane
        vec3 viewDirection = normalize(worldPositionAt(uv, 1.0) - cameraWorldPosition);
        float horizon = 1.0 - smoothstep(0.0, radians(25.0), asin(viewDirection.z));
        return horizon * (1.0 - exp(-fogDensity * far));
    }
    vec3 p = worldPositionAt(uv, d);
    float distance = length(p - cameraWorldPosition);
    float midHeight = 0.5 * (p.z + cameraWorldPosition.z);
    return 1.0 - exp(-fogDensityAt(midHeight) * distance);
}

void main() {
    vec3 color = texture(inputMap, vUv).rgb;
    float d = texture(inputDepthMap, vUv).r;
    color = mix(color, fogColor, fogAmount(vUv, d));

    if (fogDebugView == 1) {
        color = vec3(linearDepth(d) / far);
    } else if (fogDebugView == 2) {
        color = vec3(fract(worldPositionAt(vUv, d).z));
    }
    gl_FragColor = vec4(color, 1.0);
}
