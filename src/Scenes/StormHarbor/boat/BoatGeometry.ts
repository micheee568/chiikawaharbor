import {V2, V3, VertexArray3D} from "../../../anigraph";

export class BoatGeometry {
    static NewVerts(): VertexArray3D {
        return VertexArray3D.CreateForRendering(true, true);
    }

    static AddTri(verts: VertexArray3D, a: number[], b: number[], c: number[]) {
        const uv = (p: number[]) => V2(p[0], p[1]);
        verts.addTriangleCCW(V3(a[0], a[1], a[2]), V3(b[0], b[1], b[2]), V3(c[0], c[1], c[2]), [uv(a), uv(b), uv(c)]);
    }

    static AddQuad(verts: VertexArray3D, a: number[], b: number[], c: number[], d: number[]) {
        BoatGeometry.AddTri(verts, a, b, c);
        BoatGeometry.AddTri(verts, a, c, d);
    }

    // corners 0 to 3 are the bottom, counterclockwise from above, and 4 to 7 are the top above them
    static AddHex(verts: VertexArray3D, c: number[][]) {
        BoatGeometry.AddQuad(verts, c[0], c[3], c[2], c[1]);
        BoatGeometry.AddQuad(verts, c[4], c[5], c[6], c[7]);
        BoatGeometry.AddQuad(verts, c[0], c[1], c[5], c[4]);
        BoatGeometry.AddQuad(verts, c[1], c[2], c[6], c[5]);
        BoatGeometry.AddQuad(verts, c[2], c[3], c[7], c[6]);
        BoatGeometry.AddQuad(verts, c[3], c[0], c[4], c[7]);
    }

    static AddBox(verts: VertexArray3D, min: number[], max: number[]) {
        const bottom = [[min[0], min[1], min[2]], [max[0], min[1], min[2]], [max[0], max[1], min[2]], [min[0], max[1], min[2]]];
        const top = bottom.map(p => [p[0], p[1], max[2]]);
        BoatGeometry.AddHex(verts, bottom.concat(top));
    }

    static AddPrism(verts: VertexArray3D, cx: number, cy: number, z0: number, z1: number, radius: number, sides: number) {
        const bottom: number[][] = [];
        const top: number[][] = [];
        for (let k = 0; k < sides; k++) {
            const angle = 2 * Math.PI * k / sides;
            bottom.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle), z0]);
            top.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle), z1]);
        }
        for (let k = 0; k < sides; k++) {
            const j = (k + 1) % sides;
            BoatGeometry.AddQuad(verts, bottom[k], bottom[j], top[j], top[k]);
        }
        for (let k = 1; k < sides - 1; k++) {
            BoatGeometry.AddTri(verts, top[0], top[k], top[k + 1]);
            BoatGeometry.AddTri(verts, bottom[0], bottom[k + 1], bottom[k]);
        }
    }

    // deck outline seen from above, starboard side first, then the bow, then the port side
    static Outline(length: number, width: number): number[][] {
        const half = (x: number) => {
            const s = (x - 0.1 * length) / (0.4 * length);
            return s <= 0 ? 0.5 * width : 0.5 * width * (1 - Math.pow(s, 1.6));
        };
        const xs = [-0.5, -0.2, 0.1, 0.2, 0.3, 0.4].map(f => f * length);
        const starboard = xs.map(x => [x, -half(x)]);
        const port = xs.slice().reverse().map(x => [x, half(x)]);
        return starboard.concat([[0.5 * length, 0]], port);
    }

    // the deck is flat toward the stern and rises toward the bow
    static Sheer(x: number, length: number, freeboard: number): number {
        const s = Math.max(0, Math.min(1, (x - 0.2 * length) / (0.3 * length)));
        return freeboard + 0.28 * s * s;
    }

    static DeckRing(length: number, width: number, freeboard: number): number[][] {
        return BoatGeometry.Outline(length, width).map(p => [p[0], p[1], BoatGeometry.Sheer(p[0], length, freeboard)]);
    }

    static WaterRing(length: number, width: number): number[][] {
        return BoatGeometry.Outline(length, width).map(p => [0.97 * p[0], 0.94 * p[1], 0]);
    }

    static KeelRing(length: number, width: number, depth: number): number[][] {
        return BoatGeometry.Outline(length, width).map(p => [0.85 * p[0], 0.4 * p[1], -depth]);
    }

    static Hull(length: number, width: number, depth: number, freeboard: number): VertexArray3D {
        const verts = BoatGeometry.NewVerts();
        const deck = BoatGeometry.DeckRing(length, width, freeboard);
        const water = BoatGeometry.WaterRing(length, width);
        const keel = BoatGeometry.KeelRing(length, width, depth);
        const n = deck.length;

        for (let i = 1; i < n - 1; i++) {
            BoatGeometry.AddTri(verts, deck[0], deck[i], deck[i + 1]);
        }
        for (let i = 1; i < n - 1; i++) {
            BoatGeometry.AddTri(verts, keel[0], keel[i + 1], keel[i]);
        }
        // two bands on each side, deck to waterline and waterline to keel
        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            BoatGeometry.AddTri(verts, deck[i], water[i], water[j]);
            BoatGeometry.AddTri(verts, deck[i], water[j], deck[j]);
            BoatGeometry.AddTri(verts, water[i], keel[i], keel[j]);
            BoatGeometry.AddTri(verts, water[i], keel[j], water[j]);
        }
        return verts;
    }

    // a painted band just outside the hull sides
    static HullStripe(length: number, width: number, freeboard: number, u0: number, u1: number): VertexArray3D {
        const verts = BoatGeometry.NewVerts();
        const deck = BoatGeometry.DeckRing(length, width, freeboard);
        const water = BoatGeometry.WaterRing(length, width);
        const n = deck.length;

        // outward direction at each point, from the two edges that meet there
        const normals: number[][] = [];
        for (let i = 0; i < n; i++) {
            const prev = deck[(i + n - 1) % n];
            const next = deck[(i + 1) % n];
            const ex = next[0] - prev[0];
            const ey = next[1] - prev[1];
            const len = Math.sqrt(ex * ex + ey * ey);
            normals.push([ey / len, -ex / len]);
        }
        const at = (i: number, u: number) => [
            water[i][0] + u * (deck[i][0] - water[i][0]) + 0.012 * normals[i][0],
            water[i][1] + u * (deck[i][1] - water[i][1]) + 0.012 * normals[i][1],
            water[i][2] + u * (deck[i][2] - water[i][2]),
        ];
        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            BoatGeometry.AddTri(verts, at(i, u1), at(i, u0), at(j, u0));
            BoatGeometry.AddTri(verts, at(i, u1), at(j, u0), at(j, u1));
        }
        return verts;
    }

    // a low rail all the way around the deck edge
    static Rail(length: number, width: number, freeboard: number, height: number, thickness: number): VertexArray3D {
        const verts = BoatGeometry.NewVerts();
        const deck = BoatGeometry.DeckRing(length, width, freeboard);
        const n = deck.length;
        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            const ex = deck[j][0] - deck[i][0];
            const ey = deck[j][1] - deck[i][1];
            const len = Math.sqrt(ex * ex + ey * ey);
            const nx = ey / len;
            const ny = -ex / len;
            const outerI = deck[i];
            const outerJ = deck[j];
            const innerJ = [outerJ[0] - nx * thickness, outerJ[1] - ny * thickness, outerJ[2]];
            const innerI = [outerI[0] - nx * thickness, outerI[1] - ny * thickness, outerI[2]];
            const bottom = [outerI, outerJ, innerJ, innerI];
            const top = bottom.map(p => [p[0], p[1], p[2] + height]);
            BoatGeometry.AddHex(verts, bottom.concat(top));
        }
        return verts;
    }

    static RailPosts(length: number, width: number, freeboard: number): VertexArray3D {
        const verts = BoatGeometry.NewVerts();
        const outline = BoatGeometry.Outline(length, width);

        for (let i = 0; i < outline.length; i += 2) {
            const x = outline[i][0];
            const y = outline[i][1];
            const z = BoatGeometry.Sheer(x, length, freeboard);

            BoatGeometry.AddBox(
                verts,
                [x - 0.025, y - 0.025, z],
                [x + 0.025, y + 0.025, z + 0.22]
            );
        }

        return verts;
    }

    // thin planks along the flat part of the deck, with gaps between them
    static DeckPlanks(freeboard: number): VertexArray3D {
        const verts = BoatGeometry.NewVerts();
        for (let k = 0; k < 8; k++) {
            const y = -0.63 + k * 0.18;
            BoatGeometry.AddBox(verts, [-1.95, y - 0.07, freeboard], [0.35, y + 0.07, freeboard + 0.02]);
        }
        return verts;
    }

    // four cleats and a bollard near the bow
    static Fittings(freeboard: number): VertexArray3D {
        const verts = BoatGeometry.NewVerts();
        for (const x of [0.3, -1.8]) {
            for (const y of [-0.68, 0.68]) {
                BoatGeometry.AddBox(verts, [x - 0.09, y - 0.025, freeboard], [x + 0.09, y + 0.025, freeboard + 0.05]);
                BoatGeometry.AddBox(verts, [x - 0.015, y - 0.03, freeboard], [x + 0.015, y + 0.03, freeboard + 0.1]);
            }
        }
        BoatGeometry.AddPrism(verts, 1.2, 0, freeboard - 0.05, freeboard + 0.2, 0.06, 8);
        return verts;
    }

    static Crates(freeboard: number): VertexArray3D {
        const verts = BoatGeometry.NewVerts();
        BoatGeometry.AddBox(verts, [0.4, -0.6, freeboard], [0.7, -0.3, freeboard + 0.3]);
        BoatGeometry.AddBox(verts, [-1.95, -0.2, freeboard], [-1.55, 0.2, freeboard + 0.25]);
        return verts;
    }

    static Barrel(freeboard: number): VertexArray3D {
        const verts = BoatGeometry.NewVerts();
        BoatGeometry.AddPrism(verts, 0.55, 0.42, freeboard, freeboard + 0.34, 0.17, 12);
        return verts;
    }

    // the motor body, with its origin at the pivot where it hangs off the stern
    static MotorBody(): VertexArray3D {
        const verts = BoatGeometry.NewVerts();
        BoatGeometry.AddBox(verts, [-0.12, -0.14, -0.05], [0.12, 0.14, 0.3]);
        BoatGeometry.AddBox(verts, [-0.04, -0.05, -0.85], [0.04, 0.05, -0.05]);
        return verts;
    }

    // two blades in a cross, spinning about the x axis
    static Propeller(): VertexArray3D {
        const verts = BoatGeometry.NewVerts();
        BoatGeometry.AddBox(verts, [-0.015, -0.16, -0.025], [0.015, 0.16, 0.025]);
        BoatGeometry.AddBox(verts, [-0.015, -0.025, -0.16], [0.015, 0.025, 0.16]);
        return verts;
    }

    // a small flag seen from both sides, streaming along local x
    static Pennant(): VertexArray3D {
        const verts = BoatGeometry.NewVerts();
        const a = [0, 0, 0];
        const b = [0.5, 0, 0.05];
        const c = [0, 0, 0.2];
        BoatGeometry.AddTri(verts, a, b, c);
        BoatGeometry.AddTri(verts, a, c, b);
        return verts;
    }
}