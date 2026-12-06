const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
console.log('event wiring idx:', s.indexOf('// ---- Event wiring ----'));
console.log('go = go idx:', s.indexOf('window.go = go;'));