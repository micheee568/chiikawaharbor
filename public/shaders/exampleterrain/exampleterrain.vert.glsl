// Vertex shader for ExampleTerrainModel (src/Scenes/FinalProjectExampleScenes/common/terrain).
// The terrain is a flat, subdivided plane in the xy plane. This shader moves each vertex up (along z) to the height
// stored for it in the height map: a "displacement map".
precision highp float;
precision highp int;

// Set by material.setTexture('height', heightMap): the texture, whether it is set, and its size in texels.
uniform sampler2D heightMap;
uniform bool heightMapProvided;
uniform vec2 heightSize;

// Optional mapping of height-map values to heights: heightRange.x + value*(heightRange.y - heightRange.x).
// Set by ATerrainModel3D.setHeightRange. The example terrain doesn't use it: its height map stores heights in world
// units, and when heightRangeProvided is false the value is used as is.
uniform vec2 heightRange;
uniform bool heightRangeProvided;

// Passed to the fragment shader, interpolated across each triangle.
varying vec4 vPosition; // position in camera (eye) coordinates
varying vec2 vUv;       // texture coordinates, 0 to 1 across the terrain

void main() {
    vec3 p = position;
    float h = 0.0;
    if (heightMapProvided) {
        // The height map has one texel per vertex. uv goes from 0 to 1 across the terrain, so the vertex's texel is
        // uv*(size-1), rounded. Sampling that texel's center reads exactly its value, the same value the CPU code reads
        // in ExampleTerrainModel.getTerrainHeightAtPoint.
        vec2 texel = floor(uv * (heightSize - 1.0) + 0.5);
        float value = texture(heightMap, (texel + 0.5) / heightSize).x;
        h = heightRangeProvided ? mix(heightRange.x, heightRange.y, value) : value;
    }
    p.z = h;

    vUv = uv;
    vPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * vPosition;
}
