p='D:/Antigravity/sae-rit-app/public/index.html'
s=open(p,encoding='utf-8').read()
new=open('D:/Antigravity/new_script.js',encoding='utf-8').read()
start=s.rfind('<script>')
end=s.rfind('</script>')+len('</script>')
s=s[:start]+'<script>\n'+new+'\n</script>'+s[end:]
open(p,'w',encoding='utf-8').write(s)
print('done')
