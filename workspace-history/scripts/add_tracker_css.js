const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const anchor='</style>';
const css=`
/* Transfer progress tracker */
.tracker-stage{display:flex;align-items:flex-start;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}
.tracker-stage:last-child{border-bottom:none}
.tracker-dot{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800;flex-shrink:0;margin-top:2px}
.tracker-dot.done{background:var(--green-soft);color:var(--green)}
.tracker-dot.pending{background:var(--surface2);color:var(--muted)}
.tracker-dot.failed{background:#fee2e2;color:#dc2626}
.tracker-info{flex:1}
.tracker-name{font-weight:700;font-size:13px}
.tracker-desc{font-size:11px;color:var(--muted);margin-top:2px}
.tracker-time{font-size:10px;color:var(--muted);margin-top:2px}
`;
if(!s.includes(anchor)){console.log('anchor not found');process.exit(1);}
const ns=s.replace(anchor, css+anchor, 1);
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html',ns,'utf8');
console.log('added tracker css');