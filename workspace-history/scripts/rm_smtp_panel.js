const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const start=s.indexOf('<div class="panel"><h3 class="admin-panel-heading">SMTP (for OTP emails)</h3>');
const end=s.indexOf('<div class="panel"><h3 class="admin-panel-heading">Borrowing request email format</h3>', start);
console.log('start:',start,'end:',end);
const ns=s.slice(0,start)+s.slice(end);
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html',ns,'utf8');
console.log('removed', end-start, 'chars. new len:', ns.length);