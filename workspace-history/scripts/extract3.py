p='D:/Antigravity/sae-rit-tool-management/sae-rit-tool-management/index.html'
s=open(p,encoding='utf-8').read()
i=s.find('<div class="form-footer"')
print(s[i:i+300])