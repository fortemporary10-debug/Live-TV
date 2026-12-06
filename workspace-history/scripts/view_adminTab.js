const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/final_check2.js','utf8');
const lines=s.split('\n');
console.log(lines.slice(92,115).join('\n'));