const fs = require('fs');
const s = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/embedded-html.js', 'utf8');
// Search for DOMContentLoaded closing
const dcIdx = s.indexOf("DOMContentLoaded', () => {");
if (dcIdx >= 0) {
  // Find the closing of this addEventListener call
  const after = s.substring(dcIdx, dcIdx + 500);
  const closingIdx = after.indexOf('});');
  console.log('Found DOMContentLoaded, }); at offset:', closingIdx);
  if (closingIdx >= 0) {
    console.log('Context around });:', JSON.stringify(after.substring(closingIdx - 50, closingIdx + 10)));
  }
} else {
  console.log('DOMContentLoaded not found');
}
