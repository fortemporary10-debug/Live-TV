const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
// Find the first <script> and the last </script>
const firstScript = s.indexOf('<script>');
const lastScriptEnd = s.lastIndexOf('</script>') + 9;
// The HTML content before the first script
const htmlBefore = s.substring(0, firstScript);
// The JS code is from the SECOND <script> to the last </script>
const secondScript = s.indexOf('<script>', firstScript + 8);
const jsCode = s.substring(secondScript + 8, s.lastIndexOf('</script>'));
// Reconstruct
const ns = htmlBefore + '<script>\n' + jsCode.trim() + '\n</script>\n</body></html>\n';
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html', ns, 'utf8');
console.log('done. new len:', ns.length);
// verify
const s2 = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
console.log('script count:', (s2.match(/<script/g)||[]).length);