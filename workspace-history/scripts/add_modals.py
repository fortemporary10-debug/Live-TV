p='D:/Antigravity/sae-rit-app/public/index.html'
s=open(p,encoding='utf-8').read()
needle='<div class="toast" id="toast"></div>'
modals='''<div class="modal-overlay" id="modalOverlay" style="display:none" onclick="if(event.target===this)closeModal()"><div class="modal-card" id="modalCard"></div></div>
<div class="toast" id="toast"></div>'''
assert needle in s
s=s.replace(needle, modals, 1)
open(p,'w',encoding='utf-8').write(s)
print('done')
