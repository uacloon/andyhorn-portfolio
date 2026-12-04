# Andy Horn — cinematic portfolio

A mobile-first, static portfolio for https://andyhorn.me. Six chapters form a continuous scroll-driven composition, without WebGL, external image requests, a UI framework or a backend.

## Run and deploy

Requires Node.js 22.12+.

- `npm ci`
- `npm run dev` — local preview
- `npm run build` — production files in `dist/`
- `npm run preview` — preview the production build
- `npx playwright install chromium webkit`
- `npm test` — browser checks

Deploy the contents of `dist/` on any static host, with build command `npm ci && npm run build`. Domain/DNS configuration is separate. No Cloudflare runtime is required. This repository does not configure or publish the domain automatically.

## Structure

- `index.html`: semantic content, metadata and named visual slots.
- `src/style.css`: responsive layouts and local CSS placeholders.
- `src/main.js`: GSAP / ScrollTrigger, chapter navigation, media lifecycle.
- `src/settings.js`: verified contact destinations and media mapping.
- `public/media/{photography,content,ai,digital,video}/`: production assets.

## Contact destinations — owner input needed

No email or Instagram handle was supplied. The two CTA buttons currently open a transparent “More soon” notice. Set `contact.email` and `contact.instagram` in `src/settings.js` to activate real links. Do not publish guessed addresses.

## Replacing a placeholder

Add a local asset in `public/media/`, then map its slot in `src/settings.js`. Paths begin with `/media/`, not `/public/`.

```js
export const media = {
  'photo-primary': {
    src: '/media/photography/editorial-01.jpg',
    webp: '/media/photography/editorial-01.webp',
    avif: '/media/photography/editorial-01.avif',
    width: 1200,
    height: 1600,
    alt: '',
  },
  'photo-detail': {
    type: 'video',
    src: '/media/video/showreel.mp4',
    poster: '/media/video/showreel-poster.webp',
  },
};
```

The loader replaces only a named visual's interior, preserving its frame and camera behavior. Pictures use optional AVIF/WebP sources, a fallback image, native lazy loading, async decoding and explicit dimensions. Intro images are eager. Videos use muted, autoplay, loop and playsInline, defer source assignment until nearby, and pause outside the active chapter or in reduced motion. Supply posters so reduced-motion visitors see a useful still.

Visuals currently live in decorative, aria-hidden containers. If a future image communicates essential information, move its description into the scene's semantic copy, or remove the decorative ancestor's aria-hidden and supply meaningful alternative text.

### Available slots

| Slot | Folder | Suggested size |
| --- | --- | --- |
| intro-primary | photography | 1200 × 1600 |
| intro-secondary | photography | 1200 × 800 |
| photo-primary | photography | 1200 × 1600 |
| photo-secondary | photography | 1000 × 1400 |
| photo-detail | photography / video | 1200 × 800 |
| content-primary | content | 1200 × 1600 |
| content-secondary | content | 1400 × 1000 |
| ai-primary | ai | 1600 × 1200, central subject |
| digital-desktop | digital | 1600 × 1000 |
| digital-mobile | digital | 750 × 1400 |

Prepare 3–5 editorial photographs, 2 brand/content compositions, 1 surreal AI image, desktop/mobile product captures, and an optional short H.264 MP4 showreel with a poster. Keep focal subjects near the center: frames crop with object-fit: cover. Aim for 150–300 KB per mobile image and short 720p video under 3–5 MB.

Transparent WebP/PNG cutouts are useful for isolated products, AI objects and device mockups; use roughly 1200–1600 px on the long side. If preserving a cutout is important, add a slot-specific `object-fit: contain` rule instead of cover. The first version intentionally uses local CSS/HTML compositions only.

## Motion and accessibility

Native vertical scrolling drives a sticky scene stage. Each layer has its own depth rate; scene transforms combine scale, lateral drift and slight rotation. Only the nearest chapter's text is visible and accessible. All other scenes are inert and aria-hidden, and final progress explicitly hides every preceding scene.

Reduced motion, short viewports and JavaScript-disabled browsers retain normal document flow. Chapter links and the skip link work as anchors. Preference changes revert animation state. GSAP matchMedia cleans up timelines and styles; resize/orientation refresh is managed by ScrollTrigger. Small mobile browser-toolbar resizes are ignored to avoid jumpiness. Stable svh sizing prevents iOS address-bar changes from resizing the camera mid-scroll.

## Validation scope

Playwright checks Chromium and WebKit at 390×844, 430×932 and 1440×900, chapter navigation, final-scene isolation, horizontal overflow, dialog behavior, resize, dynamic reduced-motion changes and no-JavaScript fallback. WebKit emulation is useful coverage, but is not a physical iPhone/Safari test. Lint is not configured.

## Live site

Cloudflare Pages builds `main` with `npm run build` and serves `dist/`. The current public pages are in `landing/`; use `npm run dev:landing` for local editing. The original cinematic project is retained in its original files and can still be built with `npm run build:legacy`. See `LANDING-DESIGN.md` for the CSS asset provenance.
