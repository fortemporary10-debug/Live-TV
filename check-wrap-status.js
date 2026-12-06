const fs = require('fs');
const s = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html', 'utf8');
const marker = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions';
const w1 = s.indexOf(marker);
console.log('Admin accounts table wrapped in public/index.html:', w1 >= 0);
if (w1 >= 0) {
  console.log('Context:', JSON.stringify(s.substring(w1 - 50, w1 + 100)));
}

// Check all table-wrap
let count = 0;
let i = 0;
while ((i = s.indexOf('table-wrap', i)) !== -1) {
  count++;
  i++;
}
console.log('Total table-wrap mentions:', count);

// Check the adminAccountsTable area
const adminIdx = s.indexOf('adminAccountsTable');
if (adminIdx >= 0) {
  console.log('adminAccountsTable context:');
  console.log(JSON.stringify(s.substring(adminIdx - 50, adminIdx + 200)));
}
