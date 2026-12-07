import { z } from "zod";

const safeLink = z.string().trim().max(2048).refine((value) => {
  if (value.startsWith("#")) return /^#[a-zA-Z][\w-]*$/.test(value);
  if (value.startsWith("/") && !value.startsWith("//")) return !/[\\\s]/.test(value);
  try { return ["https:", "mailto:"].includes(new URL(value).protocol); } catch { return false; }
}, "Use a section link, a site path, or an HTTPS URL.");

const mediaUrl = z.string().max(2048).refine((value) => value.startsWith("/media/") || /^https:\/\/res\.cloudinary\.com\//.test(value), "Invalid media URL.");

export const heroTextNames = ["eyebrow", "heading", "emphasizedHeading", "description"] as const;
export type HeroTextName = typeof heroTextNames[number];
const textStyleSchema = z.object({ visible: z.boolean(), size: z.number().int().min(9).max(180), bold: z.boolean(), italic: z.boolean(), fontFamily: z.literal("gotham") });
export const DEFAULT_TEXT_STYLES = {
  eyebrow: { visible: true, size: 10, bold: false, italic: false, fontFamily: "gotham" },
  heading: { visible: true, size: 155, bold: false, italic: false, fontFamily: "gotham" },
  emphasizedHeading: { visible: true, size: 155, bold: false, italic: true, fontFamily: "gotham" },
  description: { visible: true, size: 12, bold: false, italic: false, fontFamily: "gotham" },
} as const;
const textStylesSchema = z.object({ eyebrow: textStyleSchema, heading: textStyleSchema, emphasizedHeading: textStyleSchema, description: textStyleSchema });

export const heroSchema = z.object({
  eyebrow: z.string().trim().max(80),
  heading: z.string().trim().max(80),
  emphasizedHeading: z.string().trim().max(80),
  description: z.string().trim().max(300),
  ctaLabel: z.string().trim().min(1).max(40),
  ctaUrl: safeLink,
  video: mediaUrl,
  poster: mediaUrl,
  videoMediaId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).default(0),
  posterFrame: z.number().min(0).max(120).default(0),
  textStyles: textStylesSchema.default(DEFAULT_TEXT_STYLES),
}).strict();

export type HeroContent = z.infer<typeof heroSchema>;

export const DEFAULT_HERO: HeroContent = {
  eyebrow: "Meraj Visuals · India",
  heading: "Hold on to",
  emphasizedHeading: "the feeling.",
  description: "Contemporary wedding photography for the moments that stay with you long after the day.",
  ctaLabel: "Explore work",
  ctaUrl: "#work",
  video: "/media/hero2.mp4",
  poster: "/media/wedding/e1888a34369e177eed3672a60777ea06.jpg",
  rotation: 0,
  posterFrame: 0,
  textStyles: DEFAULT_TEXT_STYLES,
};
