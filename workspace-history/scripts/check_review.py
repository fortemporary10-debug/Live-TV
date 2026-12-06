p='D:/Antigravity/sae-rit-tool-management/public/index.html'
s=open(p,encoding='utf-8').read()
i=s.find('Review borrowing')
open('D:/Antigravity/rv2.txt','w',encoding='utf-8').write(s[i-80:i+80])
print('ok')
