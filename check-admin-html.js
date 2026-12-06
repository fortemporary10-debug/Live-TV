const fs = require('fs');
const s = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html', 'utf8');

// Search for where admin page sections are created
const adminDivMatches = [...s.matchAll(/id="admin-[a-z]+"/g)];
console.log('Admin div IDs found:');
adminDivMatches.forEach(m => console.log('  ' + m[0] + ' at ' + m.index));

// Check if any of these are in HTML (not inside <script>)
let inHtmlCount = 0;
for (const m of adminDivMatches) {
  const lastScriptEnd = s.lastIndexOf('</script>', m.index);
  const lastScriptStart = s.lastIndexOf('<script', m.index);
  if (lastScriptEnd > lastScriptStart) {
    inHtmlCount++;
    console.log('  ' + m[0] + ' is in HTML body');
  } else {
    console.log('  ' + m[0] + ' is in JavaScript');
  }
}
console.log('Admin divs in HTML body:', inHtmlCount);

// Search for .table-wrap in HTML body
let wrapHtmlCount = 0;
let i = 0;
while ((i = s.indexOf('table-wrap', i)) !== -1) {
  const lastScriptEnd = s.lastIndexOf('</script>', i);
  const lastScriptStart = s.lastIndexOf('<script', i);
  if (lastScriptEnd > lastScriptStart) {
    wrapHtmlCount++;
    console.log('table-wrap in HTML at', i, ':', JSON.stringify(s.substring(i-30, i+50)));
  }
  i++;
}
console.log('table-wrap mentions in HTML body:', wrapHtmlCount);
