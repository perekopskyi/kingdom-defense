// Bundles the API into one ESM file. npm dependencies stay external (installed in the image);
// workspace packages such as @kd/shared are TypeScript sources and get bundled in.
import { build } from 'esbuild';

await build({
  entryPoints: ['src/server.ts', 'src/database/migrate.ts'],
  outdir: 'dist',
  outbase: 'src',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  sourcemap: true,
  plugins: [
    {
      name: 'externalize-npm-packages',
      setup(b) {
        b.onResolve({ filter: /^[^./]/ }, (args) =>
          args.path.startsWith('@kd/') ? undefined : { path: args.path, external: true },
        );
      },
    },
  ],
});
