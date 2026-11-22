import React, {useEffect, useRef, useState} from "react";
import styled from "styled-components";
import type {AppState, RenderWindowLayout, RenderWindowSpec} from "../anigraph";
import {RENDER_WINDOW_LAYOUT_FIELDS} from "../anigraph/appstate/RenderWindowSpec";
import {AContextComponent} from "./AContextComponent";

/**
 * Styles for the multi-window row. They override the single-window layout rules in `style.ts`:
 * - `.anigraph-parent` is `position: fixed` (covering the browser window) in full-window mode, which would stack every
 *   window on top of each other, so it is kept in normal flow here;
 * - each canvas container gets a definite height from its card's `aspect-ratio` (`--anigraph-window-aspect`), because
 *   the render window sizes its canvas from the container's `clientWidth/clientHeight`, and a zero height would give
 *   the camera a zero aspect ratio.
 */
const MultiWindowRow = styled.div`
  .anigraph-parent {
    position: relative;
    height: auto;
  }
  .anigraphcontainer {
    width: 100%;
    max-width: 100%;
    height: auto;
    max-height: none;
    aspect-ratio: var(--anigraph-window-aspect, 1);
    /* Without this, the drawing surface's initial size (Two.js starts at 800x600) stretches the aspect-ratio box,
       and the window then sizes itself to that stretched box. */
    overflow: hidden;
  }
  .anigraphcontainer > canvas, .anigraphcontainer > svg {
    display: block;
  }
  .card {
    height: auto;
  }
`;

/** Props for {@link MultiWindowLayout}. */
type MultiWindowLayoutProps = {
    /** The app state whose `renderWindows` hold a window for each spec. */
    appState: AppState;
    /** The windows to show, in order (the same list the scene's `index.ts` gives as `RenderWindows`). */
    windowSpecs: RenderWindowSpec[];
    /** Content shown above the row of windows (e.g. the scene's GUI component). */
    children?: React.ReactNode;
};

/**
 * Lays out several render windows side by side: one bootstrap card per window, in one row, which wraps to a stack on
 * narrow screens (`col-12` below the `md` breakpoint). Each card's body hosts the window through
 * {@link AContextComponent}, which picks the Three.js or Two.js host component from the window's controller.
 *
 * Used by `MainApp.tsx` when the scene's `AppClasses` has a `RenderWindows` list; single-window scenes keep using
 * `MainComponent`.
 *
 * Each window's column span and aspect ratio come from the app state (`AppState.getRenderWindowLayout`), which starts
 * from the spec's `layout`. When the scene changes one with `AppState.setRenderWindowLayout`, this component
 * re-renders and, once the new layout has been painted, calls every window's `onWindowResize`: render windows only
 * re-measure their canvases on the browser's `resize` event, and a layout change doesn't fire one.
 */
export function MultiWindowLayout(props: MultiWindowLayoutProps) {
    const {appState} = props;
    // Default to an equal share of the 12 bootstrap columns.
    const defaultSpan = Math.max(1, Math.floor(12 / Math.max(1, props.windowSpecs.length)));

    /** Every window's current layout, by name; a new object whenever one changes, so React re-renders. */
    const readLayouts = () => {
        const layouts: { [name: string]: RenderWindowLayout | undefined } = {};
        for (const spec of props.windowSpecs) {
            layouts[spec.name] = appState.getRenderWindowLayout(spec.name) ?? spec.layout;
        }
        return layouts;
    };
    const [layouts, setLayouts] = useState(readLayouts);

    /** Re-reads the layouts, keeping the old state object (so nothing re-renders or resizes) if none changed. */
    const refreshLayouts = () => setLayouts(previous => {
        const next = readLayouts();
        const same = props.windowSpecs.every(spec => RENDER_WINDOW_LAYOUT_FIELDS.every(
            field => previous[spec.name]?.[field] === next[spec.name]?.[field]));
        return same ? previous : next;
    });

    // Follow layout changes made through the app state.
    useEffect(() => {
        const listener = appState.addRenderWindowLayoutListener(() => refreshLayouts());
        // A change made before this effect ran (e.g. while the scene initialized) would otherwise be missed.
        refreshLayouts();
        return () => listener.deactivate();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [appState]);

    // After a layout change has been painted, make every window re-measure its canvas (and so resize its camera).
    // Skipped on the first render: MainApp already resizes every window once the scene is initialized.
    const isFirstLayout = useRef(true);
    useEffect(() => {
        if (isFirstLayout.current) {
            isFirstLayout.current = false;
            return;
        }
        const frame = requestAnimationFrame(() => {
            for (const name in appState.renderWindows) {
                const renderWindow = appState.renderWindows[name];
                renderWindow.sceneController.onWindowResize(renderWindow);
            }
        });
        return () => cancelAnimationFrame(frame);
    }, [layouts, appState]);

    return (
        <div className={"multi-window-layout"}>
            {props.children}
            <MultiWindowRow className={"row anigraph-row"}>
                {props.windowSpecs.map((spec, index) => {
                    const renderWindow = props.appState.getRenderWindow(spec.name);
                    if (!renderWindow) {
                        throw new Error(`MultiWindowLayout: no render window named "${spec.name}" (call appState.addRenderWindow first)`);
                    }
                    const layout = layouts[spec.name];
                    const colSpan = layout?.colSpan ?? defaultSpan;
                    const aspect = layout?.aspect ?? 1;
                    // The custom property is read by the `.anigraphcontainer` rule above.
                    const cardStyle = {"--anigraph-window-aspect": String(aspect)} as React.CSSProperties;
                    // The row is a flex container, so `order` moves the card without remounting its canvas.
                    const columnStyle: React.CSSProperties = {order: layout?.order ?? index};
                    return (
                        <div key={spec.name} className={`col-12 col-md-${colSpan} anigraph-component-container`}
                             style={columnStyle}>
                            <div className={"card"} style={cardStyle}>
                                <h5 className={"card-header"}>{spec.title ?? spec.name}</h5>
                                <div className={"card-body"}>
                                    <AContextComponent renderWindow={renderWindow}/>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </MultiWindowRow>
        </div>
    );
}
