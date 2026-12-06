p='D:/Antigravity/sae-rit-app/public/index.html'
s=open(p,encoding='utf-8').read()
start=s.rfind('<script>')
end=s.rfind('</script>')+len('</script>')
print('start',start,'end',end)
open('D:/Antigravity/script_old.txt','w',encoding='utf-8').write(s[start:end])
print('len', end-start)