const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const old=`    set('stSmtpHost', s.smtp_host);
    set('stSmtpPort', s.smtp_port);
    set('stSmtpUser', s.smtp_user);
    set('stSmtpPass', s.smtp_pass ? '********' : '');
    set('stSmtpFrom', s.smtp_from);
    const sel = document.getElementById('stSmtpSecure');
    if (sel && s.smtp_secure) sel.value = s.smtp_secure;
    const fmt = document.getElementById('stBorrowFormat');`;
const neu=`    const fmt = document.getElementById('stBorrowFormat');`;
if(!s.includes(old)){console.log('old not found');process.exit(1);}
const ns=s.replace(old,neu,1);
// remove saveSmtpSettings function
const fnStart=ns.indexOf('async function saveSmtpSettings() {');
const fnEnd=ns.indexOf('async function saveBorrowFormat()', fnStart);
const removed=ns.slice(fnStart,fnEnd);
const ns2=ns.slice(0,fnStart)+ns.slice(fnEnd);
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html',ns2,'utf8');
console.log('done. removed fn:', removed.length, 'chars');