import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://storyville.briantervo.com',
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
});
