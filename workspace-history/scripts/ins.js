const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const marker='ssword()">Change password</button></div></div>\n</div></div></section>';
const idx=s.indexOf(marker);
console.log('found:', idx);
console.log('len:', s.length);