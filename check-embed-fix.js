const fs = require('fs');
const s = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/embedded-html.js', 'utf8');
const dcIdx = s.indexOf("document.addEventListener('DOMContentLoaded'");
if (dcIdx >= 0) {
  console.log('Found DOMContentLoaded in embedded-html.js');
  const context = s.substring(dcIdx, dcIdx + 350);
  console.log('Ends with });:', context.endsWith('});'));
  console.log('Last 20 chars:', JSON.stringify(context.substring(context.length - 20)));
} else {
  console.log('NOT found in embedded-html.js');
}
