// Fragment shader for the ShadersAndMaterials example scene (src/Scenes/FinalProjectExampleScenes/ShadersAndMaterials).
// Blinn-Phong lighting from every point light in the scene, on a surface colored by a texture, the vertex colors
// and a tint.
precision highp float;
precision highp int;

// Three.js fills in the point lights (positions in camera coordinates) and defines NUM_POINT_LIGHTS. Adding or
// removing a light changes NUM_POINT_LIGHTS, and Three.js recompiles the shader for you.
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

// Lighting strengths. Shared control-panel sliders (the BlinnPhong folder) set these.
uniform float ambient;
uniform float diffuse;
uniform float specular;
uniform float specularExp;

// Surface color: the texture (if any) times a mix of white and the vertex colors, times a tint.
uniform float vertexColorAmount; // 0 ignores vertex colors, 1 uses them fully
uniform vec4 tint;               // set per material with setUniformColor("tint", color)
uniform bool useViewLight;       // if false, skip light 0 (the light that follows the camera)

// Textures in AniGraph: material.setTexture('texName', texture) sets texNameMap (the sampler2D), texNameMapProvided
// (false when no texture is set) and texNameSize (its size in pixels). This shader reads the 'diffuse' texture.
uniform sampler2D diffuseMap;
uniform bool diffuseMapProvided;

varying vec4 vPosition;
varying vec3 vNormal;
varying vec2 vUv;
varying vec4 vColor;

void main() {
    vec3 N = normalize(vNormal);
    vec3 P = vPosition.xyz / vPosition.w;
    vec3 V = normalize(-P); // toward the camera, which sits at the origin of camera coordinates

    vec4 surface = mix(vec4(1.0), vColor, vertexColorAmount) * tint;
    if (diffuseMapProvided) {
        surface *= texture(diffuseMap, vUv);
    }

    vec3 diffuseLight = vec3(0.0);
    vec3 specularLight = vec3(0.0);
    #if ( NUM_POINT_LIGHTS > 0 )
    for (int i = 0; i < NUM_POINT_LIGHTS; ++i) {
        if (i == 0 && !useViewLight) continue;
        vec3 L = normalize(pointLights[i].position - P);
        vec3 H = normalize(L + V); // the "halfway" vector of Blinn-Phong
        vec3 lightColor = pointLights[i].color;
        diffuseLight += lightColor * max(dot(N, L), 0.0);
        if (dot(N, L) > 0.0) {
            specularLight += lightColor * pow(max(dot(N, H), 0.0), specularExp);
        }
    }
    #endif

    vec3 color = surface.rgb * (ambient + diffuse * diffuseLight) + specular * specularLight;
    gl_FragColor = vec4(color, surface.a);
}
