const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const i=s.indexOf("ownership/transfers'");
console.log(JSON.stringify(s.substring(i, i+80)));