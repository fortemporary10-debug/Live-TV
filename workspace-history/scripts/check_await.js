const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/half1.js','utf8');
const lines=s.split('\n');
console.log(lines.slice(585,592).join('\n'));