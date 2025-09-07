import { Database } from './models/database';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function testDatabase() {
  try {
    console.log('Testing database connection...');
    
    const db = new Database();
    await db.initialize();
    
    console.log('✅ Database connected successfully');
    console.log('✅ Database tables created/verified');
    
    // Test a simple query
    const activities = await db.all('SELECT * FROM activities WHERE is_active = 1');
    console.log(`✅ Found ${activities.length} activities in database`);
    
    if (activities.length > 0) {
      console.log('Sample activity:', activities[0]);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Database test failed:', error);
    process.exit(1);
  }
}

testDatabase();
