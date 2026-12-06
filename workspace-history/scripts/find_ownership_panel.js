const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const i=s.indexOf('id="ownershipHistoryTable"');
console.log(s.substring(i-60, i+60));