// Build a fully self-contained bundle for Prisma Compute (Bun runtime)
// Bundles EVERYTHING except Node.js built-ins
// This creates a standalone bundle that works without node_modules at runtime

const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

const outdir = 'D:/Antigravity/sae-rit-tool-management/dist';

// Only externalize Node.js built-ins - bundle everything else
const nodeBuiltins = [
  'fs', 'path', 'http', 'https', 'crypto', 'os', 'util', 'events', 'stream',
  'buffer', 'assert', 'child_process', 'cluster', 'dgram', 'dns', 'domain',
  'net', 'readline', 'repl', 'tls', 'url', 'v8', 'vm', 'zlib', 'worker_threads',
  'perf_hooks', 'trace_events', 'inspector', 'module', 'timers',
  'console', 'process', 'querystring', 'string_decoder', 'sys',
];

esbuild.build({
  entryPoints: ['D:/Antigravity/sae-rit-tool-management/server.js'],
  outfile: path.join(outdir, 'server.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  external: nodeBuiltins,
  write: true,
  minify: false,
  sourcemap: false,
  // Handle CJS->ESM interop
  plugins: [
    {
      name: 'allow-require',
      setup(build) {
        // Let esbuild handle CJS requires within the bundle
      },
    },
  ],
}).then(() => {
  const stat = fs.statSync(path.join(outdir, 'server.mjs'));
  console.log('Build successful! Size:', Math.round(stat.size / 1024 / 1024 * 10) / 10, 'MB');
}).catch((e) => {
  console.error('Build failed:', e.message);
  process.exit(1);
});
