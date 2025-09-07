import dotenv from 'dotenv';

// Load test environment variables
dotenv.config({ path: '.env.test' });

// Set test environment
process.env.NODE_ENV = 'test';

// Global test setup
beforeAll(() => {
  // Set up global test configuration
  jest.setTimeout(10000);
});

afterAll(() => {
  // Clean up after all tests
  console.log('All tests completed');
});
