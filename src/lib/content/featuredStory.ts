import "server-only";
import mongoose from "mongoose";
import { connectMongoDB } from "@/lib/db/mongodb";
import { SiteContent } from "@/models/SiteContent";
import { ContentVersion } from "@/models/ContentVersion";
import { Media } from "@/models/Media";
import { Admin } from "@/models/Admin";
import { DEFAULT_FEATURED_STORY, featuredStorySchema, describeFeaturedChanges, type FeaturedStory } from "@/validators/featuredStory";
import { nextHistorySequence } from "./history";

function content(value: unknown): FeaturedStory { return value === undefined ? DEFAULT_FEATURED_STORY : featuredStorySchema.parse(value); }
export async function getPublishedFeaturedStory() {
  await connectMongoDB();
  const site = await SiteContent.findOne({ key: "main" }).select("publishedContent.featuredStory").lean();
  return content(site?.publishedContent?.featuredStory);
}
export async function getFeaturedEditorData() {
  await connectMongoDB();
  const site = await SiteContent.findOne({ key: "main" }).lean();
  const published = content(site?.publishedContent?.featuredStory);
  return { published, draft: site?.draftContent?.featuredStory === undefined ? published : content(site.draftContent.featuredStory), version: site?.sectionState?.featuredStory?.version ?? 0, draftSavedAt: site?.sectionState?.featuredStory?.draftSavedAt ?? null };
}
async function validateImage(story: FeaturedStory) {
  if (!story.imageMediaId) {
    if (story.image !== DEFAULT_FEATURED_STORY.image) throw new Error("The image must be a verified upload.");
    return;
  }
  const asset = await Media.findOne({ _id: story.imageMediaId, assetType: "image", processingStatus: "ready", deliveryUrl: story.image }).lean();
  if (!asset) throw new Error("Image is not ready.");
}
export async function saveFeaturedDraft(story: FeaturedStory, adminId: string) {
  await connectMongoDB(); await validateImage(story);
  await SiteContent.updateOne({ key: "main" }, { $set: { "draftContent.featuredStory": story, "sectionState.featuredStory.draftSavedAt": new Date(), draftUpdatedAt: new Date(), updatedBy: adminId }, $setOnInsert: { key: "main", publishedVersion: 0, publishedContent: {} } }, { upsert: true, runValidators: true });
}
export async function discardFeaturedDraft(adminId: string) { const { published } = await getFeaturedEditorData(); await saveFeaturedDraft(published, adminId); }
export async function publishFeatured(adminId: string) {
  await connectMongoDB(); const session = await mongoose.startSession();
  try { await session.withTransaction(async () => {
    const site = await SiteContent.findOne({ key: "main" }).session(session);
    if (!site || site.draftContent.featuredStory === undefined) throw new Error("Save a draft first.");
    const draft = content(site.draftContent.featuredStory); await validateImage(draft);
    const previous = content(site.publishedContent.featuredStory), meta = site.sectionState?.featuredStory;
    const sequence = await nextHistorySequence(site._id, site.historySequence ?? 0, site.publishedVersion, session);
    await ContentVersion.create([{ siteContentId: site._id, section: "featuredStory", versionNumber: sequence, sectionVersion: meta?.version ?? 0, snapshot: { featuredStory: previous }, createdBy: meta?.publishedBy ?? adminId, createdAt: meta?.publishedAt ?? new Date(), changeSummary: meta?.summary ?? "Original featured story" }], { session });
    site.publishedContent = { ...site.publishedContent, featuredStory: draft };
    site.sectionState = { ...site.sectionState, featuredStory: { ...meta, version: (meta?.version ?? 0) + 1, publishedAt: new Date(), publishedBy: new mongoose.Types.ObjectId(adminId), summary: describeFeaturedChanges(previous, draft).join(" · ").slice(0, 500) || "No content changes" } };
    site.historySequence = sequence; site.updatedBy = new mongoose.Types.ObjectId(adminId); await site.save({ session });
  }); } finally { await session.endSession(); }
}
export async function getFeaturedHistory() {
  await connectMongoDB(); const site = await SiteContent.findOne({ key: "main" }).lean(); if (!site) return [];
  const versions = await ContentVersion.find({ siteContentId: site._id, section: "featuredStory" }).sort({ versionNumber: -1 }).limit(50).populate("createdBy", "email").lean();
  const meta = site.sectionState?.featuredStory, publisher = meta?.publishedBy ? await Admin.findById(meta.publishedBy).select("email").lean() : null;
  return [{ id: "live", version: meta?.version ?? 0, date: meta?.publishedAt ?? null, author: publisher?.email ?? "Original website", summary: meta?.summary ?? "Current published story", story: content(site.publishedContent.featuredStory), live: true }, ...versions.map((version) => ({ id: version._id.toString(), version: version.sectionVersion ?? 0, date: version.createdAt, author: (version.createdBy as unknown as { email?: string })?.email ?? "Admin", summary: version.changeSummary ?? "Featured story", story: content(version.snapshot.featuredStory), live: false }))];
}
export async function restoreFeatured(id: string, adminId: string) {
  if (!mongoose.isValidObjectId(id)) throw new Error("Invalid version."); await connectMongoDB();
  const site = await SiteContent.findOne({ key: "main" }).select("_id").lean();
  const version = site && await ContentVersion.findOne({ _id: id, siteContentId: site._id, section: "featuredStory" }).lean();
  if (!version) throw new Error("Version not found."); await saveFeaturedDraft(content(version.snapshot.featuredStory), adminId);
}
export async function deleteFeaturedVersion(id: string) {
  if (!mongoose.isValidObjectId(id)) throw new Error("Invalid version."); await connectMongoDB();
  const site = await SiteContent.findOne({ key: "main" }).select("_id").lean();
  const result = site && await ContentVersion.deleteOne({ _id: id, siteContentId: site._id, section: "featuredStory" });
  if (!result?.deletedCount) throw new Error("Version not found.");
}
