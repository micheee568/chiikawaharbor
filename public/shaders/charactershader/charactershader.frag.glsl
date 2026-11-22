precision highp float;
precision highp int;

#if ( NUM_POINT_LIGHTS > 0 )
struct PointLight {
    vec3 color;
    vec3 position; // light position, in camera coordinates
    float distance; // used for attenuation purposes.
    float intensity;
    float decay;
};
uniform PointLight pointLights[NUM_POINT_LIGHTS];
#endif

uniform float ambient;
uniform float diffuse;
uniform float specular;
uniform float specularExp;
uniform float time;
uniform vec4 characterColor;

uniform sampler2D diffuseMap;
uniform bool diffuseMapProvided;

// Textures in AniGraph: material.setTexture('texName', texture) sets three uniforms for you, where texName is any
// name you choose. To use a texture in this shader, declare the uniforms below with texName replaced by your name
// (for example, setTexture('normal', tex) sets normalMap, normalMapProvided and normalSize):
// uniform sampler2D texNameMap;    // the texture
// uniform bool texNameMapProvided; // false when no texture is set (setTexture('texName', undefined))
// uniform vec2 texNameSize;        // the texture's width and height in pixels

varying vec4 vPosition;
varying vec3 vNormal;
varying vec2 vUv;
varying vec4 vColor;



#if ( NUM_POINT_LIGHTS > 0 )

vec3 evalDiffuse(vec3 position, vec3 N, int lightIndex){
    vec4 lightPosition = vec4(pointLights[lightIndex].position, 1.0);

    // Color of the light
    vec3 lightColor = pointLights[lightIndex].color;

    // The distance parameter in ThreeJS point lights is actually their range.
    float lightRange = pointLights[lightIndex].distance;

    // The decay parameter controls how quickly the light decays over the specified range.
    float lightDecay = pointLights[lightIndex].decay;

    vec3 pToL = lightPosition.xyz-vPosition.xyz;
    vec3 L = normalize(pToL);

    // Lambert's law: light hitting the surface at a slant spreads over more area, so it scales by N.L (the cosine of
    // the angle between the normal and the direction to the light), and a surface facing away gets none.
    float diffuseStrength = max(dot(N,L), 0.0);

    // A distance falloff could also scale this, e.g. pow(max(0.0, 1.0 - dist/lightRange), lightDecay). It is left out
    // because the scenes' lights use distance 0, which three.js means as "no limit" (the formula would give 0).
    return diffuseStrength*lightColor;
}

vec3 evalSpecular(vec3 position, vec3 N, int lightIndex){
    vec4 lightPosition = vec4(pointLights[lightIndex].position, 1.0);
    vec3 lightColor = pointLights[lightIndex].color;
    float lightDistance = pointLights[lightIndex].distance;
    float lightDecay = pointLights[lightIndex].decay;
    vec3 pToL = lightPosition.xyz-vPosition.xyz;

    vec3 L = normalize(pToL);
    vec3 vertexToEye = normalize(-position);
    vec3 lightReflect = normalize(reflect(-L, N));
    float specularFactor = max(dot(vertexToEye, lightReflect), 0.0);
    return lightColor*pow(specularFactor, specularExp);;
}
#endif


void main()	{
    vec3 n = normalize(vNormal);
    vec3 p = vPosition.xyz/vPosition.w;
    vec4 surface_color = vColor*characterColor;
    if(diffuseMapProvided){
        surface_color = surface_color*texture(diffuseMap, vUv);
    }

    vec3 specularLighting = vec3(0.0,0.0,0.0);
    vec3 diffuseLighting = vec3(0.0,0.0,0.0);
    vec3 lighting;

#if ( NUM_POINT_LIGHTS > 0 )
    for (int lightIndex=0;lightIndex<int(NUM_POINT_LIGHTS);++lightIndex){
        specularLighting = specularLighting+evalSpecular(p,n,lightIndex);
        diffuseLighting = diffuseLighting+evalDiffuse(p,n,lightIndex);
    }
    lighting = diffuseLighting*surface_color.xyz*diffuse+specularLighting*specular + vec3(ambient, ambient,ambient);
#else
    // If all red that means you probably didn't add any point lights
    lighting = vec3(1.0,0.0,0.0);
#endif


    gl_FragColor = vec4(lighting,surface_color.w);

    //    gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0);
    //    gl_FragColor = vec4(n, 1.0);
    //    gl_FragColor = vec4(surface_color.xyz, 1.0);
    //    gl_FragColor = vec4(diffuse, diffuse, diffuse, 1.0);
    //    gl_FragColor = vec4(specular, specular, specular, 1.0);
    //        gl_FragColor = vec4(vColor);
}
