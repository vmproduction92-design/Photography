"use client";
import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";
import { useAdminMode } from "@/components/admin/AdminModeProvider";
import { FEATURED_TEXT_STYLES, type FeaturedStory } from "@/validators/featuredStory";
import type { HeroTextName } from "@/validators/hero.schema";

export function FeaturedStorySection({ published }: { published: FeaturedStory }) {
  const [live, setLive] = useState(published), [shown, setShown] = useState(published);
  const [preview, setPreview] = useState(false), [ready, setReady] = useState(false), [loadedImage, setLoadedImage] = useState("");
  const { isEditing } = useAdminMode();
  useEffect(() => {
    const display = (event: Event) => setShown((event as CustomEvent<FeaturedStory>).detail);
    const update = (event: Event) => setLive((event as CustomEvent<FeaturedStory>).detail);
    const mode = (event: Event) => setPreview((event as CustomEvent<boolean>).detail);
    const progress = (event: Event) => setReady((event as CustomEvent<boolean>).detail);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const frame = requestAnimationFrame(() => { if (reduced.matches || document.querySelector(".feature-zoom")?.getAttribute("data-feature-ready") === "true") setReady(true); });
    window.addEventListener("featured-story-preview", display); window.addEventListener("featured-story-published", update); window.addEventListener("featured-story-preview-mode", mode); window.addEventListener("featured-story-ready", progress);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("featured-story-preview", display); window.removeEventListener("featured-story-published", update); window.removeEventListener("featured-story-preview-mode", mode); window.removeEventListener("featured-story-ready", progress); };
  }, []);
  const story = isEditing ? shown : live;
  const style = (name: HeroTextName): CSSProperties | undefined => {
    const value = story.textStyles[name]; if (JSON.stringify(value) === JSON.stringify(FEATURED_TEXT_STYLES[name])) return undefined;
    const heading = name === "heading" || name === "emphasizedHeading";
    return { fontFamily: "var(--font-gotham), sans-serif", fontSize: heading ? `clamp(36px, 6.5vw, ${value.size}px)` : `clamp(9px, 1vw, ${value.size}px)`, fontWeight: value.bold ? 700 : heading ? 300 : 400, fontStyle: value.italic ? "italic" : "normal" };
  };
  return <section className="feature-zoom" aria-label="Featured photography story"><div className="feature-zoom__stage"><div className="feature-zoom__image"><Image key={story.image} src={story.image} alt={story.imageAlt} fill unoptimized={story.image.startsWith("https://")} sizes="(max-width: 700px) 80vw, 46vw" onLoad={() => setLoadedImage(story.image)} /></div><div className="feature-zoom__shade" /></div><div className="feature-zoom__content">{story.textStyles.eyebrow.visible && <p className="eyebrow" style={style("eyebrow")}>{story.eyebrow}</p>}<h2>{story.textStyles.heading.visible && <span style={{ ...style("heading"), whiteSpace: "pre-line" }}>{story.heading}</span>}{story.textStyles.heading.visible && story.textStyles.emphasizedHeading.visible && <>{" "}</>}{story.textStyles.emphasizedHeading.visible && <em style={style("emphasizedHeading")}>{story.emphasizedHeading}</em>}</h2>{story.textStyles.description.visible && <p style={style("description")}>{story.description}</p>}<a href={story.ctaUrl}>{story.ctaLabel} <span>↗</span></a></div><p className="feature-zoom__counter">{story.counter}</p>{isEditing && !preview && ready && loadedImage === story.image && <button type="button" className="featured-story-edit" onClick={() => window.dispatchEvent(new Event("featured-story-edit"))}>Edit Featured Story</button>}</section>;
}
