/** Resolves a file in `public/` (path without a leading slash) against the address the site is served from. */
// import.meta.env is missing when the build config reads src/data (see src/seo/prerender.ts).
export const asset = (path: string) => `${import.meta.env?.BASE_URL ?? "/"}${path}`;
