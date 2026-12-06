const fs = require('fs');
const marker = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions';

const dist = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/dist/public/index.html', 'utf8');
const distIdx = dist.indexOf(marker);
console.log('dist/public/index.html has wrapping:', distIdx >= 0);
if (distIdx >= 0) {
  console.log('Context:', JSON.stringify(dist.substring(distIdx - 50, distIdx + 100)));
}

const pub = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html', 'utf8');
const pubIdx = pub.indexOf(marker);
console.log('public/index.html has wrapping:', pubIdx >= 0);
if (pubIdx >= 0) {
  console.log('Context:', JSON.stringify(pub.substring(pubIdx - 50, pubIdx + 100)));
}

// Check if files are identical
console.log('\nFiles identical:', dist === pub);
console.log('dist length:', dist.length);
console.log('pub length:', pub.length);
