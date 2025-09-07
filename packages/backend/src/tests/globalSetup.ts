export default async function globalSetup() {
  console.log('Setting up test environment...');
  
  // Set test environment variables
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = './data/test.db';
  process.env.JWT_SECRET = 'test-jwt-secret';
  
  console.log('Test environment setup complete');
}
