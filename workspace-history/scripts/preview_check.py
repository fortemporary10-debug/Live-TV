import re
p='D:/Antigravity/sae-rit-tool-management/public/index.html'
s=open(p,encoding='utf-8').read()
for m in re.finditer(r'onclick="([^"]*)"', s):
    v=m.group(1)
    if 'preview' in v.lower():
        print(v)