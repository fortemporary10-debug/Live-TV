p='D:/Antigravity/sae-rit-app/public/index.html'
s=open(p,encoding='utf-8').read()
needle='</style>'
css='''
/* === App runtime additions === */
.modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,.45);display:grid;place-items:center;z-index:100;padding:20px}
.modal-card{background:var(--surface);border-radius:18px;box-shadow:var(--shadow);max-width:620px;width:100%;max-height:85vh;overflow:auto;padding:24px}
.modal-card h2{margin:0 0 6px;font-family:'Space Grotesk';font-size:20px}
.modal-card .modal-sub{color:var(--muted);font-size:13px;margin:0 0 16px}
.modal-actions{display:flex;gap:10px;justify-content:flex-end;margin-top:18px;flex-wrap:wrap}
.field-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.empty-state{padding:24px;text-align:center;color:var(--muted);font-size:13px}
.chip-list{display:flex;gap:6px;flex-wrap:wrap}
.stack{display:flex;flex-direction:column;gap:8px}
@media(max-width:760px){.field-grid{grid-template-columns:1fr}}
'''
assert needle in s
s=s.replace(needle, css+needle, 1)
open(p,'w',encoding='utf-8').write(s)
print('done')
