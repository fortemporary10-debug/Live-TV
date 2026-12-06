const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const old="ownership/transfers');\r\n    const ht = document.getElementById('ownershipHistoryTable');";
const neu="ownership/transfers');\r\n    loadTransferStatus();\r\n    const ht = document.getElementById('ownershipHistoryTable');";
if(!s.includes(old)){console.log('old not found');process.exit(1);}
const ns=s.replace(old,neu,1);
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html',ns,'utf8');
console.log('patched');