p='D:/Antigravity/sae-rit-tool-management/public/index.html'
s=open(p,encoding='utf-8').read()
start=s.find('<div class="panel"><h3 class="admin-panel-heading">Brevo Email Service Status</h3>')
end=s.find('\n</div></div></section>', start)
assert start!=-1 and end!=-1
# keep from end onwards (the closing tags)
s=s[:start]+s[end:]
open(p,'w',encoding='utf-8').write(s)
print('removed brevo+smtp panels')
print('new len:', len(s))