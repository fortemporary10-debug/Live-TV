const fs = require('fs');
const s = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html', 'utf8');

// Read loadEmailSettings function
const emailIdx = s.indexOf('function loadEmailSettings');
if (emailIdx >= 0) {
  const nextFunc = s.indexOf('function', emailIdx + 1);
  const end = nextFunc === -1 ? s.length : nextFunc;
  console.log('=== loadEmailSettings ===');
  console.log(s.substring(emailIdx, end));
}

// Read loadOwnership function  
const ownerIdx = s.indexOf('function loadOwnership');
if (ownerIdx >= 0) {
  const nextFunc = s.indexOf('function', ownerIdx + 1);
  const end = nextFunc === -1 ? s.length : nextFunc;
  console.log('\n=== loadOwnership ===');
  console.log(s.substring(ownerIdx, end));
}

// Search for recipientsTable and adminAccountsTable assignments
console.log('\n=== Searching for recipientsTable assignments ===');
let idx = 0;
while ((idx = s.indexOf('recipientsTable', idx)) !== -1) {
  const start = Math.max(0, idx - 100);
  const end = Math.min(s.length, idx + 200);
  console.log('At ' + idx + ':', s.substring(start, end).replace(/\s+/g, ' '));
  idx++;
}

console.log('\n=== Searching for adminAccountsTable assignments ===');
idx = 0;
while ((idx = s.indexOf('adminAccountsTable', idx)) !== -1) {
  const start = Math.max(0, idx - 100);
  const end = Math.min(s.length, idx + 200);
  console.log('At ' + idx + ':', s.substring(start, end).replace(/\s+/g, ' '));
  idx++;
}
