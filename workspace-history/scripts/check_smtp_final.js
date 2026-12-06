const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const lines=s.split(/\r?\n/);
lines.forEach((l,i)=>{if(/smtp/i.test(l))console.log(i+1, l.trim().substring(0,80));});
console.log('total:', lines.filter(l=>/smtp/i.test(l)).length);