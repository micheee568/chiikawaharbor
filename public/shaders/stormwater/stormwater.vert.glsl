precision highp float;
precision highp int;

#define MAX_WAVES 4

uniform vec4 waveA[MAX_WAVES];
uniform vec4 waveB[MAX_WAVES];
uniform int waveCount;
uniform float time;
uniform float waterLevel;

varying vec3 vWorldPosition;
varying vec3 vNormal;
varying float vWaveHeight;

float wavePhase(int i, vec2 p) {
    return waveA[i].w * dot(waveA[i].xy, p) - waveB[i].x * time + waveB[i].y;
}

float waveHeight(vec2 p) {
    float h = 0.0;
    for (int i = 0; i < MAX_WAVES; i++) {
        if (i >= waveCount) break;
        h += waveA[i].z * sin(wavePhase(i, p));
    }
    return h;
}

vec3 waveNormal(vec2 p) {
    vec2 slope = vec2(0.0);
    for (int i = 0; i < MAX_WAVES; i++) {
        if (i >= waveCount) break;
        slope += waveA[i].z * waveA[i].w * cos(wavePhase(i, p)) * waveA[i].xy;
    }
    return normalize(vec3(-slope, 1.0));
}

float totalAmplitude() {
    float a = 0.0;
    for (int i = 0; i < MAX_WAVES; i++) {
        if (i >= waveCount) break;
        a += abs(waveA[i].z);
    }
    return a;
}

void main() {
    float h = waveHeight(position.xy);
    vec3 displaced = vec3(position.xy, position.z + h);
    vWorldPosition = vec3(position.xy, waterLevel + h);
    vNormal = waveNormal(position.xy);
    vWaveHeight = h / max(totalAmplitude(), 0.0001);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
}
