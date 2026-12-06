p='D:/Antigravity/sae-rit-app/public/index.html'
s=open(p,encoding='utf-8').read()
i=s.find('Review borrowing')
open('D:/Antigravity/rv.txt','w',encoding='utf-8').write(s[i-120:i+80])
print('ok')
