import "server-only";
import mongoose from "mongoose";
import { connectMongoDB } from "@/lib/db/mongodb";
import { SiteContent } from "@/models/SiteContent";
import { ContentVersion } from "@/models/ContentVersion";
import { Media } from "@/models/Media";
import { DEFAULT_HERO, heroSchema, type HeroContent } from "@/validators/hero.schema";
import { describeHeroChanges } from "./heroChanges";
import { nextHistorySequence } from "./history";

function completeHero(value: unknown): HeroContent {
  const parsed = heroSchema.safeParse({ ...DEFAULT_HERO, ...(value && typeof value === "object" ? value : {}) });
  return parsed.success ? parsed.data : DEFAULT_HERO;
}

export async function getPublishedHero() {
  await connectMongoDB();
  const content = await SiteContent.findOne({ key: "main" }).select("publishedContent.hero").lean();
  return completeHero(content?.publishedContent?.hero);
}

export async function getHeroEditorData() {
  await connectMongoDB();
  const content = await SiteContent.findOne({ key: "main" }).lean();
  const published = completeHero(content?.publishedContent?.hero);
  const draft = completeHero(content?.draftContent?.hero ?? published);
  return { draft, published, version: content?.publishedVersion ?? 0, draftSavedAt: content?.sectionState?.hero?.draftSavedAt ?? null };
}

export async function saveHeroDraft(hero: HeroContent, adminId: string) {
  await connectMongoDB();
  await SiteContent.updateOne({ key: "main" }, {
    $set: { "draftContent.hero": hero, "sectionState.hero.draftSavedAt": new Date(), draftUpdatedAt: new Date(), updatedBy: adminId },
    $setOnInsert: { key: "main", publishedVersion: 0, publishedContent: {} },
  }, { upsert: true, runValidators: true });
}

export async function discardHeroDraft(adminId: string) {
  const { published } = await getHeroEditorData();
  await saveHeroDraft(published, adminId);
}

export async function publishHero(adminId: string, note = "") {
  await connectMongoDB();
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const content = await SiteContent.findOne({ key: "main" }).session(session);
      if (!content) throw new Error("Save a draft before publishing.");
      const draft = completeHero(content.draftContent.hero);
      if (draft.videoMediaId) {
        const media = await Media.findOne({ _id: draft.videoMediaId, assetType: "video", processingStatus: "ready", $or: [{ deliveryUrl: draft.video }, { "variants.url": draft.video }] }).session(session);
        if (!media) throw new Error("The video is not ready to publish.");
        const selectedVideoMatches = draft.rotation === 0 ? media.deliveryUrl === draft.video : media.variants?.some((variant) => variant.rotation === draft.rotation && variant.url === draft.video);
        const defaultPoster = draft.rotation === 0 ? media.posterUrl : media.variants?.find((variant) => variant.rotation === draft.rotation && variant.url === draft.video)?.poster;
        const matchingPoster = draft.posterFrame === 0 && draft.poster === defaultPoster || media.posters?.some((poster) => poster.rotation === draft.rotation && poster.offset === draft.posterFrame && poster.url === draft.poster);
        const previousHero = completeHero(content.publishedContent.hero);
        const legacyUnchanged = previousHero.video === draft.video && previousHero.poster === draft.poster;
        if ((!selectedVideoMatches || !matchingPoster) && !legacyUnchanged) throw new Error("The poster does not match the selected video.");
      } else if (draft.video !== DEFAULT_HERO.video) {
        throw new Error("The video must be a verified upload.");
      }
      const nextVersion = content.publishedVersion + 1;
      const nextSequence = await nextHistorySequence(content._id, content.historySequence ?? 0, content.publishedVersion, session);
      const previous = completeHero(content.publishedContent.hero);
      await ContentVersion.create([{ siteContentId: content._id, section: "hero", versionNumber: nextSequence, sectionVersion: content.publishedVersion, snapshot: { hero: previous }, createdBy: content.publishedBy ?? adminId, createdAt: content.publishedAt ?? new Date(), changeSummary: content.publishedSummary ?? (content.publishedAt ? "Previous published hero" : "Original website content"), changeNote: content.publishedNote }], { session });
      content.publishedContent = { ...content.publishedContent, hero: draft };
      content.publishedVersion = nextVersion;
      content.historySequence = nextSequence;
      content.publishedAt = new Date();
      content.publishedBy = new mongoose.Types.ObjectId(adminId);
      content.publishedSummary = describeHeroChanges(previous, draft).join(" · ").slice(0, 500) || "No content changes";
      content.publishedNote = note;
      content.updatedBy = new mongoose.Types.ObjectId(adminId);
      await content.save({ session });
    });
  } finally { await session.endSession(); }
}

export async function getHeroVersions() {
  await connectMongoDB();
  const content = await SiteContent.findOne({ key: "main" }).populate("publishedBy", "email").lean();
  if (!content) return [];
  const versions = await ContentVersion.find({ siteContentId: content._id, $or: [{ section: "hero" }, { section: { $exists: false }, "snapshot.hero": { $exists: true } }] }).sort({ versionNumber: -1 }).limit(50).populate("createdBy", "email").lean();
  const mediaIds = versions.map((version) => version.snapshot.hero?.videoMediaId).filter((id): id is string => !!id && mongoose.isValidObjectId(id));
  const media = await Media.find({ _id: { $in: mediaIds } }).select("duration deliveryFormat cloudinaryPublicId").lean();
  const historical = versions.map((version) => {
    const hero = completeHero(version.snapshot.hero);
    const asset = media.find((item) => item._id.toString() === hero.videoMediaId);
    return { id: version._id.toString(), version: version.sectionVersion ?? Math.max(0, version.versionNumber - 1), date: version.createdAt, hero, summary: version.changeSummary ?? "Earlier publication", note: version.changeNote ?? "", live: false, author: version.changeSummary === "Original website content" ? "Original website" : (version.createdBy as unknown as { email?: string })?.email ?? "Admin", media: { duration: asset?.duration, format: asset?.deliveryFormat ?? "mp4", name: asset?.cloudinaryPublicId?.split("/").pop() ?? "Original hero video" } };
  });
  for (let index = 0; index < historical.length - 1; index++) {
    if (["Previous published hero", "Earlier publication"].includes(historical[index].summary)) {
      historical[index].summary = describeHeroChanges(historical[index + 1].hero, historical[index].hero).join(" · ") || "No content changes";
    }
  }
  const hero = completeHero(content.publishedContent.hero);
  const liveAsset = hero.videoMediaId ? await Media.findById(hero.videoMediaId).select("duration deliveryFormat cloudinaryPublicId").lean() : null;
  const liveSummary = content.publishedSummary ?? (historical[0] ? describeHeroChanges(historical[0].hero, hero).join(" · ") : "Current published content");
  return [{ id: "live", version: content.publishedVersion, date: content.publishedAt ?? new Date(), hero, summary: liveSummary || "No content changes", note: content.publishedNote ?? "", live: true, author: (content.publishedBy as unknown as { email?: string })?.email ?? (content.publishedVersion ? "Unknown administrator" : "Original website"), media: { duration: liveAsset?.duration, format: liveAsset?.deliveryFormat ?? "mp4", name: liveAsset?.cloudinaryPublicId?.split("/").pop() ?? "Original hero video" } }, ...historical];
}

export async function restoreHeroVersion(id: string, adminId: string) {
  if (!mongoose.isValidObjectId(id)) throw new Error("Invalid version.");
  await connectMongoDB();
  const content = await SiteContent.findOne({ key: "main" }).select("_id").lean();
  const version = content && await ContentVersion.findOne({ _id: id, siteContentId: content._id, $or: [{ section: "hero" }, { section: { $exists: false }, "snapshot.hero": { $exists: true } }] }).lean();
  if (!version) throw new Error("Version not found.");
  const hero = completeHero(version.snapshot.hero);
  if (hero.videoMediaId && version.snapshot.hero?.rotation === undefined) {
    const media = await Media.findById(hero.videoMediaId).select("variants").lean();
    const variant = media?.variants?.find((item) => item.url === hero.video);
    if (variant && (variant.rotation === 90 || variant.rotation === 180 || variant.rotation === 270)) hero.rotation = variant.rotation;
  }
  await saveHeroDraft(hero, adminId);
}

export async function deleteHeroVersion(id: string) {
  if (!mongoose.isValidObjectId(id)) throw new Error("Invalid version.");
  await connectMongoDB();
  const content = await SiteContent.findOne({ key: "main" }).select("_id").lean();
  if (!content) throw new Error("Version not found.");
  const filter = { _id: id, siteContentId: content._id, $or: [{ section: "hero" as const }, { section: { $exists: false }, "snapshot.hero": { $exists: true } }] };
  const version = await ContentVersion.findOne(filter).lean();
  if (!version) throw new Error("Version not found.");
  if (!version.section && Object.keys(version.snapshot).some((key) => key !== "hero")) throw new Error("This older version also contains other sections and cannot be deleted.");
  const result = await ContentVersion.deleteOne(filter);
  if (!result.deletedCount) throw new Error("Version not found.");
}
