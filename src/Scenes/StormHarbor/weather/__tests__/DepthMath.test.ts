import {depthFromEyeDistance, linearizeDepth} from "../DepthMath";
import {CAMERA_FAR, CAMERA_NEAR} from "../../StormHarborConstants";

const NEAR = CAMERA_NEAR, FAR = CAMERA_FAR;

describe("DepthMath", () => {
    test("d = 0 is the near plane and d = 1 is the far plane", () => {
        expect(linearizeDepth(0, NEAR, FAR)).toBeCloseTo(NEAR, 6);
        expect(linearizeDepth(1, NEAR, FAR)).toBeCloseTo(FAR, 6);
    });

    test("depth to distance and back is exact", () => {
        for (const d of [0, 0.1, 0.5, 0.9, 0.99, 0.9999, 1]) {
            expect(Math.abs(depthFromEyeDistance(linearizeDepth(d, NEAR, FAR), NEAR, FAR) - d)).toBeLessThan(1e-6);
        }
        for (const z of [NEAR, 0.5, 3, 20, 150, FAR]) {
            expect(Math.abs(linearizeDepth(depthFromEyeDistance(z, NEAR, FAR), NEAR, FAR) - z) / z).toBeLessThan(1e-6);
        }
    });

    test("distance grows with depth", () => {
        expect(linearizeDepth(0.5, NEAR, FAR)).toBeLessThan(linearizeDepth(0.99, NEAR, FAR));
    });
});
