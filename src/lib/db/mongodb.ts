import "server-only";
import mongoose from "mongoose";

type ConnectionCache = {
  connection: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalCache = globalThis as typeof globalThis & {
  merajMongoDB?: ConnectionCache;
};

const cache = globalCache.merajMongoDB ??= { connection: null, promise: null };

export async function connectMongoDB(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) throw new Error("MONGODB_URI is not configured.");

  if (cache.connection && mongoose.connection.readyState === 1) {
    return cache.connection;
  }

  cache.connection = null;
  if (!cache.promise) {
    cache.promise = mongoose.connect(uri, { bufferCommands: false });
  }

  try {
    cache.connection = await cache.promise;
    return cache.connection;
  } catch (error) {
    throw new Error("Unable to connect to MongoDB.", { cause: error });
  } finally {
    cache.promise = null;
  }
}
