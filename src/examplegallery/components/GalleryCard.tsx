import React from "react";
import type {GallerySceneEntry} from "../GalleryTypes";
import {thumbnailFor} from "../GalleryThumbnails";
import {CardLink, ThumbnailFrame} from "./style";

/** Up to two initials from a title ("Particle Stream" gives "PS"), for a card with no thumbnail. */
function initials(title: string): string {
    return title
        .split(/\s+/)
        .filter((word) => /^[A-Za-z0-9]/.test(word))
        .slice(0, 2)
        .map((word) => word[0].toUpperCase())
        .join("");
}

/**
 * One scene's card on the gallery landing page: thumbnail (image, looping muted video, or an initials placeholder),
 * title and description. The whole card links to `./?scene=<id>`, which reloads the page with that scene.
 */
export function GalleryCard(props: { scene: GallerySceneEntry }) {
    const {scene} = props;
    const thumbnail = thumbnailFor(scene);
    return (
        <CardLink href={`./?scene=${encodeURIComponent(scene.id)}`}>
            <div className={"card"}>
                <ThumbnailFrame>
                    {thumbnail === undefined ? (
                        <span className={"gallery-thumbnail-placeholder"}>{initials(scene.title)}</span>
                    ) : thumbnail.isVideo ? (
                        <video src={thumbnail.url} autoPlay muted loop playsInline/>
                    ) : (
                        <img src={thumbnail.url} alt={""} loading={"lazy"}/>
                    )}
                </ThumbnailFrame>
                <div className={"card-body"}>
                    <h3 className={"card-title"}>{scene.title}</h3>
                    <p className={"card-text"}>{scene.description}</p>
                </div>
            </div>
        </CardLink>
    );
}
