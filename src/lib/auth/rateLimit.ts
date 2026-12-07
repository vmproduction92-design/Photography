import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import mongoose from "mongoose";

const WINDOW_MS = 15 * 60 * 1000;
type Attempt = { _id: string; count: number; expiresAt: Date };
type IndexCache = { connection: typeof mongoose.connection; promise: Promise<string> };
const globalCache = globalThis as typeof globalThis & { merajAuthRateIndex?: IndexCache };

async function increment(key: string, limit: number, now: Date): Promise<boolean> {
  const db = mongoose.connection.db;
  const secret = process.env.AUTH_SECRET;
  if (!db || !secret) throw new Error("Authentication is not configured.");
  const collection = db.collection<Attempt>("admin_login_limits");
  if (!globalCache.merajAuthRateIndex || globalCache.merajAuthRateIndex.connection !== mongoose.connection) {
    const promise = collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    globalCache.merajAuthRateIndex = { connection: mongoose.connection, promise };
    promise.catch(() => { if (globalCache.merajAuthRateIndex?.promise === promise) delete globalCache.merajAuthRateIndex; });
  }
  await globalCache.merajAuthRateIndex.promise;
  const id = createHmac("sha256", secret).update(key).digest("hex");
  const expired = { $lte: [{ $ifNull: ["$expiresAt", new Date(0)] }, now] };
  const update = [{ $set: {
    count: { $cond: [expired, 1, { $add: [{ $ifNull: ["$count", 0] }, 1] }] },
    expiresAt: { $cond: [expired, new Date(now.getTime() + WINDOW_MS), "$expiresAt"] },
  } }];
  let record;
  try {
    record = await collection.findOneAndUpdate({ _id: id }, update, { upsert: true, returnDocument: "after" });
  } catch (error) {
    if (!(error && typeof error === "object" && "code" in error && error.code === 11000)) throw error;
    record = await collection.findOneAndUpdate({ _id: id }, update, { returnDocument: "after" });
  }
  return !!record && record.count <= limit;
}

export async function allowLoginAttempt(email: string, request: Request): Promise<boolean> {
  const now = new Date();
  const forwarded = process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() : undefined;
  const ipKey = forwarded && isIP(forwarded) ? forwarded : "shared";
  if (!await increment(`origin:${ipKey}`, 50, now)) return false;
  return increment(`account:${email}`, 5, now);
}
