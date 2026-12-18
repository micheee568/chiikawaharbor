precision highp float;
precision highp int;

varying vec3 vWorldPosition;
varying vec3 vNormal;

void main() {
    vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
    vNormal = vec3(0.0, 0.0, 1.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorldPosition, 1.0);
}
