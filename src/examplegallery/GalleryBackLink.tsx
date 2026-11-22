import React from "react";
import styled from "styled-components";

/** A slim bar at the top of the page that holds the link. Fixed height, so it never changes the canvas's sizing. */
const BackLinkBar = styled.div`
  height: 2.25rem;
  display: flex;
  align-items: center;
  padding: 0 1rem;
  font-size: 0.95rem;

  a {
    text-decoration: none;
  }

  a:hover {
    text-decoration: underline;
  }
`;

/**
 * The "← Back to Gallery" link that a scene shows at the top of the page when it was opened from the gallery build
 * (see `GalleryMain.tsx`). `SceneApp.tsx` only renders it while the scene is not in full-window mode.
 */
export function GalleryBackLink(props: { href: string }) {
    return (
        <BackLinkBar className={"gallery-back-link"}>
            <a href={props.href}>&larr; Back to Gallery</a>
        </BackLinkBar>
    );
}
