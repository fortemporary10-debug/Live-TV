const fs=require('fs');
const b=fs.readFileSync('D:/Antigravity/fix_dup2.js');
let s=b.toString('utf8');
while (s.endsWith('"') || s.endsWith('\n') || s.endsWith('\r')) {
  s = s.slice(0, -1);
}
fs.writeFileSync('D:/Antigravity/fix_dup2.js', s, 'utf8');
console.log('done, len:', s.length);