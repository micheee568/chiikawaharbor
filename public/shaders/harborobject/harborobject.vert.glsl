precision highp float;
precision highp int;

uniform mat4 sceneToWorld;

varying vec4 vPosition;
varying vec3 vNormal;
varying vec3 vWorldPosition;
varying vec2 vUv;
varying vec4 vColor;

void main() {
    #ifdef USE_COLOR
    vColor = vec4(color.rgb, 1.0);
    #else
    vColor = vec4(1.0);
    #endif

    vPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalMatrix * normal;
    vWorldPosition = (sceneToWorld * modelMatrix * vec4(position, 1.0)).xyz;
    vUv = uv;
    gl_Position = projectionMatrix * vPosition;
}
