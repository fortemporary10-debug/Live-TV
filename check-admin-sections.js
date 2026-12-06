const fs = require('fs');
const s = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html', 'utf8');

// Search for where admin sections are created with innerHTML
const adminSectionPattern = /admin-[a-z]+\".*?table-wrap/gi;
let match;
let count = 0;
while ((match = adminSectionPattern.exec(s)) !== null) {
  count++;
  console.log('Match ' + count + ' at', match.index, ':');
  console.log(s.substring(Math.max(0, match.index - 100), match.index + 100));
  console.log('');
}

// Also search for where admin panels are created
const panelPattern = /<div[^>]*id="admin-[a-z]+"[^>]*>/gi;
let panelMatch;
while ((panelMatch = panelPattern.exec(s)) !== null) {
  console.log('Admin panel div at', panelMatch.index, ':', panelMatch[0].substring(0, 150));
}
