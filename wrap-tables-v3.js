const fs = require('fs');
const path = 'D:/Antigravity/sae-rit-tool-management/public/index.html';
let s = fs.readFileSync(path, 'utf8');

// Check if .table-wrap CSS already exists
if (!s.includes('.table-wrap{')) {
  const dtIdx = s.indexOf('.data-table{');
  if (dtIdx >= 0) {
    const dtEnd = s.indexOf('}', dtIdx);
    if (dtEnd >= 0) {
      const cssInsert = '.table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;margin-bottom:16px}@media(max-width:760px){.data-table{min-width:auto}}';
      s = s.substring(0, dtEnd + 1) + cssInsert + s.substring(dtEnd + 1);
      console.log('Added .table-wrap CSS');
    }
  }
} else {
  console.log('.table-wrap CSS already exists');
}

// Helper to wrap a table string in <div class="table-wrap">
function wrapTableString(s, searchMarker) {
  const idx = s.indexOf(searchMarker);
  if (idx === -1) return { s, wrapped: false, marker: searchMarker };
  
  // Find the opening single quote after the marker
  const quoteIdx = s.indexOf("'", idx);
  if (quoteIdx === -1) return { s, wrapped: false, marker: searchMarker };
  
  // Find '</tbody></table>' after the quote
  const tableEndMarker = '</tbody></table>';
  const tableEndIdx = s.indexOf(tableEndMarker, quoteIdx);
  if (tableEndIdx === -1) return { s, wrapped: false, marker: searchMarker };
  
  const closingQuoteIdx = tableEndIdx + tableEndMarker.length;
  if (closingQuoteIdx >= s.length || s[closingQuoteIdx] !== "'") {
    // Maybe it's a double quote or backtick
    return { s, wrapped: false, marker: searchMarker };
  }
  
  const oldStr = s.substring(quoteIdx + 1, closingQuoteIdx);
  const newStr = '<div class="table-wrap">' + oldStr + '</div>';
  
  return {
    s: s.substring(0, quoteIdx + 1) + newStr + s.substring(closingQuoteIdx),
    wrapped: true,
    marker: searchMarker
  };
}

// Wrap recipientsTable
let result = wrapTableString(s, "rt.innerHTML = '<table class=\"data-table\"");
s = result.s;
console.log('recipientsTable wrapped:', result.wrapped, '-', result.marker);

// Wrap adminAccountsTable  
result = wrapTableString(s, "t.innerHTML = '<table class=\"data-table\"");
s = result.s;
console.log('adminAccountsTable wrapped:', result.wrapped, '-', result.marker);

// Wrap ownershipHistoryTable
result = wrapTableString(s, "ht.innerHTML = '<table class=\"data-table\"");
s = result.s;
console.log('ownershipHistoryTable wrapped:', result.wrapped, '-', result.marker);

// For functions using html += with template literals (backticks)
function wrapTemplateTable(s, funcName) {
  const funcIdx = s.indexOf('function ' + funcName);
  if (funcIdx === -1) return { s, wrapped: false };
  
  const nextFunc = s.indexOf('function', funcIdx + 1);
  const end = nextFunc === -1 ? s.length : nextFunc;
  
  // Find .innerHTML = ` pattern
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
