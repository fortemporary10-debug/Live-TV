const fs = require('fs');

// Check public/index.html directly
const html = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html', 'utf8');
const marker = 'table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions';
const idx = html.indexOf(marker);
console.log('public/index.html has admin accounts table-wrap:', idx >= 0);

// Now check embedded-html.js
const embed = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/embedded-html.js', 'utf8');
const embedIdx = embed.indexOf(marker);
console.log('embedded-html.js has admin accounts table-wrap:', embedIdx >= 0);

// Compare the two files around this area
if (idx >= 0) {
  console.log('\npublic/index.html around marker:');
  console.log(JSON.stringify(html.substring(idx - 30, idx + 80)));
}
if (embedIdx >= 0) {
  console.log('\nembedded-html.js around marker:');
  console.log(JSON.stringify(embed.substring(embedIdx - 30, embedIdx + 80)));
}

// Check if embedded-html.js matches public/index.html content
// The embedded file is JSON.stringified, so quotes are escaped
const htmlJson = JSON.stringify(html);
const embedMarker = JSON.stringify(marker);
console.log('\nJSON.stringify(marker):', embedMarker);
const embedIdx2 = htmlJson.indexOf(embedMarker);
console.log('Found in JSON.stringify(public/index.html):', embedIdx2 >= 0);
