const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const ns=s.replace('window.testSmtp = testSmtp;\r\n','').replace('window.testSmtp = testSmtp;\n','');
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html',ns,'utf8');
console.log('done');