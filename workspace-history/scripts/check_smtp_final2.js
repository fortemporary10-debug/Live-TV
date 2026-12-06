const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
console.log('smtp refs:', (s.match(/smtp/gi)||[]).length);
console.log('has Brevo status:', s.includes('Brevo Email Service Status'));
console.log('has email recipients:', s.includes('Notification Recipients'));