import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const DEFAULT_SITE_URL = 'https://www.findgoodgrounds.com';

// Keep canonical and social URLs absolute in production builds, including
// builds where Vercel's production URL environment variable is unavailable.
function siteUrlPlugin(url: string): Plugin {
  return {
    name: 'good-ground-site-url',
    transformIndexHtml(html) {
      return html.replaceAll('%SITE_URL%', url);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const raw = env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + env.VERCEL_PROJECT_PRODUCTION_URL : DEFAULT_SITE_URL);
  return { plugins: [react(), siteUrlPlugin(raw.replace(/\/+$/, ''))] };
});
