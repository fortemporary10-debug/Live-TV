import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const u = await prisma.user.count();
  const t = await prisma.tool.count();
  const c = await prisma.category.count();
  const b = await prisma.borrowing.count();
  const r = await prisma.emailRecipient.count();
  console.log('users:', u, 'tools:', t, 'categories:', c, 'borrowings:', b, 'recipients:', r);
  await prisma.$disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });
