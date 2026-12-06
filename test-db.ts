import 'dotenv/config';
import { PrismaClient } from './generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const users = await prisma.user.count();
  const tools = await prisma.tool.count();
  const borrowings = await prisma.borrowing.count();
  console.log('users:', users, 'tools:', tools, 'borrowings:', borrowings);
  await prisma.$disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });
