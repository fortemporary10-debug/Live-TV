p='D:/Antigravity/sae-rit-tool-management/server.js'
s=open(p,encoding='utf-8').read()
needle="const path = require('path');\nconst { db, init } = require('./db');"
assert needle in s, 'needle not found'
s=s.replace(needle, "const { db, init } = require('./db');", 1)
open(p,'w',encoding='utf-8').write(s)
print('fixed')
