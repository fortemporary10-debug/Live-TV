const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const i=s.indexOf('Change password</button>');
console.log('idx:', i);
const j=s.indexOf('</section>', i);
console.log('section idx:', j);
console.log('between:', JSON.stringify(s.substring(i, j+10)));