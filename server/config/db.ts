import mongoose from 'mongoose';

let mongoConnected = false;

export function isMongoConnected(): boolean {
  return mongoConnected && mongoose.connection.readyState === 1;
}

export async function connectDatabase(): Promise<'mongodb' | 'local'> {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri) {
    mongoConnected = false;
    return 'local';
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    mongoConnected = true;
    return 'mongodb';
  } catch (err) {
    console.warn(
      'MongoDB connection failed; falling back to local file store:',
      err instanceof Error ? err.message : String(err)
    );
    mongoConnected = false;
    return 'local';
  }
}
