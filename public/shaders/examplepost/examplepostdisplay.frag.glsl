// The last pass of the PostProcessing example scene: copies its input image to the screen, optionally in grayscale.
precision highp float;
precision highp int;

uniform sampler2D inputMap;
uniform bool inputMapProvided;
uniform bool grayscale;

varying vec2 vUv;

void main() {
    vec3 c = texture(inputMap, vUv).rgb;
    if (grayscale) {
        // A weighted average of red, green and blue (green looks brightest to us).
        c = vec3(dot(c, vec3(0.299, 0.587, 0.114)));
    }
    gl_FragColor = vec4(c, 1.0);
}
