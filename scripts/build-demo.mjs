import { build } from 'esbuild';

await Promise.all([
  build({
    entryPoints: ['demo/server.ts'],
    outfile: '.demo-build/server.cjs',
    bundle: true,
    packages: 'external',
    platform: 'node',
    target: 'node24',
  }),
  build({
    entryPoints: ['demo/browser/login.ts', 'demo/browser/workspace.ts', 'demo/browser/print.ts', 'demo/browser/rates.ts'],
    outdir: '.demo-build/browser',
    bundle: true,
    platform: 'browser',
    format: 'esm',
    target: 'es2022',
  }),
]);
