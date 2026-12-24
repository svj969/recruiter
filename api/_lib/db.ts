import { MongoClient, type Db } from 'mongodb';

const dbName = process.env.MONGODB_DB_NAME || 'recruiter';

type GlobalWithMongo = typeof globalThis & {
  _recruiterMongoPromise?: Promise<MongoClient>;
  _recruiterIndexesReady?: boolean;
};

const globalWithMongo = globalThis as GlobalWithMongo;

export async function getDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('Missing MONGODB_URI environment variable.');
  }

  if (!globalWithMongo._recruiterMongoPromise) {
    const client = new MongoClient(uri);
    globalWithMongo._recruiterMongoPromise = client.connect();
  }

  const client = await globalWithMongo._recruiterMongoPromise;
  const db = client.db(dbName);

  if (!globalWithMongo._recruiterIndexesReady) {
    await Promise.all([
      db.collection('users').createIndex({ email: 1 }, { unique: true }),
      db.collection('workspaces').createIndex({ userId: 1 }, { unique: true }),
      db.collection('password_resets').createIndex({ email: 1 }),
      db.collection('password_resets').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]);
    globalWithMongo._recruiterIndexesReady = true;
  }

  return db;
}

export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim().length > 0);
}
