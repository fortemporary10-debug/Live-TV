p='D:/Antigravity/sae-rit-tool-management/seed.js'
s=open(p,encoding='utf-8').read()
old="      .run(username, hash, 'SAE Tools In-charge', 'owner');\n  }"
new="      .run(username, hash, 'SAE Tools In-charge', 'owner');\n  }\n  if (process.env.ORG_OWNER_EMAIL && process.env.ORG_OWNER_PASSWORD) {\n    const existing = db.prepare('SELECT * FROM users WHERE username = ?').get(process.env.ORG_OWNER_EMAIL);\n    if (!existing) {\n      const hash = bcrypt.hashSync(process.env.ORG_OWNER_PASSWORD, 10);\n      db.prepare('INSERT INTO users (username, password_hash, display_name, role) VALUES (?,?,?,?)')\n        .run(process.env.ORG_OWNER_EMAIL, hash, 'SAE Organization Recovery', 'org_owner');\n      console.log('Seeded org recovery account: ' + process.env.ORG_OWNER_EMAIL);\n    }\n  }"
assert old in s
s=s.replace(old,new,1)
open(p,'w',encoding='utf-8').write(s)
print('done')
