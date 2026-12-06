const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const i=s.indexOf("set('stSmtpHost'");
console.log('idx:', i);
console.log(JSON.stringify(s.substring(i-10, i+260)));