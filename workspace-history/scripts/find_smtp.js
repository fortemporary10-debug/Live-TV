const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const brevo=s.indexOf('Brevo Email Service Status');
const smtp=s.indexOf('SMTP Setup Guide');
const fmt=s.indexOf('Borrowing request email format');
console.log('brevo:', brevo, 'smtp:', smtp, 'fmt:', fmt);
// find the panel div before brevo
const panelBefore=s.lastIndexOf('<div class="panel">', brevo);
console.log('panelBefore brevo:', panelBefore);
// find the panel div before fmt
const panelBeforeFmt=s.lastIndexOf('<div class="panel">', fmt);
console.log('panelBefore fmt:', panelBeforeFmt);