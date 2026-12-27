import { build } from 'esbuild';
await build({ entryPoints: ['scripts/source-adapter.js'], outfile: 'src/core/effects/source-adapter.bundle.js', bundle: true, format: 'iife', minify: true, legalComments: 'inline' });
