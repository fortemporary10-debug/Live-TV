const fs=require('fs');
let s=fs.readFileSync('D:/Antigravity/ins5.js','utf8');
s=s.replace(/\n"\s*$/,'');
fs.writeFileSync('D:/Antigravity/ins5.js',s,'utf8');
console.log('done');