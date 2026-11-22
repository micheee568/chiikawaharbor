import React from "react";
import type {GalleryConfig} from "../GalleryTypes";
import {groupScenesBySection} from "../GallerySections";
import {GallerySectionView} from "./GallerySectionView";
import {GalleryPage, SectionNav} from "./style";

/**
 * A gallery's landing page (shown by `loadGalleryApp` when the URL has no `?scene=`). It lists every scene in
 * `config.scenes` as a card, grouped into sections (see `groupScenesBySection`), with jump links to each section at
 * the top. It creates no app state and loads no scene code.
 */
export function GalleryLanding(props: { config: GalleryConfig }) {
    const {config} = props;
    const sections = groupScenesBySection(config.scenes, config.sectionDepth ?? 1, config.sections);
    return (
        <GalleryPage>
            <h1>{config.title}</h1>
            {config.intro !== undefined && <p className={"gallery-intro"}>{config.intro}</p>}
            <SectionNav aria-label={"Gallery sections"}>
                {sections.map((section) => (
                    <a key={section.key} href={`#${section.key}`}>{section.info.title}</a>
                ))}
            </SectionNav>
            {sections.map((section) => (
                <GallerySectionView key={section.key} section={section}/>
            ))}
        </GalleryPage>
    );
}

/**
 * Shown when `?scene=` names a scene that isn't in the gallery (for example, an old link after a rename).
 */
export function GallerySceneNotFound(props: { sceneId: string, galleryHref: string }) {
    return (
        <GalleryPage>
            <h1>Scene not found</h1>
            <p>There is no scene named &ldquo;{props.sceneId}&rdquo; in this gallery.</p>
            <p><a href={props.galleryHref}>&larr; Back to Gallery</a></p>
        </GalleryPage>
    );
}
