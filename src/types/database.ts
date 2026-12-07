import type { Types } from "mongoose";
import type { SiteContentData } from "../validators/siteContent";

export interface AdminData {
  email: string;
  passwordHash: string;
  role: "admin";
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface MediaData {
  cloudinaryPublicId: string;
  secureUrl: string;
  assetType: "image" | "video";
  originalFormat?: string;
  deliveryFormat?: string;
  videoCodec?: string;
  variants?: Array<{ rotation: number; url: string; poster: string }>;
  posters?: Array<{ rotation: number; offset: number; url: string }>;
  deliveryUrl?: string;
  posterUrl?: string;
  width?: number;
  height?: number;
  fileSize?: number;
  duration?: number;
  folder?: string;
  altText?: string;
  processingStatus: "pending" | "processing" | "ready" | "failed";
  uploadedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface SiteContentDocument {
  key: "main";
  draftContent: SiteContentData;
  publishedContent: SiteContentData;
  draftUpdatedAt?: Date;
  publishedAt?: Date;
  publishedBy?: Types.ObjectId;
  publishedSummary?: string;
  publishedNote?: string;
  publishedVersion: number;
  historySequence?: number;
  sectionState?: { hero?: { draftSavedAt?: Date }; selectedWork?: { version?: number; draftSavedAt?: Date; publishedAt?: Date; publishedBy?: Types.ObjectId; summary?: string }; featuredStory?: { version?: number; draftSavedAt?: Date; publishedAt?: Date; publishedBy?: Types.ObjectId; summary?: string } };
  updatedBy?: Types.ObjectId;
}

export interface ContentVersionData {
  siteContentId: Types.ObjectId;
  section?: "hero" | "selectedWork" | "featuredStory" | "services" | "about" | "films" | "contact" | "footer" | "branding";
  versionNumber: number;
  sectionVersion?: number;
  snapshot: SiteContentData;
  createdBy: Types.ObjectId;
  changeSummary?: string;
  changeNote?: string;
  createdAt: Date;
}
