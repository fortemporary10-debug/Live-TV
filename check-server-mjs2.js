const fs = require('fs');
const s = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/dist/server.mjs', 'utf8');

// Search for table-wrap in different forms
const forms = [
  'table-wrap',
  '.table-wrap{',
  'table-wrap">',
  'class="table-wrap"',
];

for (const form of forms) {
  const count = (s.match(new RegExp(form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
  console.log(form + ': ' + count);
}

// Check the context of the first table-wrap in CSS
const cssIdx = s.indexOf('.table-wrap{');
if (cssIdx >= 0) {
  console.log('\nCSS context:', JSON.stringify(s.substring(cssIdx - 10, cssIdx + 100)));
}

// Check context of table-wrap in HTML
let idx = s.indexOf('table-wrap');
let found = 0;
while (idx >= 0 && found < 3) {
  const before = Math.max(0, idx - 50);
  const after = Math.min(s.length, idx + 100);
  console.log('\nHTML context #' + (found + 1) + ' at ' + idx + ':');
  console.log(JSON.stringify(s.substring(before, after)));
  idx = s.indexOf('table-wrap', idx + 1);
  found++;
}
