import { z } from "zod";
import { heroSchema } from "./hero.schema";
import { featuredStorySchema } from "./featuredStory";

const shortText = z.string().trim().max(200);
const paragraph = z.string().trim().max(3000);
const mediaPath = z.string().trim().max(2048);

const galleryImageSchema = z.object({
  image: mediaPath,
  alt: shortText,
});

export const selectedProjectSchema = z.object({
  title: shortText.min(1),
  category: shortText,
  caption: paragraph,
  image: mediaPath.min(1),
  alt: shortText.min(1),
  shape: z.enum(["portrait", "landscape", "square"]),
  mediaType: z.enum(["image", "video"]).optional(),
  mediaId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  poster: mediaPath.optional(),
  featured: z.boolean().optional(),
});

export const selectedProjectsSchema = z.array(selectedProjectSchema).max(100);
export type SelectedProject = z.infer<typeof selectedProjectSchema>;

const serviceSchema = z.object({
  id: shortText,
  number: shortText,
  title: shortText,
  label: shortText,
  description: paragraph,
  heading: shortText,
  story: paragraph,
  image: mediaPath,
  imageAlt: shortText,
  gallery: z.array(galleryImageSchema).max(200),
});

const contentSectionSchema = z.object({
  eyebrow: shortText.optional(),
  heading: shortText.optional(),
  description: paragraph.optional(),
});

export const siteContentSchema = z.object({
  branding: z.object({ logo: mediaPath.optional(), favicon: mediaPath.optional() }).optional(),
  hero: heroSchema.partial().optional(),
  featuredStory: featuredStorySchema.optional(),
  selectedProjects: selectedProjectsSchema.optional(),
  galleryInterludes: z.record(z.string(), contentSectionSchema).optional(),
  services: z.array(serviceSchema).max(100).optional(),
  about: contentSectionSchema.extend({ image: mediaPath.optional(), biography: paragraph.optional() }).optional(),
  films: contentSectionSchema.extend({ videos: z.array(mediaPath).max(50).optional(), poster: mediaPath.optional() }).optional(),
  contact: contentSectionSchema.extend({ phone: shortText.optional(), whatsapp: shortText.optional(), email: z.union([z.email(), z.literal("")]).optional(), location: shortText.optional(), socialLinks: z.record(z.string(), mediaPath).optional() }).optional(),
  footer: contentSectionSchema.extend({ copyright: shortText.optional() }).optional(),
}).strict();

// Increment this revision when an existing section's schema changes.
export const SITE_CONTENT_SCHEMA_REVISION = `1:${Object.keys(siteContentSchema.shape).sort().join(",")}`;

export type SiteContentData = z.infer<typeof siteContentSchema>;
