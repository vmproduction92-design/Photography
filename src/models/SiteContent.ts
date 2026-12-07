import "server-only";
import mongoose, { Schema, type Model } from "mongoose";
import type { SiteContentDocument } from "../types/database";
import { siteContentSchema, SITE_CONTENT_SCHEMA_REVISION } from "../validators/siteContent";

const contentField = {
  type: Schema.Types.Mixed,
  default: () => ({}),
  required: true,
  validate: { validator: (value: unknown) => siteContentSchema.safeParse(value).success, message: "Invalid site content." },
};

const siteContentSchemaDefinition = new Schema<SiteContentDocument>({
  key: { type: String, enum: ["main"], default: "main", required: true },
  draftContent: contentField,
  publishedContent: contentField,
  draftUpdatedAt: { type: Date },
  publishedAt: { type: Date },
  publishedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
  publishedSummary: { type: String, maxlength: 500 },
  publishedNote: { type: String, maxlength: 300 },
  publishedVersion: { type: Number, min: 0, default: 0, required: true, validate: Number.isInteger },
  historySequence: { type: Number, min: 0, default: 0, validate: Number.isInteger },
  sectionState: { type: Schema.Types.Mixed, default: () => ({}) },
  updatedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
}, { bufferCommands: false, minimize: false });

siteContentSchemaDefinition.index({ key: 1 }, { unique: true });

type VersionedSchema = typeof siteContentSchemaDefinition & { contentSchemaRevision?: string };
(siteContentSchemaDefinition as VersionedSchema).contentSchemaRevision = SITE_CONTENT_SCHEMA_REVISION;

if (process.env.NODE_ENV === "development" && mongoose.models.SiteContent &&
    ((mongoose.models.SiteContent.schema as VersionedSchema).contentSchemaRevision !== SITE_CONTENT_SCHEMA_REVISION ||
    ["publishedBy", "publishedSummary", "publishedNote", "historySequence", "sectionState"].some((path) => !mongoose.models.SiteContent.schema.path(path)))) {
  mongoose.deleteModel("SiteContent");
}

export const SiteContent = (mongoose.models.SiteContent as Model<SiteContentDocument> | undefined)
  ?? mongoose.model<SiteContentDocument>("SiteContent", siteContentSchemaDefinition);
