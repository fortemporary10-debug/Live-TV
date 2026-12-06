const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
console.log('Brevo status card:', s.includes('brevoStatus'));
console.log('Brevo email service:', s.includes('Brevo Email Service'));