p='D:/Antigravity/sae-rit-tool-management/seed.js'
s=open(p,encoding='utf-8').read()
i=s.find("SAE Tools In-charge', 'owner'")
print(repr(s[i-10:i+40]))
"