precision highp float;
precision highp int;

uniform vec4 deepColor;

varying vec3 vWorldPosition;
varying vec3 vNormal;

void main() {
    gl_FragColor = vec4(deepColor.rgb, 1.0); //dark teal rn
}
