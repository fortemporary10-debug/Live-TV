const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/seed.js','utf8');
const i=s.indexOf("SAE Tools In-charge");
console.log(JSON.stringify(s.substring(i-5, i+35)));