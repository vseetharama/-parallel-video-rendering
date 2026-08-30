import { MongoClient, Db } from 'mongodb';
import { PerformanceMetrics } from '../../frontend/src/types';

let dbClient: MongoClient | null = null;
let db: Db | null = null;
let isConnected = false;
let connectionAttempted = false;
let connectionError: string | null = null;

// In-memory fallback benchmark history
const inMemoryHistory: PerformanceMetrics[] = [];

/**
 * Initialize MongoDB connection with Atlas fallback & TLS error protection
 */
export async function initDatabase(): Promise<{ connected: boolean; dbName?: string; error?: string }> {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    connectionAttempted = true;
    isConnected = false;
    connectionError = 'MONGODB_URI environment variable is not defined';
    console.log('ℹ️ MongoDB Atlas: MONGODB_URI not provided. Falling back to in-memory persistence.');
    return { connected: false, error: connectionError };
  }

  connectionAttempted = true;

  try {
    // Clean up previous client if retrying
    if (dbClient) {
      try {
        await dbClient.close();
      } catch {}
    }

    dbClient = new MongoClient(uri, {
      connectTimeoutMS: 5000,
      serverSelectionTimeoutMS: 5000,
      tls: true,
    });

    await dbClient.connect();
    db = dbClient.db('video_rendering_db');
    isConnected = true;
    connectionError = null;

    console.log('✅ MongoDB Atlas connected successfully to database: video_rendering_db');
    return { connected: true, dbName: 'video_rendering_db' };
  } catch (err: any) {
    isConnected = false;
    const rawError = err?.message || 'MongoDB Atlas connection failed';
    if (rawError.includes('SSL') || rawError.includes('tlsv1') || rawError.includes('alert number 80')) {
      connectionError = 'TLS/SSL connection prevented by network proxy (In-Memory mode active)';
    } else {
      connectionError = rawError;
    }
    console.warn(`⚠️ MongoDB Atlas Status: ${connectionError}`);
    console.warn('ℹ️ System continuing smoothly in resilient in-memory mode.');
    return { connected: false, error: connectionError };
  }
}

/**
 * Save benchmark run metrics
 */
export async function saveBenchmarkRun(metrics: PerformanceMetrics): Promise<boolean> {
  // Always update in-memory cache first
  const existingIdx = inMemoryHistory.findIndex((m) => m.task_id === metrics.task_id);
  if (existingIdx >= 0) {
    inMemoryHistory[existingIdx] = metrics;
  } else {
    inMemoryHistory.unshift(metrics);
  }

  if (isConnected && db) {
    try {
      const collection = db.collection('benchmark_runs');
      await collection.updateOne(
        { task_id: metrics.task_id },
        { $set: metrics },
        { upsert: true }
      );
      return true;
    } catch (err: any) {
      console.warn('⚠️ Failed to save benchmark run to MongoDB Atlas:', err.message);
    }
  }

  return false;
}

/**
 * Get benchmark run history
 */
export async function getBenchmarkHistory(limit = 50): Promise<PerformanceMetrics[]> {
  if (isConnected && db) {
    try {
      const collection = db.collection<PerformanceMetrics>('benchmark_runs');
      const docs = await collection.find({}).sort({ timestamp: -1 }).limit(limit).toArray();
      if (docs && docs.length > 0) {
        // Remove MongoDB _id before returning
        return docs.map(({ _id, ...rest }: any) => rest as PerformanceMetrics);
      }
    } catch (err: any) {
      console.warn('⚠️ Failed to fetch history from MongoDB Atlas, using in-memory cache:', err.message);
    }
  }

  return inMemoryHistory.slice(0, limit);
}

/**
 * Get database status
 */
export function getDbStatus(): {
  configured: boolean;
  connected: boolean;
  dbName?: string;
  error?: string;
} {
  return {
    configured: !!process.env.MONGODB_URI,
    connected: isConnected,
    dbName: db?.databaseName,
    error: connectionError || undefined,
  };
}
