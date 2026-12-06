const fs = require('fs');
const html = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html', 'utf8');
const js = 'const EMBEDDED_HTML = ' + JSON.stringify(html) + ';\nmodule.exports = EMBEDDED_HTML;\n';
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/embedded-html.js', js, 'utf8');
console.log('Regenerated embedded-html.js (' + html.length + ' chars)');
