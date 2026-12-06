p='D:/Antigravity/sae-rit-tool-management/public/index.html'
s=open(p,encoding='utf-8').read()
i=s.find('id="admin-settings"')
print(repr(s[i-5:i+80]))
"