const fs=require('fs');
const s=fs.readFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html','utf8');
const anchor='// ---- Event wiring ----';
const funcs=`
// ---- Export helpers ----
async function exportBorrowings() {
  try {
    const data = await api('/borrowings');
    const rows = [['Borrower','Team','Contact','Tools','Borrowed At','Status']];
    for (const b of data) {
      rows.push([b.borrower_name, b.team, b.contact || '', (b.items||[]).map(i => i.name + ' x ' + i.quantity).join('; '), b.borrowed_at, b.status]);
    }
    downloadCSV(rows, 'borrowings.csv');
    toast('Export downloaded.');
  } catch (e) { toast(e.message); }
}
async function exportReport() {
  try {
    const r = await api('/dashboard/reports');
    const rows = [['Metric','Value']];
    rows.push(['Borrowings this month', r.thisMonth]);
    rows.push(['Most borrowed tool', r.topTools && r.topTools.length ? r.topTools[0].name + ' (' + r.topTools[0].qty + ')' : '-']);
    rows.push(['Most active team', r.byTeam && r.byTeam.length ? r.byTeam[0].team + ' (' + r.byTeam[0].count + ')' : '-']);
    rows.push(['Inventory health %', r.health]);
    if (r.byTeam) for (const t of r.byTeam) rows.push(['Team ' + t.team, t.count]);
    downloadCSV(rows, 'report.csv');
    toast('Report downloaded.');
  } catch (e) { toast(e.message); }
}
function downloadCSV(rows, filename) {
  const csv = rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

`;
if(!s.includes(anchor)){console.log('anchor not found');process.exit(1);}
const ns=s.replace(anchor, funcs+anchor, 1);
fs.writeFileSync('D:/Antigravity/sae-rit-tool-management/public/index.html',ns,'utf8');
console.log('done');
