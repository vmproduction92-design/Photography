import { z } from "zod";
import { heroSchema, DEFAULT_TEXT_STYLES } from "./hero.schema";

export const FEATURED_TEXT_STYLES = {
  ...DEFAULT_TEXT_STYLES,
  heading: { ...DEFAULT_TEXT_STYLES.heading, size: 100 },
  emphasizedHeading: { ...DEFAULT_TEXT_STYLES.emphasizedHeading, size: 100 },
  description: { ...DEFAULT_TEXT_STYLES.description, size: 14 },
} as const;

export const featuredStorySchema = heroSchema.omit({ video: true, poster: true, videoMediaId: true, rotation: true, posterFrame: true }).extend({
  image: z.string().trim().min(1).max(2048),
  imageAlt: z.string().trim().min(1).max(200),
  imageMediaId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  counter: z.string().trim().max(100),
});
export type FeaturedStory = z.infer<typeof featuredStorySchema>;
export const DEFAULT_FEATURED_STORY: FeaturedStory = {
  eyebrow: "Wedding photography", heading: "Every beginning deserves\nto be", emphasizedHeading: "remembered.",
  description: "From quiet ceremonies to exuberant celebrations, we document the gestures, details and people that make your wedding unmistakably yours.",
  ctaLabel: "Explore wedding stories", ctaUrl: "#contact", counter: "06 / A new beginning",
  image: "/media/wedding/55d86c64e6d1278d7e7d73faa0d82294.jpg", imageAlt: "Wedding couple during their celebration",
  textStyles: FEATURED_TEXT_STYLES,
};

export function describeFeaturedChanges(before: FeaturedStory, after: FeaturedStory) {
  const fields: Array<[keyof FeaturedStory, string]> = [["image", "Photograph replaced"], ["imageAlt", "Image description updated"], ["eyebrow", "Category updated"], ["heading", "Heading updated"], ["emphasizedHeading", "Emphasized heading updated"], ["description", "Description updated"], ["ctaLabel", "Button text updated"], ["ctaUrl", "Button destination updated"], ["counter", "Project label updated"], ["textStyles", "Typography updated"]];
  return fields.filter(([key]) => JSON.stringify(before[key]) !== JSON.stringify(after[key])).map(([, label]) => label);
}
