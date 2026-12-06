const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/final_check2.js','utf8');
let brace=0, paren=0, bracket=0;
for (let i=0;i<s.length;i++){
  const c=s[i];
  if(c==='{')brace++;
  if(c==='}')brace--;
  if(c==='(')paren++;
  if(c===')')paren--;
  if(c==='[')bracket++;
  if(c===']')bracket--;
}
console.log('brace:',brace,'paren:',paren,'bracket:',bracket);