import React from "react";
import styled from "styled-components";
import type {SceneDescriptionSpec} from "../anigraph";

/** The panel: a light box the width of the page content, above the render window. */
const Panel = styled.div`
  margin: 0.5rem 1rem 0.25rem;
  padding: 0.6rem 0.9rem;
  background: #ffffff;
  border: 1px solid #d8d8d8;
  border-radius: 4px;
  font-size: 0.9rem;
  line-height: 1.35;
  /* Leave room for the control panel, which floats over the top right of the page. */
  max-width: calc(100% - 320px);

  h2 {
    font-size: 1.15rem;
    margin: 0 0 0.3rem;
  }
  p {
    margin: 0 0 0.35rem;
  }
  .scene-description-lists {
    display: flex;
    flex-wrap: wrap;
    gap: 0 2rem;
  }
  .scene-description-lists > div {
    flex: 1 1 18rem;
  }
  h3 {
    font-size: 0.9rem;
    font-weight: 600;
    margin: 0.25rem 0 0.15rem;
  }
  ul {
    margin: 0;
    padding-left: 1.2rem;
  }
  code {
    font-size: 0.85em;
    color: #9c2a52;
  }
`;

/**
 * Renders text with `backtick` spans as inline code (the only markup descriptions use). Exported for tests.
 */
export function WithInlineCode(props: { text: string }) {
    // Splitting on a capturing group keeps the delimited parts at the odd indices.
    const parts = props.text.split(/`([^`]+)`/);
    return (
        <>
            {parts.map((part, i) => i % 2 === 1 ? <code key={i}>{part}</code> : <React.Fragment key={i}>{part}</React.Fragment>)}
        </>
    );
}

/** One titled list ("Demonstrates", "Try"), or nothing if it has no items. */
function DescriptionList(props: { heading: string, items?: string[] }) {
    if (!props.items || props.items.length === 0) {
        return null;
    }
    return (
        <div>
            <h3>{props.heading}</h3>
            <ul>
                {props.items.map((item, i) => <li key={i}><WithInlineCode text={item}/></li>)}
            </ul>
        </div>
    );
}

/**
 * A scene's description (its `Description` in `index.ts`), drawn by `SceneApp.tsx` above the render window. It isn't
 * drawn in full-window mode, where the canvas covers the page.
 */
export function SceneDescriptionPanel(props: { description: SceneDescriptionSpec }) {
    const d = props.description;
    return (
        <Panel className={"scene-description-panel"}>
            {d.title !== undefined && <h2>{d.title}</h2>}
            <p><WithInlineCode text={d.summary}/></p>
            {(d.details ?? []).map((section, i) => (
                <div className={"scene-description-section"} key={i}>
                    <h3>{section.heading}</h3>
                    {section.paragraphs.map((text, j) => <p key={j}><WithInlineCode text={text}/></p>)}
                </div>
            ))}
            <div className={"scene-description-lists"}>
                <DescriptionList heading={"Demonstrates"} items={d.features}/>
                <DescriptionList heading={"Try"} items={d.controls}/>
            </div>
        </Panel>
    );
}
