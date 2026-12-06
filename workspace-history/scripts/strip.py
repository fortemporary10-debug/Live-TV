p='D:/Antigravity/find_smtp.js'
s=open(p).read()
while s.endswith('"') or s.endswith('\n'):
    s=s.rstrip('\n').rstrip('"')
open(p,'w').write(s)
print('done')