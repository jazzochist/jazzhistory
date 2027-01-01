import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://jazzhistory.briantervo.com',
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  redirects: {
    // Until January 2027 the site was called Storyville, and had a page about that name.
    '/about-the-name/': '/places/storyville/',
  },
});
