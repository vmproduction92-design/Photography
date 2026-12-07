import type { HeroContent } from "@/validators/hero.schema";

export function describeHeroChanges(previous: HeroContent, next: HeroContent): string[] {
  const changes: string[] = [];
  if (previous.videoMediaId !== next.videoMediaId || (!next.videoMediaId && previous.video !== next.video)) changes.push("Background video replaced");
  if (previous.rotation !== next.rotation) changes.push("Video rotation changed");
  if (previous.poster !== next.poster) changes.push("Video poster changed");
  const labels = { eyebrow: "Small heading", heading: "Main heading", emphasizedHeading: "Emphasized heading", description: "Description" } as const;
  for (const name of Object.keys(labels) as Array<keyof typeof labels>) {
    const label = labels[name];
    if (previous[name] !== next[name]) changes.push(`${label} updated`);
    const before = previous.textStyles[name], after = next.textStyles[name];
    if (before.visible !== after.visible) changes.push(`${label} ${after.visible ? "shown" : "hidden"}`);
    if (before.size !== after.size) changes.push(`${label} font size changed`);
    if (before.bold !== after.bold) changes.push(`${label} bold ${after.bold ? "enabled" : "disabled"}`);
    if (before.italic !== after.italic) changes.push(`${label} italic ${after.italic ? "enabled" : "disabled"}`);
  }
  if (previous.ctaLabel !== next.ctaLabel) changes.push("CTA label updated");
  if (previous.ctaUrl !== next.ctaUrl) changes.push("CTA destination updated");
  return changes;
}
