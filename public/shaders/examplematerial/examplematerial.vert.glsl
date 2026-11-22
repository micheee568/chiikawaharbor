// Vertex shader for the ShadersAndMaterials example scene (src/Scenes/FinalProjectExampleScenes/ShadersAndMaterials).
// Passes position, normal, texture coordinates and vertex color to the fragment shader, and can make the surface
// "wobble" by moving each vertex along its normal with a sine wave.
precision highp float;
precision highp int;

// Uniforms: the same value for every vertex. Set from TypeScript with material.setUniform(name, value), or tied to a
// control-panel control with material.attachUniformToAppState(name, controlName).
uniform float time;            // seconds; set every frame by the scene model
uniform float wobbleAmount;    // how far vertices move, in the model's units
uniform float wobbleFrequency; // how many waves per unit of height
uniform float wobbleSpeed;     // how fast the waves move

// Varyings: set per vertex here, interpolated across each triangle, read per pixel in the fragment shader.
varying vec4 vPosition; // position in camera (eye) coordinates
varying vec3 vNormal;   // normal in camera coordinates
varying vec2 vUv;       // texture coordinates
varying vec4 vColor;    // vertex color (white if the model has none)

void main() {
    // Three.js defines USE_COLOR when the material uses vertex colors (material.usesVertexColors = true); then the
    // `color` attribute holds each vertex's color.
    #ifdef USE_COLOR
    vColor = vec4(color.rgb, 1.0);
    #else
    vColor = vec4(1.0);
    #endif

    // Move the vertex along its normal by a sine wave that travels up the model (along its z, in model coordinates).
    vec3 p = position + normal * wobbleAmount * sin(position.z * wobbleFrequency + time * wobbleSpeed);

    // modelViewMatrix takes model coordinates to camera coordinates; normalMatrix does the same for normals.
    vPosition = modelViewMatrix * vec4(p, 1.0);
    vNormal = normalMatrix * normal;
    vUv = uv;
    gl_Position = projectionMatrix * vPosition;
}
