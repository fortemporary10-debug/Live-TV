const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const anchor='// ---- Event wiring ----';
const funcs=`
// ---- Transfer progress tracker ----
async function loadTransferStatus() {
  const el = document.getElementById('ownershipTracker');
  if (!el) return;
  try {
    const transfers = await api('/ownership/transfers');
    if (!transfers.length) { el.innerHTML = '<div class="empty-state">No transfers yet.</div>'; return; }
    const latest = transfers[0];
    const st = await api('/ownership/status/' + latest.id);
    el.innerHTML = st.stages.map(stage => {
      const dotClass = stage.done ? 'done' : (stage.name.includes('Failed') ? 'failed' : 'pending');
      const icon = stage.done ? '✓' : '○';
      return '<div class="tracker-stage">' +
        '<div class="tracker-dot ' + dotClass + '">' + icon + '</div>' +
        '<div class="tracker-info">' +
          '<div class="tracker-name">' + escapeHtml(stage.name) + '</div>' +
          '<div class="tracker-desc">' + escapeHtml(stage.desc) + '</div>' +
          (stage.at ? '<div class="tracker-time">' + formatIST(stage.at) + '</div>' : '') +
        '</div>' +
      '</div>';
    }).join('');
  } catch (e) { el.innerHTML = '<div class="empty-state">' + escapeHtml(e.message) + '</div>'; }
}

`;
// Patch loadOwnership to also call loadTransferStatus
let ns = s.replace(anchor, funcs+anchor, 1);
ns = ns.replace('    const transfers = await api(\'/ownership/transfers\');\n    const ht = document.getElementById(\'ownershipHistoryTable\');',
                '    const transfers = await api(\'/ownership/transfers\');\n    loadTransferStatus();\n    const ht = document.getElementById(\'ownershipHistoryTable\');', 1);
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html',ns,'utf8');
console.log('done');