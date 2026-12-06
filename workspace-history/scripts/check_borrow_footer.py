p='D:/Antigravity/sae-rit-app/public/index.html'
s=open(p,encoding='utf-8').read()
i=s.find('form-footer')
open('D:/Antigravity/bf.txt','w',encoding='utf-8').write(s[i:i+200])
print('ok')
