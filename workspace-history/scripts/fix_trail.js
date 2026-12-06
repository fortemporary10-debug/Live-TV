const fs=require('fs');
let s=fs.readFileSync('D:/Antigravity/ins3.js','utf8');
s=s.replace(/\n"$/,'');
fs.writeFileSync('D:/Antigravity/ins3.js',s,'utf8');
console.log('done');