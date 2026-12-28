import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';

export default defineConfig({
  base: '/v2',
  outDir: '../docs/v2',
  build: {
    assets: 'astro-assets',
  },
  integrations: [react(), mdx()],
});
