const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const i=s.indexOf('async function loadOwnership()');
const j=s.indexOf('function goOwnershipGuide()');
console.log('loadOwnership at', i, 'goOwnershipGuide at', j);
console.log(s.substring(j, j+200));