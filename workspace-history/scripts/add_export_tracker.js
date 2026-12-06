const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const old='window.loadOwnership = loadOwnership;';
const neu='window.loadOwnership = loadOwnership;\nwindow.loadTransferStatus = loadTransferStatus;';
if(!s.includes(old)){console.log('not found');process.exit(1);}
const ns=s.replace(old,neu,1);
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html',ns,'utf8');
console.log('done');