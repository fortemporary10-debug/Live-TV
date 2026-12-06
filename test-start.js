// Test script to check if server starts locally
process.env.DATABASE_URL = 'postgres://491bb9b294e19c442b1895851d56c562507f6947458ff09bc9a6c366a33f0759:sk_wxzb8xS7GDTE3BlSnA_Ho@pooled.db.prisma.io:5432/postgres?sslmode=verify-full';
process.env.PORT = '3000';
process.env.NODE_ENV = 'production';

console.log('Starting server...');
try {
  require('./server.js');
  console.log('Server started successfully!');
} catch(e) {
  console.error('Server failed to start:', e.message);
  console.error(e.stack);
}

// Timeout after 10 seconds
setTimeout(() => {
  console.log('Timeout - server is still running (good sign)');
  process.exit(0);
}, 10000).unref();
