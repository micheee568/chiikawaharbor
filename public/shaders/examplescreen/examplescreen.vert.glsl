// Vertex shader for a flat "screen" that shows a picture with its texture coordinates (used by the RenderToTexture
// example scene, src/Scenes/FinalProjectExampleScenes/RenderToTexture). It only passes the texture coordinates on.
precision highp float;
precision highp int;

varying vec2 vUv; // texture coordinates, interpolated across each triangle

void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
