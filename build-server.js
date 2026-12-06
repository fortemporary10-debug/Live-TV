const esbuild = require('esbuild');
const path = require('path');

const outdir = 'D:/Antigravity/sae-rit-tool-management/dist';

esbuild.build({
  entryPoints: ['D:/Antigravity/sae-rit-tool-management/server.js'],
  outfile: path.join(outdir, 'server.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  write: true,
  minify: false,
  sourcemap: false,
}).then(() => {
  console.log('Build successful!');
  const fs = require('fs');
  const stat = fs.statSync(path.join(outdir, 'server.mjs'));
  console.log('Output size:', stat.size, 'bytes');
}).catch((e) => {
  console.error('Build failed:', e.message);
  process.exit(1);
});
