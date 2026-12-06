const fs=require('fs');
const b=fs.readFileSync('D:/Antigravity/add_tracker_js.js');
let s=b.toString('utf8');
// find last semicolon
const idx=s.lastIndexOf(';');
s=s.slice(0,idx+1);
fs.writeFileSync('D:/Antigravity/add_tracker_js.js',s,'utf8');
console.log('done, len:',s.length);