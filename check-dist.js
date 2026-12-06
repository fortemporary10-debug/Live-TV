const fs = require('fs');
const s = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/dist/public/index.html', 'utf8');
const marker = 'table-wrap';
let count = 0;
let i = 0;
while ((i = s.indexOf(marker, i)) !== -1) {
  count++;
  i++;
}
console.log('table-wrap mentions in dist/public/index.html:', count);

// Check for admin accounts wrapping
const adminIdx = s.indexOf('adminAccountsTable');
if (adminIdx >= 0) {
  console.log('adminAccountsTable found at:', adminIdx);
  // Check if there's a table-wrap nearby
  const context = s.substring(Math.max(0, adminIdx - 100), adminIdx + 200);
  console.log('Context:', context.includes('table-wrap') ? 'Has table-wrap nearby' : 'No table-wrap nearby');
}

// Check the CSS
const hasCss = s.includes('.table-wrap{');
console.log('Has table-wrap CSS:', hasCss);
