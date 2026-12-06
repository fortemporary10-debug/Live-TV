const fs = require('fs');
const s = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/embedded-html.js', 'utf8');
const marker = 'table-wrap';
let count = 0;
let i = 0;
while ((i = s.indexOf(marker, i)) !== -1) {
  count++;
  i++;
}
console.log('table-wrap mentions in embedded-html.js:', count);

const marker2 = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions';
const w1 = s.indexOf(marker2);
console.log('Admin accounts wrapped in embedded-html.js:', w1 >= 0);
if (w1 >= 0) {
  console.log('Context:', JSON.stringify(s.substring(w1 - 50, w1 + 100)));
}
