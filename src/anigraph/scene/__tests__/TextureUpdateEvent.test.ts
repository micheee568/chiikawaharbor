/**
 * Tests for the node model's `TEXTURE_UPDATE` event: `signalTextureUpdate()` signals it, and
 * `TexturedPolygonModel2D.setTexture` calls that, so `addTextureUpdateListener` callbacks run.
 */
// Import order matters: see the note in RenderMatrix.test.ts.
import {AMeshModel2D} from "../nodes/2d/mesh2d/AMeshModel2D";
import {ANodeModel} from "../nodeModel";
import {TexturedPolygonModel2D} from "../../starter/nodes/textured";

describe("TEXTURE_UPDATE", () => {
    test("signalTextureUpdate passes the node to TEXTURE_UPDATE listeners, synchronously", () => {
        const node = new AMeshModel2D();
        const seen: any[] = [];
        node.addEventListener(ANodeModel.NodeModelEvents.TEXTURE_UPDATE, (self: any) => seen.push(self));
        node.signalTextureUpdate();
        expect(seen).toEqual([node]);
    });

    test("TexturedPolygonModel2D.setTexture sets the diffuse texture, then signals the update", () => {
        const node = new TexturedPolygonModel2D();
        const order: string[] = [];
        const fakeMaterial = {setTexture: jest.fn(() => order.push("setTexture"))};
        Object.defineProperty(node, "material", {get: () => fakeMaterial});
        node.addTextureUpdateListener(() => order.push("listener"));
        const texture = {name: "t"} as any;
        node.setTexture(texture);
        expect(fakeMaterial.setTexture).toHaveBeenCalledWith("diffuse", texture);
        expect(order).toEqual(["setTexture", "listener"]);
    });

    test("COLOR_UPDATE is no longer defined (nothing ever signaled it)", () => {
        expect((ANodeModel.NodeModelEvents as any).COLOR_UPDATE).toBeUndefined();
    });
});
