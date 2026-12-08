import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Absolute URLs for canonical links, social images, sitemap.xml and robots.txt.
// Defaults to the production domain. Set SITE_URL to override it, for example
// to point a staging build at its own address.
const DEFAULT_SITE_URL = 'https://findgoodgrounds.com';
function siteUrlPlugin(url: string): Plugin {
  return {
    name: 'good-ground-site-url',
    transformIndexHtml(html) {
      if (!url) html = html.replace(/^\s*<(?:link rel="canonical"|meta property="og:url")[^>]*>\n/gm, '');
      return html.replaceAll('%SITE_URL%', url);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const raw = env.SITE_URL || DEFAULT_SITE_URL;
  return { plugins: [react(), siteUrlPlugin(raw.replace(/\/+$/, ''))] };
});
