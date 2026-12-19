precision highp float;
precision highp int;

uniform sampler2D inputMap;
uniform sampler2D inputDepthMap;

uniform float near;
uniform float far;
uniform mat4 inverseProjection;
uniform mat4 cameraWorld;
uniform vec3 cameraWorldPosition;
// 0: final image, 1: linear depth, 2: world height bands, 3: outline mask
uniform int fogDebugView;

uniform vec3 fogColor;
uniform float fogDensity;
uniform float fogHeightFalloff;
uniform float waterLevel;

uniform vec3 outlineColor;
// in pixels
uniform float outlineWidth;
uniform float outlineStrength;

uniform float flash;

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

float inverseDepthAt(vec2 uv) {
    float d = texture(inputDepthMap, uv).r;
    return d >= 0.9999 ? 0.0 : 1.0 / linearDepth(d);
}

float outlineAmount(vec2 uv, float d) {
    if (d >= 0.9999) {
        return 0.0;
    }
    vec2 texel = outlineWidth / vec2(textureSize(inputDepthMap, 0));
    float z = linearDepth(d);
    float center = 1.0 / z;
    // the far edge of the water meets the sky so no line there
    bool onWater = worldPositionAt(uv, d).z < waterLevel + 1.5;
    vec2 directions[4] = vec2[4](vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(1.0, 1.0), vec2(1.0, -1.0));
    float jump = 0.0;
    for (int i = 0; i < 4; i++) {
        vec2 offset = directions[i] * texel;
        float a = inverseDepthAt(uv + offset);
        float b = inverseDepthAt(uv - offset);
        if (onWater) {
            a = a == 0.0 ? center : a;
            b = b == 0.0 ? center : b;
        }
        jump = max(jump, center - 0.5 * (a + b));
    }
    return smoothstep(0.03, 0.1, jump * z);
}

void main() {
    vec3 color = texture(inputMap, vUv).rgb;
    float d = texture(inputDepthMap, vUv).r;
    float outline = outlineAmount(vUv, d);
    color = mix(color, outlineColor, outline * outlineStrength);
    vec3 flashColor = vec3(0.8, 0.85, 1.0);
    color = mix(color, mix(fogColor, flashColor, 0.5 * flash), fogAmount(vUv, d));
    color += flash * 0.6 * flashColor;

    if (fogDebugView == 1) {
        color = vec3(linearDepth(d) / far);
    } else if (fogDebugView == 2) {
        color = vec3(fract(worldPositionAt(vUv, d).z));
    } else if (fogDebugView == 3) {
        color = vec3(1.0 - outline);
    }
    gl_FragColor = vec4(color, 1.0);
}
