import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5180,
    strictPort: true,
    // The API runs separately (pnpm --filter @kd/api dev); same-origin calls avoid CORS.
    proxy: { '/api': 'http://localhost:3000' },
  },
  build: {
    // Small font subsets would be inlined as data: URIs, which the production CSP
    // (font-src falls back to 'self') blocks. Always ship fonts as files.
    assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf)$/.test(file) ? false : undefined),
    rolldownOptions: {
      output: {
        // Vendor libraries change far less often than game code; separate chunks keep
        // them cached across deploys.
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /node_modules[\\/]\.pnpm[\\/](react|react-dom|scheduler|zustand)@/,
            },
            { name: 'gsap', test: /node_modules[\\/]\.pnpm[\\/]gsap@/ },
          ],
        },
      },
    },
  },
});
