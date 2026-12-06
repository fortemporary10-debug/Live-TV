const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const i=s.indexOf('// ---- Event wiring ----');
console.log(s.substring(i-120, i+60));