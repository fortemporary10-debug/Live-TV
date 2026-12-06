const fs = require('fs');
const path = 'D:/Antigravity/sae-rit-tool-management/public/index.html';
let s = fs.readFileSync(path, 'utf8');

// Add overflow-wrap and word-break to table cells and other elements
// Find a good place to add this - after .table-wrap CSS
const twIdx = s.indexOf('.table-wrap{');
if (twIdx >= 0) {
  const twEnd = s.indexOf('}', twIdx);
  if (twEnd >= 0) {
    const cssInsert = `@media(max-width:760px){
  .data-table td,.data-table th{overflow-wrap:break-word;word-break:break-word;max-width:200px}
  .btn{white-space:normal;word-break:break-word}
  .field input,.field select{width:100%;box-sizing:border-box}
  .panel p,.panel span,.panel div{overflow-wrap:break-word}
}`;
    s = s.substring(0, twEnd + 1) + cssInsert + s.substring(twEnd + 1);
    console.log('Added mobile overflow CSS fixes');
  }
}

fs.writeFileSync(path, s, 'utf8');
console.log('Done!');
