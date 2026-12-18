import {V2, V3, VertexArray3D} from "../../../anigraph";

export class BoatGeometry {
    static Hull(length: number, width: number, depth: number, freeboard: number): VertexArray3D {
        const verts = VertexArray3D.CreateForRendering(true, true);

        // deck outline seen from above, stern is flat and the bow is a point
        const outline: number[][] = [
            [-0.5 * length, -0.5 * width],
            [0.1 * length, -0.5 * width],
            [0.5 * length, 0],
            [0.1 * length, 0.5 * width],
            [-0.5 * length, 0.5 * width],
        ];
        const deck = outline.map(p => [p[0], p[1], freeboard]);
        // keel is the same outline but shorter and narrower
        const keel = outline.map(p => [0.85 * p[0], 0.4 * p[1], -depth]);

        const uv = (p: number[]) => V2(p[0] / length + 0.5, (p[2] + depth) / (depth + freeboard));
        const addTri = (a: number[], b: number[], c: number[]) => {
            verts.addTriangleCCW(V3(a[0], a[1], a[2]), V3(b[0], b[1], b[2]), V3(c[0], c[1], c[2]), [uv(a), uv(b), uv(c)]);
        };

        const n = outline.length;

        // deck, fanning out from the first corner
        for (let i = 1; i < n - 1; i++) {
            addTri(deck[0], deck[i], deck[i + 1]);
        }

        // underside, same fan but flipped so it faces down
        for (let i = 1; i < n - 1; i++) {
            addTri(keel[0], keel[i + 1], keel[i]);
        }

        // sides, two triangles per outline edge
        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            addTri(deck[i], keel[i], keel[j]);
            addTri(deck[i], keel[j], deck[j]);
        }
        return verts;
    }
}