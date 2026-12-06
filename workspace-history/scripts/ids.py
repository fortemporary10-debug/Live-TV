import re
p='D:/Antigravity/sae-rit-tool-management/sae-rit-tool-management/index.html'
s=open(p,encoding='utf-8').read()
ids=sorted(set(re.findall(r'id="([^"]+)"', s)))
print(len(ids))
for i in ids:
    print(i)
