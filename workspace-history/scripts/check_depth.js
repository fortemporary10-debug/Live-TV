const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/final_check2.js','utf8');
const lines=s.split('\n');
let depth=0; let lastZero=0;
for (let i=0;i<lines.length;i++){
  for (const c of lines[i]) {
    if(c==='{')depth++;
    if(c==='}')depth--;
  }
  if (depth===0) lastZero=i+1;
}
console.log('final depth:', depth);
console.log('last zero-depth line:', lastZero);
console.log(lines[lastZero-1]);
console.log(lines[lastZero]);
console.log(lines[lastZero+1]);