import { defineConfig } from 'vite';

// GitHub Pages needs an absolute repository path; Capacitor loads bundled
// assets from its local WebView origin and therefore needs relative paths.
const base = process.env.CAPACITOR_BUILD === '1'
  ? './'
  : process.env.GITHUB_ACTIONS
    ? '/city-life-open-world/'
    : '/';

export default defineConfig({ base });
