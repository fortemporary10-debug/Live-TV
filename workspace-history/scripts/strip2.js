const fs=require('fs');
let b=fs.readFileSync('D:/Antigravity/rm_smtp_lines.js');
// remove trailing quote and newline
while (b.length && (b[b.length-1]===34 || b[b.length-1]===10 || b[b.length-1]===13)) b=b.slice(0,-1);
fs.writeFileSync('D:/Antigravity/rm_smtp_lines.js', b);
console.log('done, new len', b.length);