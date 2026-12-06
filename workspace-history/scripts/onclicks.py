import re
p='D:/Antigravity/sae-rit-tool-management/public/index.html'
s=open(p,encoding='utf-8').read()
for m in re.finditer(r'onclick="([^"]*)"', s):
    print(m.group(1))