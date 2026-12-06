const fs = require('fs');
const embed = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/embedded-html.js', 'utf8');

// Count table-wrap mentions
let count = 0;
let pos = 0;
while ((pos = embed.indexOf('table-wrap', pos)) !== -1) {
  count++;
  pos++;
}
console.log('Total table-wrap mentions:', count);

// Check if admin accounts table header is wrapped
// In embedded-html.js, HTML is JSON.stringified, so <th> becomes \<th> etc.
// But actually JSON.stringify doesn't escape < >, only quotes and backslashes
// Let me search for the admin accounts table header
const headerIdx = embed.indexOf('<th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions');
console.log('Admin accounts header found:', headerIdx >= 0);
if (headerIdx >= 0) {
  const before = embed.substring(Math.max(0, headerIdx - 100), headerIdx);
  console.log('Before header:', JSON.stringify(before));
  console.log('Has table-wrap before:', before.includes('table-wrap'));
}

// Also check the first table-wrap context
const firstIdx = embed.indexOf('table-wrap');
if (firstIdx >= 0) {
  console.log('\nFirst table-wrap context:', JSON.stringify(embed.substring(firstIdx - 50, firstIdx + 150)));
}
