import "server-only";
import mongoose, { Schema, type Model } from "mongoose";
import type { ContentVersionData } from "../types/database";
import { siteContentSchema, SITE_CONTENT_SCHEMA_REVISION } from "../validators/siteContent";

const contentVersionSchema = new Schema<ContentVersionData>({
  siteContentId: { type: Schema.Types.ObjectId, ref: "SiteContent", required: true, immutable: true },
  section: { type: String, enum: ["hero", "selectedWork", "featuredStory", "services", "about", "films", "contact", "footer", "branding"], immutable: true },
  versionNumber: { type: Number, min: 1, required: true, immutable: true, validate: Number.isInteger },
  sectionVersion: { type: Number, min: 0, immutable: true, validate: Number.isInteger },
  snapshot: { type: Schema.Types.Mixed, required: true, immutable: true, validate: { validator: (value: unknown) => siteContentSchema.safeParse(value).success, message: "Invalid published snapshot." } },
  createdBy: { type: Schema.Types.ObjectId, ref: "Admin", required: true, immutable: true },
  changeSummary: { type: String, trim: true, maxlength: 500, immutable: true },
  changeNote: { type: String, trim: true, maxlength: 300, immutable: true },
}, { timestamps: { createdAt: true, updatedAt: false }, bufferCommands: false, minimize: false });

contentVersionSchema.index({ siteContentId: 1, versionNumber: 1 }, { unique: true });
type VersionedSchema = typeof contentVersionSchema & { contentSchemaRevision?: string };
(contentVersionSchema as VersionedSchema).contentSchemaRevision = SITE_CONTENT_SCHEMA_REVISION;

contentVersionSchema.pre("save", function () {
  if (!this.isNew) throw new Error("Published content versions cannot be modified.");
});

contentVersionSchema.pre(["updateOne", "updateMany", "findOneAndUpdate", "replaceOne", "findOneAndReplace"], function () {
  throw new Error("Published content versions cannot be modified.");
});

if (process.env.NODE_ENV === "development" && mongoose.models.ContentVersion &&
    ((mongoose.models.ContentVersion.schema as VersionedSchema).contentSchemaRevision !== SITE_CONTENT_SCHEMA_REVISION || ["section", "changeNote", "sectionVersion"].some((path) => !mongoose.models.ContentVersion.schema.path(path)) || !((mongoose.models.ContentVersion.schema.path("section").options.enum as string[] | undefined) ?? []).includes("featuredStory"))) {
  mongoose.deleteModel("ContentVersion");
}

export const ContentVersion = (mongoose.models.ContentVersion as Model<ContentVersionData> | undefined)
  ?? mongoose.model<ContentVersionData>("ContentVersion", contentVersionSchema);
