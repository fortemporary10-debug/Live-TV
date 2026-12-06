const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const start=s.lastIndexOf('<script>');
const end=s.lastIndexOf('</script>')+10;
const code=s.slice(start+8,end-9);
fs.writeFileSync('D:/Antigravity/final_check.js',code,'utf8');
console.log('written', code.length);