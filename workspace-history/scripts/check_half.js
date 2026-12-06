const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/final_check2.js','utf8');
const half=Math.floor(s.length/2);
fs.writeFileSync('D:/Antigravity/half1.js', s.slice(0,half), 'utf8');
fs.writeFileSync('D:/Antigravity/half2.js', s.slice(half), 'utf8');
console.log('done');