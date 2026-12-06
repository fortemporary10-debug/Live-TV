p='D:/Antigravity/sae-rit-tool-management/routes/auth.js'
s=open(p,encoding='utf-8').read()
i=s.find("  // Load SMTP config from settings, fallback to env.")
print(s[i:i+900])
