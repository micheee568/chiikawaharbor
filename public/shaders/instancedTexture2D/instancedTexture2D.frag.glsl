precision highp float;
precision highp int;

uniform sampler2D diffuseMap;
uniform bool diffuseMapProvided;

// Textures in AniGraph: material.setTexture('texName', texture) sets three uniforms for you, where texName is any
// name you choose. To use a texture in this shader, declare the uniforms below with texName replaced by your name
// (for example, setTexture('normal', tex) sets normalMap, normalMapProvided and normalSize):
// uniform sampler2D texNameMap;    // the texture
// uniform bool texNameMapProvided; // false when no texture is set (setTexture('texName', undefined))
// uniform vec2 texNameSize;        // the texture's width and height in pixels

varying vec4 vPosition;
varying vec4 vColor;
//varying vec3 vNormal;
varying vec2 vUv;


void main()	{
    vec3 position = vPosition.xyz/vPosition.w;
    vec4 surface_color = texture(diffuseMap, vUv).xyzw;

//    vec3 surface_color = vec3(vUv.xy, 0.0);
    surface_color = surface_color*vColor;
    gl_FragColor = surface_color;
//    gl_FragColor = vec4(0.0,1.0,0.0, 1.0);
}
