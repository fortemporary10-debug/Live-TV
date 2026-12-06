const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const start=s.lastIndexOf('<script>');
const idx=s.lastIndexOf('</script>');
const code=s.slice(start+8, idx);
fs.writeFileSync('D:/Antigravity/final_check2.js',code,'utf8');
console.log('written', code.length);