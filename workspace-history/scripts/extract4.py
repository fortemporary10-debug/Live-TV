p='D:/Antigravity/sae-rit-app/public/index.html'
s=open(p,encoding='utf-8').read()
i=s.find('<div class="form-footer"')
open('D:/Antigravity/out.txt','w',encoding='utf-8').write(s[i:i+320])
print('ok')