p='D:/Antigravity/sae-rit-tool-management/public/index.html'
s=open(p,encoding='utf-8').read()
start=s.find('async function saveSmtpSettings() {')
end=s.find('\n}\n', start)+len('\n}\n')
assert start!=-1
s=s[:start]+s[end:]
open(p,'w',encoding='utf-8').write(s)
print('removed saveSmtpSettings')
"