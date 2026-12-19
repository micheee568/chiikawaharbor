precision highp float;
precision highp int;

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

uniform float ambient;
uniform float diffuse;
uniform float specular;
uniform float specularExp;

uniform float vertexColorAmount;
uniform vec4 tint;
uniform vec4 emissive;
uniform bool clipBelowWater;
uniform float waterLevel;

uniform float toonBands;
uniform float toonAmount;
uniform float rimStrength;
uniform float rimPower;

uniform sampler2D diffuseMap;
uniform bool diffuseMapProvided;

varying vec4 vPosition;
varying vec3 vNormal;
varying vec3 vWorldPosition;
varying vec2 vUv;
varying vec4 vColor;

//quantizes light amount in [0, 1] into toonBands flat levels
float toonLevel(float d) {
    float x = d * toonBands;
    float w = max(fwidth(x), 0.001);
    float level = 0.0;
    for (int k = 1; k < 6; k++) {
        if (float(k) >= toonBands) break;
        level += smoothstep(float(k) - w, float(k) + w, x);
    }
    return level / max(toonBands - 1.0, 1.0);
}

void main() {
    // the reflection pass mirrors the scene, so anything under the water has to go
    if (clipBelowWater && vWorldPosition.z < waterLevel) {
        discard;
    }

    vec3 N = normalize(vNormal);
    vec3 P = vPosition.xyz / vPosition.w;
    vec3 V = normalize(-P);

    vec4 surface = mix(vec4(1.0), vColor, vertexColorAmount) * tint;
    if (diffuseMapProvided) {
        surface *= texture(diffuseMap, vUv);
    }

    vec3 diffuseLight = vec3(0.0);
    vec3 specularLight = vec3(0.0);
    vec3 toonDiffuseLight = vec3(0.0);
    vec3 toonSpecularLight = vec3(0.0);
    #if ( NUM_POINT_LIGHTS > 0 )
    for (int i = 0; i < NUM_POINT_LIGHTS; ++i) {
        vec3 L = normalize(pointLights[i].position - P);
        vec3 H = normalize(L + V);
        vec3 lightColor = pointLights[i].color;
        diffuseLight += lightColor * max(dot(N, L), 0.0);
        if (dot(N, L) > 0.0) {
            specularLight += lightColor * pow(max(dot(N, H), 0.0), specularExp);
        }

        
        float s = pow(max(dot(N, H), 0.0), specularExp);
        float ws = max(fwidth(s), 0.001);
        toonDiffuseLight += lightColor * toonLevel(max(dot(N, L), 0.0));
        toonSpecularLight += lightColor * smoothstep(0.5 - ws, 0.5 + ws, s) * step(0.0, dot(N, L));
    }
    #endif

    vec3 phongColor = surface.rgb * (ambient + diffuse * diffuseLight) + specular * specularLight;

    //pale rim light
    float rim = pow(1.0 - max(dot(N, V), 0.0), rimPower) * rimStrength;
    vec3 toonColor = surface.rgb * (ambient + diffuse * toonDiffuseLight) + specular * toonSpecularLight
        + rim * vec3(0.8, 0.88, 1.0);

    vec3 color = mix(phongColor, toonColor, toonAmount);
    // glow is added on top of the lighting
    color += emissive.rgb * emissive.a;
    gl_FragColor = vec4(color, surface.a);
}
