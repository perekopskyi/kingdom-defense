import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5180, strictPort: true },
  build: {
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
