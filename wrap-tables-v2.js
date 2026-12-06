const fs = require('fs');
const path = 'D:/Antigravity/sae-rit-tool-management/public/index.html';
let s = fs.readFileSync(path, 'utf8');

// Step 1: Add .table-wrap CSS after .data-table rule
const dtIdx = s.indexOf('.data-table{');
if (dtIdx >= 0) {
  const dtEnd = s.indexOf('}', dtIdx);
  if (dtEnd >= 0) {
    const afterDt = s.substring(dtEnd + 1);
    // Check if .table-wrap already exists
    if (!s.includes('.table-wrap{')) {
      const cssInsert = `.table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;margin-bottom:16px}@media(max-width:760px){.data-table{min-width:auto}}`;
      s = s.substring(0, dtEnd + 1) + cssInsert + afterDt;
      console.log('Added .table-wrap CSS and mobile override');
    } else {
      console.log('.table-wrap CSS already exists');
    }
  }
}

// Step 2: Wrap table HTML strings in <div class="table-wrap">...</div>
// We need to find each table-generating innerHTML and wrap it

// Helper to wrap a table string
function wrapTable(s, searchStart, tableStartMarker) {
  const idx = s.indexOf(searchStartMarker);
  if (idx === -1) return { s, wrapped: false };
  
  // Find the opening quote of the string
  const quoteIdx = s.indexOf("'", idx);
  if (quoteIdx === -1) return { s, wrapped: false };
  
  // Find the closing quote - look for '</tbody></table>' followed by '
  const tableEndMarker = '</tbody></table>';
  const tableEndIdx = s.indexOf(tableEndMarker, idx);
  if (tableEndIdx === -1) return { s, wrapped: false };
  
  const closingQuoteIdx = tableEndIdx + tableEndMarker.length;
  if (closingQuoteIdx >= s.length || s[closingQuoteIdx] !== "'") return { s, wrapped: false };
  
  const oldStr = s.substring(quoteIdx + 1, closingQuoteIdx);
  const newStr = '<div class="table-wrap">' + oldStr + '</div>';
  
  return {
    s: s.substring(0, quoteIdx + 1) + newStr + s.substring(closingQuoteIdx),
    wrapped: true
  };
}

// Wrap recipientsTable
let result = wrapTable(s, 0, "rt.innerHTML = '<table class=\"data-table\"");
s = result.s;
console.log('recipientsTable wrapped:', result.wrapped);

// Wrap adminAccountsTable
result = wrapTable(s, 0, "t.innerHTML = '<table class=\"data-table\"");
s = result.s;
console.log('adminAccountsTable wrapped:', result.wrapped);

// Wrap ownershipHistoryTable
result = wrapTable(s, 0, "ht.innerHTML = '<table class=\"data-table\"");
s = result.s;
console.log('ownershipHistoryTable wrapped:', result.wrapped);

// For functions using html += with template literals, we need a different approach
// Let's handle loadBorrowings, loadInventoryAdmin, loadReturns, loadHistory
// These use template literals with backticks

function wrapTemplateTable(s, funcName) {
  const funcIdx = s.indexOf('function ' + funcName);
  if (funcIdx === -1) return { s, wrapped: false };
  
  const nextFunc = s.indexOf('function', funcIdx + 1);
  const end = nextFunc === -1 ? s.length : nextFunc;
  
  // Find .innerHTML = `...` pattern
  const innerIdx = s.indexOf('.innerHTML = `', funcIdx);
  if (innerIdx === -1 || innerIdx > end) return { s, wrapped: false };
  
  const btStart = s.indexOf('`', innerIdx);
  const btEnd = s.lastIndexOf('`', end);
  if (btStart === -1 || btEnd === -1 || btEnd <= btStart) return { s, wrapped: false };
  
  const oldStr = s.substring(btStart + 1, btEnd);
  const newStr = '<div class="table-wrap">' + oldStr + '</div>';
  
  return {
    s: s.substring(0, btStart + 1) + newStr + s.substring(btEnd),
    wrapped: true
  };
}

for (const func of ['loadBorrowings', 'loadInventoryAdmin', 'loadReturns', 'loadHistory']) {
  result = wrapTemplateTable(s, func);
  s = result.s;
  console.log(func + ' table wrapped:', result.wrapped);
}

fs.writeFileSync(path, s, 'utf8');
console.log('Done!');
