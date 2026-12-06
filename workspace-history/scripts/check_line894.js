const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const lines=s.split(/\r?\n/);
console.log(JSON.stringify(lines[893]));