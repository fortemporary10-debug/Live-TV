const { execSync } = require('child_process');
try {
  const output = execSync('npx prisma --help', { encoding: 'utf8', timeout: 15000 });
  console.log(output);
} catch(e) {
  console.log(e.stdout?.toString() || '');
  console.log(e.stderr?.toString() || '');
}
