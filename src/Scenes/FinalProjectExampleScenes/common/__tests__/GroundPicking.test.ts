/** Tests for `RayPlaneIntersectionZ` (`common/interactionmodes/GroundPicking.ts`). */
import {V3} from "../../../../anigraph";
import {RayPlaneIntersectionZ} from "../interactionmodes/GroundPicking";

describe("RayPlaneIntersectionZ", () => {
    test("a ray pointing down hits the plane", () => {
        const p = RayPlaneIntersectionZ(V3(1, 2, 10), V3(1, 2, 0), 0)!;
        expect(p.x).toBeCloseTo(1);
        expect(p.y).toBeCloseTo(2);
        expect(p.z).toBeCloseTo(0);
    });
    test("a slanted ray hits where it crosses the plane's height", () => {
        const p = RayPlaneIntersectionZ(V3(0, 0, 4), V3(4, 0, 0), 1)!;
        expect(p.x).toBeCloseTo(3);
        expect(p.z).toBeCloseTo(1);
    });
    test("a ray parallel to the plane, or pointing away from it, misses", () => {
        expect(RayPlaneIntersectionZ(V3(0, 0, 1), V3(5, 0, 1), 0)).toBeUndefined();
        expect(RayPlaneIntersectionZ(V3(0, 0, 1), V3(0, 0, 2), 0)).toBeUndefined();
    });
});
