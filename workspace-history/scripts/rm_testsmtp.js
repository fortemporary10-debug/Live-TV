const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const start=s.indexOf('async function testSmtp() {');
const end=s.indexOf('\r\n}\r\n', start)+4;
console.log('start:',start,'end:',end);
const ns=s.slice(0,start)+s.slice(end);
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html',ns,'utf8');
console.log('removed', end-start, 'chars');