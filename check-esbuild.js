try {
  require.resolve('esbuild');
  console.log('esbuild found');
} catch(e) {
  console.log('esbuild not found');
}
try {
  require.resolve('esbuild', {paths: ['D:/Antigravity/sae-rit-tool-management/node_modules']});
  console.log('esbuild found in node_modules');
} catch(e) {
  console.log('esbuild not found in node_modules');
}
