import "server-only";
import mongoose, { Schema, type Model } from "mongoose";
import type { AdminData } from "../types/database";

const adminSchema = new Schema<AdminData>({
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  passwordHash: { type: String, required: true, select: false, match: /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/ },
  role: { type: String, enum: ["admin"], default: "admin", required: true },
  isActive: { type: Boolean, default: true, required: true },
  lastLoginAt: { type: Date },
}, { timestamps: true, bufferCommands: false });

adminSchema.index({ email: 1 }, { unique: true });

export const Admin = (mongoose.models.Admin as Model<AdminData> | undefined)
  ?? mongoose.model<AdminData>("Admin", adminSchema);
