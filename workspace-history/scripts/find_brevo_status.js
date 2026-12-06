const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const i=s.indexOf('brevoStatus');
console.log(JSON.stringify(s.substring(i-80,i+80)));