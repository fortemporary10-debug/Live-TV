const { execSync } = require('child_process');
try {
  // Try using prisma CLI's generate via the engine
  const { PrismaClient } = require('@prisma/client');
  console.log('PrismaClient loaded successfully');
  
  // Try to access the datasource
  const prisma = new PrismaClient();
  console.log('PrismaClient instance created');
  
  // Just check if it can connect
  setTimeout(async () => {
    try {
      await prisma.\$queryRaw\`SELECT 1\`;
      console.log('Database query successful!');
    } catch(e) {
      console.log('DB query failed (expected in local env):', e.message.substring(0, 100));
    }
    await prisma.\$disconnect();
    process.exit(0);
  }, 3000);
} catch(e) {
  console.error('Failed to load PrismaClient:', e.message);
  process.exit(1);
}
