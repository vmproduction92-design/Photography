"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DEFAULT_HERO, DEFAULT_TEXT_STYLES, type HeroContent, type HeroTextName } from "@/validators/hero.schema";
import { HeroEditor } from "@/components/admin/HeroEditor";
import { useAdminMode } from "@/components/admin/AdminModeProvider";
import { LoadingSpinner } from "@/components/admin/LoadingSpinner";

export function HeroSection({ published = DEFAULT_HERO }: { published?: HeroContent }) {
  const [publishedHero, setPublishedHero] = useState(published);
  const [draftHero, setDraftHero] = useState(published);
  const [preview, setPreview] = useState(false);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [videoRetry, setVideoRetry] = useState(0);
  const { isEditing } = useAdminMode();
  const heroRef = useRef<HTMLElement>(null);
  const shown = isEditing ? (preview ? draftHero : { ...draftHero, video: publishedHero.video, poster: publishedHero.poster }) : publishedHero;
  const textStyle = (name: HeroTextName): CSSProperties | undefined => {
    const style = shown.textStyles[name];
    if (JSON.stringify(style) === JSON.stringify(DEFAULT_TEXT_STYLES[name])) return undefined;
    const heading = name === "heading" || name === "emphasizedHeading";
    return { fontFamily: "var(--font-gotham), sans-serif", fontSize: heading ? `clamp(36px, 10vw, ${style.size}px)` : `clamp(9px, 1vw, ${style.size}px)`, fontWeight: style.bold ? 700 : heading ? 300 : 400, fontStyle: style.italic ? "italic" : "normal" };
  };
  useLayoutEffect(() => {
    if (!heroRef.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const hero = heroRef.current;
    const context = gsap.context(() => {
      const curve = document.querySelector(".curve-path");
      if (curve) gsap.to(curve, { attr: { d: "M0,0 C300,170 1090,170 1440,0 L1440,1000 L0,1000 Z" }, ease: "none", scrollTrigger: { trigger: hero, start: "25% top", end: "bottom top", scrub: true } });
      gsap.to(".hero-content", { yPercent: -18, opacity: 0.15, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
    }, hero);
    ScrollTrigger.refresh();
    return () => context.revert();
  }, []);

  return <>
    <section ref={heroRef} className="hero" aria-label="Meraj Visuals introduction">
      <video key={`${shown.video}-${videoRetry}`} className="hero-media" autoPlay muted loop playsInline poster={shown.poster} onLoadStart={() => { setVideoLoading(true); setVideoError(false); }} onWaiting={() => setVideoLoading(true)} onCanPlay={() => setVideoLoading(false)} onError={() => { setVideoLoading(false); setVideoError(true); }}><source src={shown.video} type="video/mp4" /></video>
      <div className="hero-overlay" />
      {isEditing && preview && (videoLoading || videoError) && <div className="hero-preview-loading">{videoError ? <><span>Unable to load this video.</span> <button onClick={() => setVideoRetry((value) => value + 1)}>Retry</button></> : <LoadingSpinner compact label="Loading video…" />}</div>}
      <div className="hero-content">{shown.textStyles.eyebrow.visible && <p className="eyebrow" style={textStyle("eyebrow")}>{shown.eyebrow}</p>}
        {(shown.textStyles.heading.visible || shown.textStyles.emphasizedHeading.visible) && <h1>{shown.textStyles.heading.visible && <span style={textStyle("heading")}>{shown.heading}</span>}{shown.textStyles.heading.visible && shown.textStyles.emphasizedHeading.visible && <br />}{shown.textStyles.emphasizedHeading.visible && <em style={textStyle("emphasizedHeading")}>{shown.emphasizedHeading}</em>}</h1>}
        <div className="hero-intro">{shown.textStyles.description.visible && <p style={textStyle("description")}>{shown.description}</p>}<a href={shown.ctaUrl} onClick={isEditing && !preview ? (event) => event.preventDefault() : undefined}>{shown.ctaLabel} <span>↓</span></a></div>
        {isEditing && !preview && <button className="hero-edit-indicator hero-edit-indicator--text" onClick={() => window.dispatchEvent(new CustomEvent("hero-editor-select", { detail: "text" }))}>Edit Hero</button>}
      </div>
      {isEditing && !preview && <button className="hero-edit-indicator hero-edit-indicator--media" onClick={() => window.dispatchEvent(new CustomEvent("hero-editor-select", { detail: "media" }))}>Edit media</button>}
      <p className="hero-side-note">Wedding · Portrait · Celebration</p>
    </section>
    {isEditing && <HeroEditor published={publishedHero} onChange={setDraftHero} onPublishedChange={setPublishedHero} onPreviewChange={setPreview} />}
  </>;
}
