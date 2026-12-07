import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Absolute URLs for canonical links and social images. Set SITE_URL (for example
// https://goodground.ng) in Vercel. Vercel's production domain is used otherwise.
// With neither, canonical and og:url are left out and image paths stay relative.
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
  const raw = env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + env.VERCEL_PROJECT_PRODUCTION_URL : '');
  return { plugins: [react(), siteUrlPlugin(raw.replace(/\/+$/, ''))] };
});
