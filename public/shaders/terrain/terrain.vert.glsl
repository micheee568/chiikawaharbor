precision highp float;
precision highp int;
varying vec4 vPosition;
//#ifdef USE_COLOR
varying vec4 vColor;
//#endif
varying vec3 vNormal;
varying vec2 vUv;

uniform sampler2D diffuseMap;
uniform bool diffuseMapProvided;

// Textures in AniGraph: material.setTexture('texName', texture) sets three uniforms for you, where texName is any
// name you choose. To use a texture in this shader, declare the uniforms below with texName replaced by your name
// (for example, setTexture('normal', tex) sets normalMap, normalMapProvided and normalSize):
// uniform sampler2D texNameMap;    // the texture
// uniform bool texNameMapProvided; // false when no texture is set (setTexture('texName', undefined))
// uniform vec2 texNameSize;        // the texture's width and height in pixels

uniform sampler2D heightMap;
uniform bool heightMapProvided;

// Optional mapping of height-map values to heights: heightRange.x + h*(heightRange.y - heightRange.x).
// Set by ATerrainModel3D.setHeightRange; when heightRangeProvided is false the raw value h is used.
uniform vec2 heightRange;
uniform bool heightRangeProvided;

void main() {
    #ifdef USE_COLOR
    vColor = color;
    #endif

    vec3 dposition = position.xyz;

    if(heightMapProvided){
        float heightOffset = texture(heightMap, uv).x;
        if(heightRangeProvided){
            heightOffset = heightRange.x + heightOffset*(heightRange.y - heightRange.x);
        }
        dposition.z = heightOffset;
        vPosition = modelViewMatrix * vec4(dposition, 1.0);
        vNormal = normal;
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(dposition, 1.0);
//        gl_Position = projectionMatrix * modelViewMatrix * vec4(uv.x, uv.y, heightOffset, 1.0);
    }else {
        vPosition = modelViewMatrix * vec4(dposition, 1.0);
        vNormal = normalMatrix * normal;
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(dposition, 1.0);
    }
}
