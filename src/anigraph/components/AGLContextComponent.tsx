import React, {useEffect, useRef} from "react";
import {AGLRenderWindow} from "../rendering";

/**
 * Props for {@link AGLContextComponent}.
 * @internal
 */
export type AGLContextComponentProps = {
    renderWindow:AGLRenderWindow
    children?: React.ReactNode
}

/**
 * React component that hosts a Three.js render window: it renders a container `div`, and after each render it
 * points `renderWindow` at that container and starts rendering (joining the app state's frame loop); it stops
 * rendering when it unmounts. Any children are drawn inside the container.
 */
export function AGLContextComponent(props:AGLContextComponentProps) {
    const container = useRef(null as unknown as HTMLDivElement);
    useEffect(() => {
        props.renderWindow.setContainer(container.current);
        props.renderWindow.startRendering();
    });
    // Leave the app state's frame loop when this host unmounts (or is given a different window). This is a separate
    // effect from the one above, which re-runs after every render: cleaning up there would unregister and re-register
    // the window on every render and shuffle the order windows are drawn in.
    const renderWindow = props.renderWindow;
    useEffect(() => {
        return () => renderWindow.stopRendering();
    }, [renderWindow]);
    return (
        <div className="canvas anigraph-parent">
            <div
                className="anigraphcontainer"
                ref={container}
                key={props.renderWindow.uid}
                >
                {props.children}
            </div>
        </div>
    );
}
