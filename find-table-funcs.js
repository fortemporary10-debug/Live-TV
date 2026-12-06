const fs = require('fs');
const s = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html', 'utf8');

// Find functions that build tables
// Search for 'function' declarations that contain table rendering
const functionMatches = [...s.matchAll(/function\s+(\w+)\s*\(/g)];
console.log('All functions:');
functionMatches.forEach(m => console.log('  ' + m[1]));

// Find functions that contain innerHTML with table
console.log('\n--- Functions with table innerHTML ---');
let lastFuncStart = 0;
let lastFuncName = '';
for (const m of functionMatches) {
  const funcStart = m.index;
  const nextFunc = s.indexOf('function', funcStart + 1);
  const end = nextFunc === -1 ? s.length : nextFunc;
  const funcBody = s.substring(funcStart, end);
  if (funcBody.includes('innerHTML') && funcBody.includes('<table')) {
    console.log('  ' + m[1] + ' (at ' + funcStart + ')');
  }
}

// Find where recipientsTable and adminAccountsTable get their content
console.log('\n--- recipientsTable content assignment ---');
const recInnerIdx = s.indexOf('recipientsTable.innerHTML');
if (recInnerIdx >= 0) {
  // Go back to find function start
  let fs2 = recInnerIdx;
  while (fs2 > 0) {
    fs2 = s.lastIndexOf('function', fs2 - 1);
    if (fs2 === -1) break;
    const nameMatch = s.substring(fs2).match(/function\s+(\w+)/);
    const nextFunc = s.indexOf('function', fs2 + 1);
    const end = nextFunc === -1 ? s.length : nextFunc;
    if (s.substring(fs2, end).includes('recipientsTable.innerHTML')) {
      console.log('  Function: ' + nameMatch[1] + ' at ' + fs2);
      console.log(s.substring(fs2, Math.min(fs2 + 1500, s.length)));
      break;
    }
  }
}

console.log('\n--- adminAccountsTable content assignment ---');
const adminInnerIdx = s.indexOf('adminAccountsTable.innerHTML');
if (adminInnerIdx >= 0) {
  let fs2 = adminInnerIdx;
  while (fs2 > 0) {
    fs2 = s.lastIndexOf('function', fs2 - 1);
    if (fs2 === -1) break;
    const nameMatch = s.substring(fs2).match(/function\s+(\w+)/);
    const nextFunc = s.indexOf('function', fs2 + 1);
    const end = nextFunc === -1 ? s.length : nextFunc;
    if (s.substring(fs2, end).includes('adminAccountsTable.innerHTML')) {
      console.log('  Function: ' + nameMatch[1] + ' at ' + fs2);
      console.log(s.substring(fs2, Math.min(fs2 + 1500, s.length)));
      break;
    }
  }
}
