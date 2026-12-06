p='D:/Antigravity/sae-rit-app/public/index.html'
s=open(p,encoding='utf-8').read()
start=s.rfind('<script>')
end=s.rfind('</script>')+len('</script>')
code=s[start+len('<script>'):end-len('</script>')]
open('D:/Antigravity/check.js','w',encoding='utf-8').write(code)
print('written')
