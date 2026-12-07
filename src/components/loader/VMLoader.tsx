"use client";

import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { useLogoSvg } from "./LogoProvider";
import "./vm-loader.css";

type VMLoaderProps = { isLoading: boolean; variant?: "overlay" | "inline"; onExited?: () => void };

export function VMLoader({ isLoading, variant = "overlay", onExited }: VMLoaderProps) {
  const svg = useLogoSvg();
  const containerRef = useRef<HTMLSpanElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const onExitedRef = useRef(onExited);
  const previousOverflow = useRef<string | null>(null);
  const ringTweenRef = useRef<gsap.core.Tween | null>(null);
  const animateLogo = variant === "overlay" || isLoading;
  useLayoutEffect(() => { onExitedRef.current = onExited; }, [onExited]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || !animateLogo) return;
    const ring = container.querySelector<SVGGElement>("#camera-ring");
    const bounds = ring?.querySelector<SVGGraphicsElement>("[data-aperture-bounds]")?.getBBox();
    if (!ring || !bounds) return;
    const origin = `${bounds.x + bounds.width / 2} ${bounds.y + bounds.height / 2}`;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      ringTweenRef.current = gsap.to(ring, { rotation: 360, duration: 3, repeat: -1, ease: "none", svgOrigin: origin });
    });
    return () => { media.revert(); ringTweenRef.current = null; };
  }, [animateLogo, svg]);

  useLayoutEffect(() => {
    if (variant !== "overlay") return;
    const overlay = overlayRef.current;
    if (!overlay) return;
    if (isLoading) {
      if (previousOverflow.current === null) previousOverflow.current = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
      ringTweenRef.current?.play();
      gsap.set(overlay, { display: "flex", autoAlpha: 1 });
      return;
    }
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fade = gsap.to(overlay, { autoAlpha: 0, duration: reducedMotion ? 0 : 0.35, ease: "power2.out", onComplete: () => {
      gsap.set(overlay, { display: "none" });
      ringTweenRef.current?.pause();
      if (previousOverflow.current !== null) { document.documentElement.style.overflow = previousOverflow.current; previousOverflow.current = null; }
      onExitedRef.current?.();
    } });
    return () => { fade.kill(); };
  }, [isLoading, variant]);

  useLayoutEffect(() => () => {
    if (previousOverflow.current !== null) { document.documentElement.style.overflow = previousOverflow.current; previousOverflow.current = null; }
  }, []);

  const logo = <span ref={containerRef} className="vm-loader__logo" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
  if (variant === "inline") return isLoading ? logo : null;
  return <div ref={overlayRef} className="vm-loader" role="status" aria-label="Loading website" aria-hidden={!isLoading}>{logo}</div>;
}
