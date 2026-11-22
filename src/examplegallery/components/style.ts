import styled from "styled-components";

/** The landing page: centered, readable width, light background. */
export const GalleryPage = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1rem 4rem;

  h1 {
    font-size: 2rem;
    margin-bottom: 0.75rem;
  }
`;

/** The row of jump links to each section, under the page title. */
export const SectionNav = styled.nav`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.25rem;
  margin-bottom: 2rem;
  font-size: 0.95rem;
`;

/** One section: heading, optional description, then its card grid. */
export const SectionBlock = styled.section`
  margin-bottom: 3rem;
  /* Leave room above the heading when jumped to with a #section link. */
  scroll-margin-top: 1rem;

  h2 {
    font-size: 1.5rem;
    margin-bottom: 0.25rem;
  }

  .gallery-section-description {
    color: #6c757d;
    margin-bottom: 1rem;
  }
`;

/** A card: the whole card is one link. Lifts slightly on hover. */
export const CardLink = styled.a`
  display: block;
  height: 100%;
  color: inherit;
  text-decoration: none;

  .card {
    height: 100%;
    overflow: hidden;
    transition: box-shadow 0.15s ease, transform 0.15s ease;
  }

  &:hover .card,
  &:focus-visible .card {
    box-shadow: 0 0.5rem 1rem rgba(0, 0, 0, 0.15);
    transform: translateY(-2px);
  }

  .card-title {
    font-size: 1.1rem;
    margin-bottom: 0.35rem;
  }

  .card-text {
    color: #495057;
    font-size: 0.92rem;
  }
`;

/** The 16:9 thumbnail area at the top of a card. The image or video covers it. */
export const ThumbnailFrame = styled.div`
  aspect-ratio: 16 / 9;
  background: #e9ecef;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;

  img,
  video {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  /* Placeholder for a scene with no thumbnail: the title's initials. */
  .gallery-thumbnail-placeholder {
    font-size: 2.5rem;
    font-weight: 600;
    letter-spacing: 0.05em;
    color: #adb5bd;
  }
`;
