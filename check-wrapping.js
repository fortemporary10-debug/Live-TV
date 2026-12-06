const fs = require('fs');
const s = fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html', 'utf8');

// Count how many data-table entries have table-wrap wrapper
let searchFrom = 0;
let wrappedCount = 0;
let unwrappedCount = 0;

while ((searchFrom = s.indexOf('<table class="data-table">', searchFrom)) !== -1) {
  // Check if there's a <div class="table-wrap"> before this table
  const beforeTable = s.substring(Math.max(0, searchFrom - 50), searchFrom);
  if (beforeTable.includes('class="table-wrap"') || beforeTable.includes("class='table-wrap'")) {
    wrappedCount++;
  } else {
    unwrappedCount++;
    console.log('UNWRAPPED table at index', searchFrom);
    console.log('50 chars before:', JSON.stringify(beforeTable));
  }
  searchFrom++;
}

console.log('\nWrapped tables:', wrappedCount);
console.log('Unwrapped tables:', unwrappedCount);
console.log('Total tables:', wrappedCount + unwrappedCount);
