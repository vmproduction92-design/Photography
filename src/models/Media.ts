import "server-only";
import mongoose, { Schema, type Model } from "mongoose";
import type { MediaData } from "../types/database";

const mediaSchema = new Schema<MediaData>({
  cloudinaryPublicId: { type: String, required: true, trim: true, maxlength: 1024 },
  secureUrl: { type: String, required: true, trim: true, match: /^https:\/\//, maxlength: 2048 },
  assetType: { type: String, enum: ["image", "video"], required: true },
  originalFormat: { type: String, trim: true, lowercase: true, maxlength: 30 },
  deliveryFormat: { type: String, trim: true, lowercase: true, maxlength: 30 },
  videoCodec: { type: String, trim: true, lowercase: true, maxlength: 30 },
  variants: { type: [{ rotation: { type: Number, enum: [90, 180, 270], required: true }, url: { type: String, required: true }, poster: { type: String, required: true }, _id: false }], default: [] },
  posters: { type: [{ rotation: { type: Number, enum: [0, 90, 180, 270], required: true }, offset: { type: Number, min: 0, max: 120, required: true }, url: { type: String, required: true }, _id: false }], default: [] },
  deliveryUrl: { type: String, trim: true, match: /^https:\/\//, maxlength: 2048 },
  posterUrl: { type: String, trim: true, match: /^https:\/\//, maxlength: 2048 },
  width: { type: Number, min: 1 },
  height: { type: Number, min: 1 },
  fileSize: { type: Number, min: 0 },
  duration: { type: Number, min: 0 },
  folder: { type: String, trim: true, maxlength: 1024 },
  altText: { type: String, trim: true, maxlength: 200 },
  processingStatus: { type: String, enum: ["pending", "processing", "ready", "failed"], default: "pending", required: true },
  uploadedBy: { type: Schema.Types.ObjectId, ref: "Admin", required: true },
}, { timestamps: true, bufferCommands: false });

mediaSchema.index({ cloudinaryPublicId: 1, assetType: 1 }, { unique: true });

if (process.env.NODE_ENV === "development" && mongoose.models.Media &&
    ["variants", "posters"].some((path) => !mongoose.models.Media.schema.path(path))) {
  mongoose.deleteModel("Media");
}

export const Media = (mongoose.models.Media as Model<MediaData> | undefined)
  ?? mongoose.model<MediaData>("Media", mediaSchema);
