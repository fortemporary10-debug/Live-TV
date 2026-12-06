const fs = require('fs');
const s = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html', 'utf8');

// Check tables 1-5 - are they hardcoded HTML or in JavaScript?
const table1Idx = s.indexOf('<table class="data-table">');
console.log('First table at:', table1Idx);

// Check if it's inside a <script> tag or in the body
const beforeTable = s.substring(Math.max(0, table1Idx - 200), table1Idx);
console.log('200 chars before first table:');
console.log(beforeTable);

// Check if there's a <script> tag before it
const lastScriptBefore = s.lastIndexOf('<script', table1Idx);
const lastScriptEndBefore = s.lastIndexOf('</script>', table1Idx);
console.log('\nLast <script> before table:', lastScriptBefore);
console.log('Last </script> before table:', lastScriptEndBefore);

// If lastScriptEndBefore > lastScriptBefore, the table is outside script (in body)
if (lastScriptEndBefore > lastScriptBefore) {
  console.log('Table is in HTML body (not in script)');
} else {
  console.log('Table is inside a script tag');
}

// Find all hardcoded tables (not in JavaScript)
let searchFrom = 0;
let hardcodedCount = 0;
while ((searchFrom = s.indexOf('<table class="data-table">', searchFrom)) !== -1) {
  const lastScriptEnd = s.lastIndexOf('</script>', searchFrom);
  const lastScriptStart = s.lastIndexOf('<script', searchFrom);
  if (lastScriptEnd > lastScriptStart) {
    hardcodedCount++;
    console.log('\nHardcoded table #' + hardcodedCount + ' at index', searchFrom);
    console.log(s.substring(searchFrom, searchFrom + 300));
  }
  searchFrom++;
}
console.log('\nTotal hardcoded tables:', hardcodedCount);
