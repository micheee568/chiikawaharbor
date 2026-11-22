// A sine warp (PostProcessing example scene): each row of the output image reads the input image shifted sideways
// by a sine of its height, so straight vertical edges come out wavy.
precision highp float;
precision highp int;

// The input image. The render pass binds it every frame (its `inputs: {input: ...}`), as inputMap.
uniform sampler2D inputMap;
uniform bool inputMapProvided;

uniform float warpAmount; // the largest sideways shift, as a fraction of the image width
uniform float warpWaves;  // how many waves from the bottom of the image to the top

varying vec2 vUv;

void main() {
    float shift = warpAmount * sin(2.0 * 3.14159265 * warpWaves * vUv.y);
    vec4 inputColor = texture(inputMap, vec2(vUv.x + shift, vUv.y));
    gl_FragColor = vec4(inputColor.rgb, 1.0);
    // Uncomment to see the texture coordinates instead:
    // gl_FragColor = vec4(vUv, 0.0, 1.0);
}
