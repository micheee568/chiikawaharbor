// Vertex shader shared by the PostProcessing example scene's full-screen passes
// (src/Scenes/FinalProjectExampleScenes/PostProcessing). A full-screen pass draws one quad that covers the screen;
// its texture coordinates go from (0, 0) at the bottom left to (1, 1) at the top right, so each pixel's vUv says
// where in the input image to look.
precision highp float;
precision highp int;

varying vec2 vUv;

void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xyz, 1.0);
}
