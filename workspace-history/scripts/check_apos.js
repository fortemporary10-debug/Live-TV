const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/final_check2.js','utf8');
console.log('has owner s:', s.includes("owner's"));
console.log('backtick count:', (s.match(/`/g)||[]).length);