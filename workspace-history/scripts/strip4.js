const fs=require('fs');
const b=fs.readFileSync('D:/Antigravity/add_export.js');
let s=b.toString('utf8');
// remove everything after the last semicolon-newline
const idx=s.lastIndexOf(';\n');
s=s.slice(0,idx+2);
fs.writeFileSync('D:/Antigravity/add_export.js',s,'utf8');
console.log('done, len:',s.length);