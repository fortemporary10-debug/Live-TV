const fs = require('fs');
const path = 'D:/Antigravity/sae-rit-tool-management/public/index.html';
let s = fs.readFileSync(path, 'utf8');

// Step 1: Add .table-wrap CSS after .data-table CSS
const dataTableCssEnd = s.indexOf('.data-table th,.data-table td');
if (dataTableCssEnd >= 0) {
  // Find the end of the .data-table rule block
  const ruleEnd = s.indexOf('}', dataTableCssEnd);
  if (ruleEnd >= 0) {
    const cssInsert = `
.table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;margin-bottom:16px}
@media(max-width:760px){
  .data-table{min-width:auto}
  .table-action{white-space:nowrap;padding:6px 10px;font-size:11px}
}`;
    s = s.substring(0, ruleEnd + 1) + cssInsert + s.substring(ruleEnd + 1);
    console.log('Added .table-wrap CSS');
  }
}

// Step 2: Wrap all table innerHTML calls in <div class="table-wrap">...</div>

// Wrap recipientsTable table
const recIdx = s.indexOf("rt.innerHTML = '<table class=\"data-table\"");
if (recIdx >= 0) {
  // Find the start of the string assignment
  const strStart = s.indexOf("'", recIdx);
  const strEnd = s.lastIndexOf("'", s.indexOf("'</tbody></table>'", recIdx) + 20);
  if (strStart >= 0 && strEnd >= 0) {
    const oldStr = s.substring(strStart + 1, strEnd);
    const newStr = '<div class="table-wrap">' + oldStr + '</div>';
    s = s.substring(0, strStart + 1) + newStr + s.substring(strEnd);
    console.log('Wrapped recipientsTable table');
  }
}

// Wrap adminAccountsTable table
const adminIdx = s.indexOf("t.innerHTML = '<table class=\"data-table\"");
if (adminIdx >= 0) {
  const strStart = s.indexOf("'", adminIdx);
  const strEnd = s.lastIndexOf("'", s.indexOf("'</tbody></table>'", adminIdx) + 20);
  if (strStart >= 0 && strEnd >= 0) {
    const oldStr = s.substring(strStart + 1, strEnd);
    const newStr = '<div class="table-wrap">' + oldStr + '</div>';
    s = s.substring(0, strStart + 1) + newStr + s.substring(strEnd);
    console.log('Wrapped adminAccountsTable table');
  }
}

// Wrap ownershipHistoryTable table
const histIdx = s.indexOf("ht.innerHTML = '<table class=\"data-table\"");
if (histIdx >= 0) {
  const strStart = s.indexOf("'", histIdx);
  const strEnd = s.lastIndexOf("'", s.indexOf("'</tbody></table>'", histIdx) + 20);
  if (strStart >= 0 && strEnd >= 0) {
    const oldStr = s.substring(strStart + 1, strEnd);
    const newStr = '<div class="table-wrap">' + oldStr + '</div>';
    s = s.substring(0, strStart + 1) + newStr + s.substring(strEnd);
    console.log('Wrapped ownershipHistoryTable table');
  }
}

// Wrap loadBorrowings table (uses html += pattern, more complex)
// Wrap loadInventoryAdmin table
// Wrap loadReturns table
// Wrap loadHistory table

// For the JavaScript functions that build tables with html += pattern,
// we need a different approach - wrap the final assignment
const borrowIdx = s.indexOf('function loadBorrowings');
if (borrowIdx >= 0) {
  const nextFunc = s.indexOf('function', borrowIdx + 1);
  const borrowEnd = nextFunc === -1 ? s.length : nextFunc;
  const borrowBody = s.substring(borrowIdx, borrowEnd);
  
  // Find where the table HTML is assigned to innerHTML
  const innerIdx = borrowBody.indexOf('.innerHTML =');
  if (innerIdx >= 0) {
    const eqIdx = borrowBody.indexOf('=', innerIdx);
    const semiIdx = borrowBody.indexOf(';', eqIdx);
    const strStart = borrowBody.indexOf('`', eqIdx);
    const strEnd = borrowBody.lastIndexOf('`', semiIdx);
    if (strStart >= 0 && strEnd >= 0) {
      const oldStr = borrowBody.substring(strStart + 1, strEnd);
      const newStr = '<div class="table-wrap">' + oldStr + '</div>';
      const newBody = borrowBody.substring(0, strStart + 1) + newStr + borrowBody.substring(strEnd);
      s = s.substring(0, borrowIdx) + newBody + s.substring(borrowEnd);
      console.log('Wrapped loadBorrowings table');
    }
  }
}

fs.writeFileSync(path, s, 'utf8');
console.log('Done wrapping tables');
