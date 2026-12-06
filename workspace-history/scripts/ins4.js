const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const old='<button data-admin-tab="settings">⚙ &nbsp; Settings</button>';
const neu=old+'<button data-admin-tab="ownership">👑 &nbsp; Ownership</button><button data-admin-tab="email">✉ &nbsp; Email &amp; Notifications</button><button data-admin-tab="guide">📖 &nbsp; Handover Guide</button>';
if(!s.includes(old)){console.log('not found');process.exit(1);}
const ns=s.replace(old,neu,1);
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html',ns,'utf8');
console.log('done');