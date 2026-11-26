"use client";

import { useLayoutEffect, type ReactNode } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function ScrollExperience({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    const update = (time: number) => lenis.raf(time * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    const pauseScroll = () => lenis.stop();
    const resumeScroll = () => lenis.start();
    window.addEventListener("service-detail-open", pauseScroll);
    window.addEventListener("service-detail-close", resumeScroll);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    const context = gsap.context(() => {
      gsap.to(".curve-path", {
        attr: { d: "M0,0 C300,170 1090,170 1440,0 L1440,1000 L0,1000 Z" },
        ease: "none",
        scrollTrigger: { trigger: ".hero", start: "25% top", end: "bottom top", scrub: true },
      });
      gsap.to(".hero-content", { yPercent: -18, opacity: 0.15, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
      gsap.from(".work-card", { y: 90, opacity: 0, duration: 1, stagger: 0.13, ease: "power3.out", scrollTrigger: { trigger: ".project-gallery", start: "top 75%" } });
      const zoomTimeline = gsap.timeline({ scrollTrigger: { trigger: ".feature-zoom", start: "top top", end: "+=220%", scrub: 0.8, pin: true, anticipatePin: 1, refreshPriority: 1 } });
      zoomTimeline.to(".feature-zoom__stage", { width: "100vw", height: "100svh", left: "0vw", top: "0vh", ease: "none" }, 0).to(".feature-zoom__image", { scale: 1.12, ease: "none" }, 0).to(".feature-zoom__shade", { opacity: 0.64, ease: "none" }, 0.46).fromTo(".feature-zoom__content", { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: 0.36 }, 0.58).fromTo(".feature-zoom__counter", { opacity: 0 }, { opacity: 1, duration: 0.22 }, 0.7);
      gsap.utils.toArray<HTMLElement>(".reveal-on-scroll").forEach((element) => gsap.from(element, { y: 48, opacity: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: element, start: "top 85%" } }));
    });
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    return () => { window.removeEventListener("service-detail-open", pauseScroll); window.removeEventListener("service-detail-close", resumeScroll); context.revert(); lenis.destroy(); gsap.ticker.remove(update); };
  }, []);
  return <>{children}</>;
}
