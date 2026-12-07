import "server-only";
import type { ClientSession, Types } from "mongoose";
import { ContentVersion } from "@/models/ContentVersion";

export async function nextHistorySequence(siteContentId: Types.ObjectId, currentSequence: number, previousVersion: number, session: ClientSession) {
  const latest = await ContentVersion.findOne({ siteContentId }).sort({ versionNumber: -1 }).select("versionNumber").session(session).lean();
  return Math.max(latest?.versionNumber ?? 0, currentSequence, previousVersion) + 1;
}
