precision highp float;
precision highp int;

uniform vec4 deepColor;

varying vec3 vWorldPosition;
varying vec3 vNormal;

void main() {
    vec3 N = normalize(vNormal);
    float shade = 0.3 + 0.7 * max(dot(N, normalize(vec3(0.3, 0.4, 1.0))), 0.0);
    gl_FragColor = vec4(deepColor.rgb * shade, 1.0);
}
