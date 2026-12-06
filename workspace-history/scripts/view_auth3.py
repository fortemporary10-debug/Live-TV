p='D:/Antigravity/sae-rit-tool-management/routes/auth.js'
s=open(p,encoding='utf-8').read()
i=s.find("  const subject = 'SAE RIT Tool Management - Password change OTP';")
print(s[i:i+500])
