p='D:/Antigravity/sae-rit-app/public/index.html'
s=open(p,encoding='utf-8').read()
i=s.find('<section class="page" id="admin"')
j=s.find('</section>', i)+len('</section>')
open('D:/Antigravity/adminsec.txt','w',encoding='utf-8').write(s[i:j])
print('ok')