# components

A gallery's landing page (see [../GalleryApp.tsx](../GalleryApp.tsx)). It lists the scenes in the gallery's config as
cards, grouped into sections (`../GallerySections.ts`). Each card links to `./?scene=<id>`, which reloads the page with
that scene.

## Contents:
- [./GalleryLanding.tsx](./GalleryLanding.tsx): The landing page (title, jump links to each section, the sections), and `GallerySceneNotFound` for an unknown `?scene=` id.
- [./GallerySectionView.tsx](./GallerySectionView.tsx): One section: heading, optional description, and a responsive grid of its cards.
- [./GalleryCard.tsx](./GalleryCard.tsx): One scene's card: thumbnail (image, looping muted video, or initials placeholder), title and description, all one link.
- [./style.ts](./style.ts): Styled-components for the page, section nav, sections, cards and thumbnail frame.
- [./index.ts](./index.ts): Barrel export for the landing-page components.
