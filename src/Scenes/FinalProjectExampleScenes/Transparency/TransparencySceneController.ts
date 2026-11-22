import * as THREE from "three";
import {ATriangleMeshView, GetAppState} from "../../../anigraph";
import {ASceneController3D} from "../../../anigraph/starter/Scene3D/ASceneController3D";
import {ExampleBotModel, ExampleBotView, ExampleTerrainModel, ExampleTerrainView} from "../common";
import {ColorPanelModel} from "./nodes";
import {
    RENDER_ORDERS,
    TransparencyControls as C,
    TransparencySceneModel,
} from "./TransparencySceneModel";

/** The Three.js blending mode for each BlendMode choice. */
const BLENDING: { [name: string]: THREE.Blending } = {
    Normal: THREE.NormalBlending,          // color·alpha + what's behind·(1 − alpha)
    Additive: THREE.AdditiveBlending,      // color·alpha + what's behind
    Subtractive: THREE.SubtractiveBlending, // what's behind − color
    Multiply: THREE.MultiplyBlending,      // what's behind × color
};

/**
 * # Transparency: the scene controller
 *
 * Ties the controls to the settings that decide how see-through things are drawn. Most of them are settings of the
 * **material** (`blending`, `depthWrite`, `depthTest`); one is a setting of each **node** (`renderOrder`); and one is
 * a setting of the **renderer** (`sortObjects`), which belongs to the window, so it lives here in the controller.
 */
export class TransparencySceneController extends ASceneController3D {
    get model(): TransparencySceneModel {
        return this._model as TransparencySceneModel;
    }

    initModelViewSpecs(): void {
        super.initModelViewSpecs();
        this.addModelViewSpec(ExampleTerrainModel, ExampleTerrainView);
        this.addModelViewSpec(ExampleBotModel, ExampleBotView);
        this.addModelViewSpec(ColorPanelModel, ATriangleMeshView);
    }

    async initScene(): Promise<void> {
        await super.initScene();
        this.initSkyBoxCubeMap();

        // Apply every control now, and again whenever it changes.
        const apply = () => this.applyTransparencySettings();
        for (const name of Object.values(C)) {
            this.subscribeToAppState(name, apply);
        }
        apply();
    }

    /** Copies the controls into the material, the panels and the renderer. */
    applyTransparencySettings() {
        const s = (name: string) => GetAppState().getState(name);
        const material = this.model.panelMaterial;

        // Opacity: the alpha of the panels' vertex colors.
        this.model.setPanelAlpha(s(C.Alpha));

        // Blending: how a panel's color is combined with the color already in the picture behind it.
        material.setBlendingMode(BLENDING[s(C.BlendMode)] ?? THREE.NormalBlending);
        // Depth test: skip pixels that are behind something already drawn.
        material.depthTest = s(C.DepthTest);
        // Depth write: record this surface's depth, so things drawn *later* behind it are skipped.
        material.depthWrite = s(C.DepthWrite);
        // Tell the panels' views their material changed.
        this.model.panels.forEach(panel => panel.signalMaterialUpdate());

        // Render order: a per-node number. When the renderer sorts, lower numbers draw first, before it looks at
        // distance. (Three.js only uses it when sortObjects is on.)
        const order = s(C.RenderOrder);
        this.model.panels.forEach((panel, i) => {
            if (order === RENDER_ORDERS[1]) {
                panel.renderOrder = i;        // red (0), green (1), blue (2): front to back
            } else if (order === RENDER_ORDERS[2]) {
                panel.renderOrder = 2 - i;    // blue first: back to front
            } else {
                panel.renderOrder = 0;
            }
        });

        // Sorting: when on, the renderer sorts transparent objects from farthest to nearest each frame (by each
        // object's center). When off (the engine's default for 3D scenes), they draw in the order they were added.
        // Either way, opaque objects are drawn before transparent ones.
        this.renderer.sortObjects = s(C.SortObjects);
    }
}
