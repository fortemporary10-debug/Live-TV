p='D:/Antigravity/sae-rit-tool-management/routes/borrowings.js'
s=open(p,encoding='utf-8').read()
i=s.find('const recipients = await prisma.emailRecipient')
print(s[i:i+700])
