import fs from 'fs';
import path from 'path';

export default async function globalTeardown() {
  console.log('Cleaning up test environment...');
  
  // Clean up test databases
  const testDbFiles = [
    './data/test.db',
    './data/integration-test.db'
  ];
  
  testDbFiles.forEach(dbFile => {
    const fullPath = path.resolve(__dirname, '../../', dbFile);
    if (fs.existsSync(fullPath)) {
      try {
        fs.unlinkSync(fullPath);
        console.log(`Cleaned up test database: ${dbFile}`);
      } catch (error) {
        console.warn(`Failed to clean up test database ${dbFile}:`, error);
      }
    }
  });
  
  console.log('Test environment cleanup complete');
}
