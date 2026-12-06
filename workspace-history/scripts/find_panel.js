const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const start=s.indexOf('<div class="panel"><h3 class="admin-panel-heading">Brevo Email Service Status</h3>');
const end=s.indexOf('<div class="panel"><h3 class="admin-panel-heading">Borrowing request email format</h3>');
console.log('start:',start,'end:',end);
console.log('snippet:', JSON.stringify(s.substring(start, start+40)));