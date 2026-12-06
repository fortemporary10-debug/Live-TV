const fs=require('fs');
let s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/db.js','utf8');
// Remove trailing backtick and any trailing whitespace
s=s.replace(/\n`\s*$/,'');
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/db.js',s,'utf8');
console.log('done');