const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const anchor='<div class="panel"><h3 class="admin-panel-heading">Guide</h3>';
const panel='<div class="panel"><h3 class="admin-panel-heading">Transfer Progress Tracker</h3><p class="hint">Visual progress of the latest ownership transfer.</p><div id="ownershipTracker" class="stack"></div></div>';
if(!s.includes(anchor)){console.log('anchor not found');process.exit(1);}
const ns=s.replace(anchor, panel+anchor, 1);
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html',ns,'utf8');
console.log('added tracker panel');