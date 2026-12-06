const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
console.log('ownership nav:', s.includes('data-admin-tab="ownership"'));
console.log('email nav:', s.includes('data-admin-tab="email"'));
console.log('guide nav:', s.includes('data-admin-tab="guide"'));