p='D:/Antigravity/sae-rit-tool-management/sae-rit-tool-management/index.html'
s=open(p,encoding='utf-8').read()
needle='<div class="selected-box"'
i=s.find(needle)
print(s[i:i+900])
