const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const i=s.indexOf("loadSettings()");
console.log(JSON.stringify(s.substring(i-20,i+40)));