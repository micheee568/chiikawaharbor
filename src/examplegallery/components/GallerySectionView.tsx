import React from "react";
import type {GallerySection} from "../GallerySections";
import {GalleryCard} from "./GalleryCard";
import {SectionBlock} from "./style";

/**
 * One section of the gallery landing page: its heading, optional description, and a responsive grid of its scenes'
 * cards. The `id` is the section key, so the landing page's `#<key>` links jump here.
 */
export function GallerySectionView(props: { section: GallerySection }) {
    const {section} = props;
    return (
        <SectionBlock id={section.key}>
            <h2>{section.info.title}</h2>
            {section.info.description !== undefined && (
                <p className={"gallery-section-description"}>{section.info.description}</p>
            )}
            <div className={"row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-4"}>
                {section.scenes.map((scene) => (
                    <div className={"col"} key={scene.id}>
                        <GalleryCard scene={scene}/>
                    </div>
                ))}
            </div>
        </SectionBlock>
    );
}
