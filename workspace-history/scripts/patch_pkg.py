import json
p='D:/Antigravity/sae-rit-tool-management/package.json'
d=json.load(open(p))
d['scripts']['migrate']='npx tsx migrate-data.ts'
d['scripts']['prisma:generate']='npx prisma generate'
d['scripts']['prisma:migrate']='npx prisma migrate dev'
json.dump(d, open(p,'w'), indent=2)
print('done')
