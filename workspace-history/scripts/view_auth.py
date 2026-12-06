p='D:/Antigravity/sae-rit-tool-management/routes/auth.js'
s=open(p,encoding='utf-8').read()
i=s.find("router.post('/request-password-otp'")
print(s[i:i+1100])
