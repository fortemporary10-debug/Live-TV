p='D:/Antigravity/sae-rit-tool-management/public/index.html'
s=open(p,encoding='utf-8').read()
start=s.find('<div class="panel"><h3 class="admin-panel-heading">Brevo Email Service Status</h3>')
end=s.find('<div class="panel"><h3 class="admin-panel-heading">Borrowing request email format</h3>')
print('start:', start, 'end:', end)
print(repr(s[start-5:start+50]))
print(repr(s[end-5:end+50]))
"