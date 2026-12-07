import "server-only";
import mongoose from "mongoose";
import { connectMongoDB } from "@/lib/db/mongodb";
import { SiteContent } from "@/models/SiteContent";
import { ContentVersion } from "@/models/ContentVersion";
import { Media } from "@/models/Media";
import { Admin } from "@/models/Admin";
import { selectedProjects as originalProjects } from "@/components/home/siteContent";
import { selectedProjectsSchema, type SelectedProject } from "@/validators/siteContent";
import { nextHistorySequence } from "./history";

const DEFAULT_PROJECTS = selectedProjectsSchema.parse(originalProjects);

function projects(value: unknown): SelectedProject[] {
  if (value === undefined) return DEFAULT_PROJECTS;
  return selectedProjectsSchema.parse(value);
}

export async function getPublishedWork() {
  await connectMongoDB();
  const content = await SiteContent.findOne({ key: "main" }).select("publishedContent.selectedProjects").lean();
  return projects(content?.publishedContent?.selectedProjects);
}

export async function getWorkEditorData() {
  await connectMongoDB();
  const content = await SiteContent.findOne({ key: "main" }).lean();
  const published = projects(content?.publishedContent?.selectedProjects);
  return { published, draft: projects(content?.draftContent?.selectedProjects ?? published), version: content?.sectionState?.selectedWork?.version ?? 0, draftSavedAt: content?.sectionState?.selectedWork?.draftSavedAt ?? null };
}

async function validateMedia(items: SelectedProject[]) {
  const ids = items.map((item) => item.mediaId).filter((id): id is string => !!id);
  const assets = await Media.find({ _id: { $in: ids }, processingStatus: "ready" }).lean();
  for (const item of items) {
    if (!item.mediaId) {
      if (!/^\/media\/(?!.*(?:\.\.|%2e|\\|\?))[\w./% -]+$/i.test(item.image) || item.mediaType === "video") throw new Error("Invalid project media.");
      continue;
    }
    const asset = assets.find((entry) => entry._id.toString() === item.mediaId);
    if (!asset || asset.assetType !== (item.mediaType ?? "image") || asset.deliveryUrl !== item.image || (asset.assetType === "video" && asset.posterUrl !== item.poster)) throw new Error("Project media is not ready.");
  }
}

export async function saveWorkDraft(items: SelectedProject[], adminId: string) {
  await connectMongoDB();
  await validateMedia(items);
  await SiteContent.updateOne({ key: "main" }, { $set: { "draftContent.selectedProjects": items, "sectionState.selectedWork.draftSavedAt": new Date(), draftUpdatedAt: new Date(), updatedBy: adminId }, $setOnInsert: { key: "main", publishedVersion: 0, publishedContent: {} } }, { upsert: true, runValidators: true });
}

export async function discardWork(adminId: string) {
  const { published } = await getWorkEditorData();
  await saveWorkDraft(published, adminId);
}

export async function publishWork(adminId: string) {
  await connectMongoDB();
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const content = await SiteContent.findOne({ key: "main" }).session(session);
      if (!content) throw new Error("Save a draft first.");
      if (content.draftContent.selectedProjects === undefined) throw new Error("Save a draft first.");
      const draft = projects(content.draftContent.selectedProjects);
      await validateMedia(draft);
      const previous = projects(content.publishedContent.selectedProjects);
      const meta = content.sectionState?.selectedWork;
      const sequence = await nextHistorySequence(content._id, content.historySequence ?? 0, content.publishedVersion, session);
      await ContentVersion.create([{ siteContentId: content._id, section: "selectedWork", versionNumber: sequence, sectionVersion: meta?.version ?? 0, snapshot: { selectedProjects: previous }, createdBy: meta?.publishedBy ?? adminId, createdAt: meta?.publishedAt ?? new Date(), changeSummary: meta?.summary ?? "Original selected work" }], { session });
      content.publishedContent = { ...content.publishedContent, selectedProjects: draft };
      content.sectionState = { ...content.sectionState, selectedWork: { ...meta, version: (meta?.version ?? 0) + 1, publishedAt: new Date(), publishedBy: new mongoose.Types.ObjectId(adminId), summary: `Selected work updated · ${draft.length} projects` } };
      content.historySequence = sequence;
      content.updatedBy = new mongoose.Types.ObjectId(adminId);
      await content.save({ session });
    });
  } finally { await session.endSession(); }
}

export async function getWorkHistory() {
  await connectMongoDB();
  const content = await SiteContent.findOne({ key: "main" }).lean();
  if (!content) return [];
  const versions = await ContentVersion.find({ siteContentId: content._id, section: "selectedWork" }).sort({ versionNumber: -1 }).limit(50).populate("createdBy", "email").lean();
  const meta = content.sectionState?.selectedWork;
  const publisher = meta?.publishedBy ? await Admin.findById(meta.publishedBy).select("email").lean() : null;
  const live = { id: "live", version: meta?.version ?? 0, date: meta?.publishedAt ?? null, author: publisher?.email ?? "Original website", summary: meta?.summary ?? "Current published projects", projects: projects(content.publishedContent.selectedProjects), live: true };
  return [live, ...versions.map((version) => ({ id: version._id.toString(), version: version.sectionVersion ?? 0, date: version.createdAt, author: (version.createdBy as unknown as { email?: string })?.email ?? "Admin", summary: version.changeSummary ?? "Selected work", projects: projects(version.snapshot.selectedProjects), live: false }))];
}

export async function restoreWork(id: string, adminId: string) {
  if (!mongoose.isValidObjectId(id)) throw new Error("Invalid version.");
  await connectMongoDB();
  const content = await SiteContent.findOne({ key: "main" }).select("_id").lean();
  const version = content && await ContentVersion.findOne({ _id: id, siteContentId: content._id, section: "selectedWork" }).lean();
  if (!version) throw new Error("Version not found.");
  await saveWorkDraft(projects(version.snapshot.selectedProjects), adminId);
}

export async function deleteWorkVersion(id: string) {
  if (!mongoose.isValidObjectId(id)) throw new Error("Invalid version.");
  await connectMongoDB();
  const content = await SiteContent.findOne({ key: "main" }).select("_id").lean();
  const result = content && await ContentVersion.deleteOne({ _id: id, siteContentId: content._id, section: "selectedWork" });
  if (!result?.deletedCount) throw new Error("Version not found.");
}
