p='D:/Antigravity/sae-rit-app/public/index.html'
s=open(p,encoding='utf-8').read()
needle='</style>'
css='''/* === App additions === */
.modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,.45);display:grid;place-items:center;z-index:100;padding:20px}
.modal-card{background:var(--surface);border-radius:18px;box-shadow:var(--shadow);max-width:620px;width:100%;max-height:85vh;overflow:auto;padding:24px}
.modal-card h2{margin:0 0 6px;font-family:'Space Grotesk';font-size:20px}
.modal-card .modal-sub{color:var(--muted);font-size:13px;margin:0 0 16px}
.modal-actions{display:flex;gap:10px;justify-content:flex-end;margin-top:18px;flex-wrap:wrap}
.btn-sm{padding:8px 12px;font-size:12px;border-radius:10px}
.admin-view{animation:fade .22s ease}
.status.partially_returned{background:var(--amber-soft);color:var(--amber)}
.status.returned{background:var(--green-soft);color:var(--green)}
.table-wrap{overflow-x:auto}
.data-table{width:100%;border-collapse:collapse;font-size:13px}
.data-table th,.data-table td{padding:10px 12px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
.data-table th{font-size:11px;text-transform:uppercase;letter-spacing:1px;color:var(--muted);background:var(--surface2)}
.data-table tr:hover td{background:var(--surface2)}
.tool-row-actions{display:flex;gap:6px;flex-wrap:wrap}
.empty-state{padding:24px;text-align:center;color:var(--muted);font-size:13px}
.stack{display:flex;flex-direction:column;gap:8px}
.chip-list{display:flex;gap:6px;flex-wrap:wrap}
.chip{background:var(--surface2);border:1px solid var(--line);padding:4px 8px;border-radius:7px;font-size:11px}
.field-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media(max-width:760px){.field-grid{grid-template-columns:1fr}.modal-card{padding:18px}.admin-side{flex-wrap:wrap}}
@media(max-width:600px){.data-table thead{display:none}.data-table tr{display:block;border:1px solid var(--line);border-radius:12px;margin-bottom:10px;padding:10px}.data-table td{display:flex;justify-content:space-between;padding:6px 0;border:none}.data-table td::before{content:attr(data-label);font-weight:700;color:var(--muted);margin-right:8px}}
'''
assert needle in s
s=s.replace(needle, css+needle, 1)
open(p,'w',encoding='utf-8').write(s)
print('done')
