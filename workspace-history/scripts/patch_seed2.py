p='D:/Antigravity/sae-rit-tool-management/seed.js'
s=open(p,encoding='utf-8').read()
old="    .run(username, hash, 'SAE Tools In-charge', 'owner');\n   "
new="    .run(username, hash, 'SAE Tools In-charge', 'owner');\n   \n  if (process.env.ORG_OWNER_EMAIL and process.env.ORG_OWNER_PASSWORD:\n    pass\n"
assert old in s
s=s.replace(old,new,1)
open(p,'w',encoding='utf-8').write(s)
print('done')
