import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min';
import React, {useEffect, useState} from "react";
import {MainComponent, GUIComponent, MultiWindowLayout} from "./Component";
import {GalleryBackLink} from "./examplegallery/GalleryBackLink";
import {SceneDescriptionPanel} from "./Component/SceneDescriptionPanel";
import {Layout, GUIBottomComponent, DefaultAppComponent} from "./Component";
import {CreateAppState, ControlPanel, ContextType, AppStateEnums} from "./anigraph";
import type {AppClassesSpec, RenderWindowSpec} from "./anigraph";
import {loadExampleAssetDetails} from "./anigraph/starter/ExampleAssets";

/** Options for {@link createSceneApp}. */
export interface SceneAppOptions {
    /**
     * When set, a "Back to Gallery" link to this href is drawn above the layout while the scene is not in full-window
     * mode. The gallery builds (`examplegallery/GalleryApp.tsx`) set it; `MainApp.tsx` doesn't.
     */
    galleryHref?: string;
}

/** The app-state key of the control-panel checkbox that switches between full-window and card layout. */
const USE_FULL_WINDOW_LAYOUT_KEY = "UseFullWindowLayout";

/**
 * Boots a scene (scene model, app state, render windows, the full-window checkbox) and returns the React component
 * that renders it. This is the code that used to sit at the top level of `MainApp.tsx`; both `MainApp.tsx` and the
 * gallery builds (`examplegallery/GalleryApp.tsx`) call it.
 *
 * Call it at most once per page load, and outside React rendering: the app state is a global singleton, and creating
 * it a second time throws.
 *
 * @param AppClasses - what the scene's `index.ts` default-exports.
 * @param options - see {@link SceneAppOptions}.
 */
export function createSceneApp(AppClasses: AppClassesSpec, options: SceneAppOptions = {}): React.FC {
    loadExampleAssetDetails();

    const AppComponentClass = AppClasses.ComponentClass ?? DefaultAppComponent;
    /**
     * A multi-window scene lists its windows in `RenderWindows` (see `RenderWindowSpec`); a single-window scene gives
     * only `SceneControllerClass`.
     */
    const RENDER_WINDOW_SPECS: RenderWindowSpec[] | undefined = AppClasses.RenderWindows;

    const sceneModel = new AppClasses.SceneModelClass();
    const appState = CreateAppState(sceneModel);
    sceneModel.initAppState(appState);

    if (RENDER_WINDOW_SPECS !== undefined) {
        // Multi-window: one window (and controller) per spec, all on the shared scene model. The first is the main window.
        if (RENDER_WINDOW_SPECS.length < 1 || RENDER_WINDOW_SPECS[0].name !== AppStateEnums.MAIN_RENDER_WINDOW) {
            throw new Error(`RenderWindows must list the main window ("${AppStateEnums.MAIN_RENDER_WINDOW}") first.`);
        }
        for (const spec of RENDER_WINDOW_SPECS) {
            appState.addRenderWindow(spec.name, spec.SceneControllerClass);
            // The spec's layout is the window's starting layout; the scene can change it with setRenderWindowLayout.
            appState.setRenderWindowLayout(spec.name, spec.layout ?? {});
        }
    } else {
        // Single window, as before. Only this path reads `SceneControllerClass`.
        const SceneControllerClass = AppClasses.SceneControllerClass;
        if (SceneControllerClass === undefined) {
            throw new Error("AppClasses needs a SceneControllerClass (or a RenderWindows list).");
        }
        const contextType: ContextType = (SceneControllerClass as any).contextType ?? ContextType.THREEJS;
        if (contextType === ContextType.TWOJS) {
            appState.createMainTwoRenderWindow(SceneControllerClass);
        } else {
            appState.createMainRenderWindow(SceneControllerClass);
        }
    }
    const initConfirmation = appState.confirmInitialized();

    /** A scene can start with the canvas filling the window by setting `StartInFullWindow: true` in its index.ts. */
    const START_IN_FULL_WINDOW: boolean = !!AppClasses.StartInFullWindow;
    appState.addCheckboxControl(USE_FULL_WINDOW_LAYOUT_KEY, START_IN_FULL_WINDOW);
    /** A scene can set its canvas's aspect ratio outside full-window mode with `CanvasAspect` in its index.ts (default 1). */
    const CANVAS_ASPECT: number | undefined = AppClasses.CanvasAspect;

    const galleryHref = options.galleryHref;
    /** A scene can describe itself with `Description` in its index.ts; it is shown above the render window. */
    const SCENE_DESCRIPTION = AppClasses.Description;

    function SceneApp() {
        const [useFullWindowLayout, setUseFullWindowLayout] = useState<boolean>(
            !!(appState.getState(USE_FULL_WINDOW_LAYOUT_KEY) ?? START_IN_FULL_WINDOW)
        );

        useEffect(() => {

            initConfirmation.then(() => {
                    console.log("Main Initialized.");
                    appState.updateControlPanel();
                    // Fit each camera to its canvas now that the cameras exist. A resize before this point (such as the
                    // one when the page first lays out) is skipped because there's no camera yet, so a scene that starts
                    // in full-window mode, with a non-square canvas, would otherwise draw stretched.
                    for (const name in appState.renderWindows) {
                        const renderWindow = appState.renderWindows[name];
                        renderWindow.sceneController.onWindowResize(renderWindow);
                    }
                }
            );
        }, []);

        // Keep this component's layout choice in sync with the control-panel checkbox.
        useEffect(() => {
            const listener = appState.addStateValueListener(USE_FULL_WINDOW_LAYOUT_KEY, (v: boolean) => {
                setUseFullWindowLayout(!!v);
            });
            return () => listener.deactivate();
        }, []);

        // The canvas is only resized in response to the browser's native "resize" event, so
        // toggling the CSS layout above doesn't by itself make the renderer re-measure its
        // container. Explicitly trigger that resize (once the new layout has been painted)
        // whenever the toggle changes.
        useEffect(() => {
            const frame = requestAnimationFrame(() => {
                for (const name in appState.renderWindows) {
                    const renderWindow = appState.renderWindows[name];
                    renderWindow.sceneController.onWindowResize(renderWindow);
                }
            });
            return () => cancelAnimationFrame(frame);
        }, [useFullWindowLayout]);

        return (
            <>
                {/* Only in the gallery build, and only in card layout (the full-window canvas covers the page). */}
                {galleryHref !== undefined && !useFullWindowLayout && <GalleryBackLink href={galleryHref}/>}
                {/* The scene's description (`Description` in its index.ts), in card layout only. */}
                {SCENE_DESCRIPTION !== undefined && !useFullWindowLayout &&
                    <SceneDescriptionPanel description={SCENE_DESCRIPTION}/>}
                <Layout $fullWindow={useFullWindowLayout} $canvasAspect={CANVAS_ASPECT}>
                    <div className={"control-panel-parent"}>
                        <ControlPanel appState={appState}></ControlPanel>
                    </div>
                    <div className={"container-fluid"} id={"anigraph-app-div"}>
                        {RENDER_WINDOW_SPECS !== undefined ? (
                            // Several windows side by side, with the scene's GUI above them.
                            <MultiWindowLayout appState={appState} windowSpecs={RENDER_WINDOW_SPECS}>
                                <GUIComponent appState={appState}>
                                    <AppComponentClass model={sceneModel}></AppComponentClass>
                                </GUIComponent>
                            </MultiWindowLayout>
                        ) : (
                            <div className={"row anigraph-row"}>
                                <div
                                    className={`col-${appState.getState("CanvasColumnSize") ?? 10} anigraph-component-container`}>
                                    <MainComponent renderWindow={appState.mainRenderWindow} name={appState.sceneModel.name}>
                                        <GUIComponent appState={appState}>
                                            <AppComponentClass model={sceneModel}></AppComponentClass>
                                        </GUIComponent>
                                    </MainComponent>
                                </div>
                            </div>
                        )}
                        <div className={"row"}>
                            <div
                                className={`col-${appState.getState("CanvasColumnSize") ?? 10} anigraph-component-container`}>
                                <GUIBottomComponent appState={appState}>
                                </GUIBottomComponent>
                            </div>
                        </div>
                    </div>
                </Layout>
            </>
        );
    }
    return SceneApp;
}
