// Fragment shader for ExampleTerrainModel (src/Scenes/FinalProjectExampleScenes/common/terrain).
// Colors the terrain with a texture and applies diffuse lighting.
precision highp float;
precision highp int;

// Three.js fills in the point lights for us (positions are in camera coordinates).
#if ( NUM_POINT_LIGHTS > 0 )
struct PointLight {
    vec3 color;
    vec3 position;
    float distance;
    float intensity;
    float decay;
};
uniform PointLight pointLights[NUM_POINT_LIGHTS];
#endif

// Lighting strengths (the engine's Blinn-Phong shader models set defaults for these).
uniform float ambient;
uniform float diffuse;

// How many times the color texture repeats across the terrain.
uniform float texCoordScale;

// Textures in AniGraph: material.setTexture('texName', texture) sets texNameMap (the sampler2D), texNameMapProvided
// (false when no texture is set) and texNameSize (its size in pixels).
uniform sampler2D diffuseMap;
uniform bool diffuseMapProvided;

varying vec4 vPosition;
varying vec2 vUv;

void main() {
    // A normal for each triangle (flat shading), from how the position changes between neighboring pixels.
    // It points toward the camera for the side of the terrain we see.
    vec3 N = normalize(cross(dFdx(vPosition.xyz), dFdy(vPosition.xyz)));

    vec3 color = diffuseMapProvided ? texture(diffuseMap, vUv * texCoordScale).rgb : vec3(0.4, 0.6, 0.3);

    // Diffuse (Lambertian) lighting: each light contributes its color times max(N.L, 0).
    vec3 lighting = vec3(0.0);
    #if ( NUM_POINT_LIGHTS > 0 )
    for (int i = 0; i < NUM_POINT_LIGHTS; ++i) {
        vec3 L = normalize(pointLights[i].position - vPosition.xyz);
        lighting += pointLights[i].color * max(dot(N, L), 0.0);
    }
    #endif

    gl_FragColor = vec4(color * (ambient + diffuse * lighting), 1.0);
}
