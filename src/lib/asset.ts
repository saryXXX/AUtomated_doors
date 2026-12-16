/** Resolves a file in `public/` (path without a leading slash) against the address the site is served from. */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;
