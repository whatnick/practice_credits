import { Database } from '../../models/database';
import fs from 'fs';
import path from 'path';
import { mockClient } from 'aws-sdk-client-mock';
import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { Readable } from 'stream';

// Mock S3
const s3Mock = mockClient(S3Client);

const TEST_DB_FILENAME = 's3-test.db';
const TEST_DB_PATH = path.join(__dirname, '../../data', TEST_DB_FILENAME);
const S3_BUCKET = 'mock-bucket';
const S3_KEY = 'test/s3-test.db';

// Helper to create a fake SQLite file buffer
function createFakeSqliteDbBuffer() {
  // Ensure data directory exists
  const dir = path.dirname(TEST_DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  // Create an empty sqlite file (sqlite will initialize schema later)
  fs.writeFileSync(TEST_DB_PATH, '');
  return fs.readFileSync(TEST_DB_PATH);
}

describe('S3-backed SQLite Write Test (Mocked)', () => {
  beforeAll(() => {
    // Mock S3 GetObject to return a fake SQLite DB file
    s3Mock.reset();
    const buffer = createFakeSqliteDbBuffer();
    s3Mock
      .on(GetObjectCommand, { Bucket: S3_BUCKET, Key: S3_KEY })
      .resolves({ Body: Readable.from(buffer) as any });
    // Mock S3 PutObject to succeed
    s3Mock.on(PutObjectCommand, { Bucket: S3_BUCKET, Key: S3_KEY }).resolves({});
  });

  afterAll(() => {
    if (fs.existsSync(TEST_DB_PATH)) {
      fs.unlinkSync(TEST_DB_PATH);
    }
    s3Mock.reset();
  });

  test('should download, write, and upload SQLite DB via S3 mock', async () => {
    // Simulate download from S3
    const s3 = new S3Client({});
    const getObj = await s3.send(new GetObjectCommand({ Bucket: S3_BUCKET, Key: S3_KEY }));
    const fileStream = getObj.Body as Readable;
    const out = fs.createWriteStream(TEST_DB_PATH);
    await new Promise((resolve, reject) => {
      fileStream.pipe(out);
      fileStream.on('end', resolve);
      fileStream.on('error', reject);
    });

    // Use the DB as normal
    const db = new Database(TEST_DB_PATH);
    await db.initialize();
    await db.run(
      "INSERT INTO users (id, google_id, email, name, role) VALUES ('testid', 'gid', 'test@example.com', 'Test User', 'user')",
    );
    const users = await db.all('SELECT * FROM users');
    expect(users.length).toBeGreaterThan(0);
    await db.close();

    // Simulate upload to S3
    const fileBuffer = fs.readFileSync(TEST_DB_PATH);
    await s3.send(new PutObjectCommand({ Bucket: S3_BUCKET, Key: S3_KEY, Body: fileBuffer }));
  });
});
