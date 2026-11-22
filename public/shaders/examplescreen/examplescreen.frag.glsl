// Fragment shader for a flat "screen" (used by the RenderToTexture example scene). It is unlit: each pixel shows the
// picture at its texture coordinates, so the screen looks the same from every angle and under every light.
precision highp float;
precision highp int;

// Textures in AniGraph: material.setTexture('picture', texture) sets pictureMap (the sampler2D), pictureMapProvided
// (false when no texture is set) and pictureSize (its size in pixels). The scene sets the picture to a render
// target's color texture.
uniform sampler2D pictureMap;
uniform bool pictureMapProvided;

// When true, show the texture coordinates as colors (red = u, green = v) instead of the picture.
uniform bool showUVs;

varying vec2 vUv;

void main() {
    // A dark gray screen until there is a picture.
    vec3 color = vec3(0.1);
    if (pictureMapProvided) {
        color = texture(pictureMap, vUv).rgb;
    }
    if (showUVs) {
        color = vec3(vUv, 0.0);
    }
    gl_FragColor = vec4(color, 1.0);
}
