p='D:/Antigravity/sae-rit-tool-management/routes/borrowings.js'
s=open(p,encoding='utf-8').read()
i=s.find('return borrowing.id;')
print(repr(s[i:i+20]))
"