import {fileExtension, isVideoThumbnail, pickThumbnail} from "../GalleryThumbnailPick";

/**
 * Tests for the gallery's thumbnail selection (`GalleryThumbnailPick.ts`), using plain lists of `require.context`-style
 * keys instead of webpack.
 */
describe("pickThumbnail", () => {
    const keys = [
        "./Examples/Particles/thumbnail.png",
        "./Examples/Lighting/thumbnail.jpg",
        "./Examples/Lighting/Advanced/thumbnail.gif",
        "./Examples/Splines/thumbnail.png",
        "./Examples/Splines/thumbnail.mp4",
        "./Examples/Splines/thumbnail.JPEG",
    ];

    test("finds the thumbnail in the scene's own folder", () => {
        expect(pickThumbnail(keys, "Examples/Particles")).toBe("./Examples/Particles/thumbnail.png");
    });

    test("prefers the scene's own folder over a parent's", () => {
        expect(pickThumbnail(keys, "Examples/Lighting/Advanced"))
            .toBe("./Examples/Lighting/Advanced/thumbnail.gif");
    });

    test("falls back to the nearest parent folder", () => {
        expect(pickThumbnail(keys, "Examples/Lighting/Basic"))
            .toBe("./Examples/Lighting/thumbnail.jpg");
    });

    test("uses the extension preference when a folder has several", () => {
        expect(pickThumbnail(keys, "Examples/Splines")).toBe("./Examples/Splines/thumbnail.mp4");
        expect(pickThumbnail(["./a/thumbnail.jpg", "./a/thumbnail.png"], "a")).toBe("./a/thumbnail.png");
    });

    test("returns undefined when no folder on the way up has one", () => {
        expect(pickThumbnail(keys, "Examples/Keyframes")).toBeUndefined();
        expect(pickThumbnail([], "Examples/Particles")).toBeUndefined();
    });

    test("doesn't match a folder that only shares a name prefix", () => {
        expect(pickThumbnail(["./Examples/Part/thumbnail.png"], "Examples/Particles")).toBeUndefined();
    });
});

describe("thumbnail file types", () => {
    test("fileExtension is lowercase and dot-free", () => {
        expect(fileExtension("./a/thumbnail.JPEG")).toBe("jpeg");
        expect(fileExtension("./a/thumbnail")).toBe("");
    });

    test("only mp4 is drawn as a video", () => {
        expect(isVideoThumbnail("./a/thumbnail.mp4")).toBe(true);
        expect(isVideoThumbnail("./a/thumbnail.gif")).toBe(false);
    });
});
