// Entry point for Prisma Compute (Bun runtime, CommonJS)
// Composer bundles this with dependencies into bundle/server.cjs
// DATABASE_URL and PORT are provided by Prisma Compute at runtime

// Map Composer-provided env vars to standard names if needed
if (!process.env.DATABASE_URL) {
  for (const key of [
    'COMPOSER_SAE_RIT_PRODUCTION_WEB_DB_URL',
    'DATABASE_URL',
  ]) {
    if (process.env[key]) {
      process.env.DATABASE_URL = process.env[key];
      break;
    }
  }
}
if (!process.env.PORT) {
  for (const key of [
    'COMPOSER_SAE_RIT_PRODUCTION_WEB_PORT',
    'PORT',
  ]) {
    if (process.env[key]) {
      process.env.PORT = process.env[key];
      break;
    }
  }
}

// Load the CommonJS server entry
require('./server.js');
