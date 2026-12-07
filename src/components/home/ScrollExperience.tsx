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
    window.addEventListener("hero-editor-open", pauseScroll);
    window.addEventListener("hero-editor-close", resumeScroll);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    const context = gsap.context(() => {
      gsap.from(".work-card", { y: 90, opacity: 0, duration: 1, stagger: 0.13, ease: "power3.out", scrollTrigger: { trigger: ".project-gallery", start: "top 75%" } });
      let featureReady = false;
      let featureEnd = 1;
      let featureScrollRatio = 1;
      let featureReadyProgress = 1;
      const featureElement = document.querySelector(".feature-zoom");
      featureElement?.setAttribute("data-feature-ready", "false");
      const reportFeature = (ready: boolean) => { if (ready !== featureReady) { featureReady = ready; featureElement?.setAttribute("data-feature-ready", String(ready)); window.dispatchEvent(new CustomEvent("featured-story-ready", { detail: ready })); } };
      const zoomTimeline = gsap.timeline({ scrollTrigger: { trigger: ".feature-zoom", start: "top top", end: () => `+=${window.innerHeight * 2.2 * featureScrollRatio}`, scrub: 0.8, pin: true, anticipatePin: 1, refreshPriority: 1, onUpdate: (trigger) => { if (trigger.progress < featureReadyProgress) reportFeature(false); }, onRefresh: (trigger) => { if (trigger.progress < featureReadyProgress) reportFeature(false); } } });
      zoomTimeline.to(".feature-zoom__stage", { width: "100vw", height: "100svh", left: "0vw", top: "0vh", ease: "none" }, 0).to(".feature-zoom__image", { scale: 1.12, ease: "none" }, 0).to(".feature-zoom__shade", { opacity: 0.64, ease: "none" }, 0.46).fromTo(".feature-zoom__content", { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: 0.36 }, 0.58).fromTo(".feature-zoom__counter", { opacity: 0 }, { opacity: 1, duration: 0.22 }, 0.7);
      featureEnd = zoomTimeline.duration();
      zoomTimeline.to({}, { duration: 0.25, ease: "none" });
      featureScrollRatio = zoomTimeline.duration() / featureEnd;
      featureReadyProgress = featureEnd / zoomTimeline.duration();
      const featureImage = document.querySelector<HTMLImageElement>(".feature-zoom__image img");
      zoomTimeline.eventCallback("onUpdate", () => {
        if (featureImage && zoomTimeline.progress() >= 0.35) {
          featureImage.sizes = "100vw";
        }
        reportFeature(zoomTimeline.time() >= featureEnd && (zoomTimeline.scrollTrigger?.progress ?? 0) >= featureReadyProgress);
      });
      gsap.utils.toArray<HTMLElement>(".reveal-on-scroll").forEach((element) => gsap.from(element, { y: 48, opacity: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: element, start: "top 85%" } }));
    });
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    return () => { window.removeEventListener("service-detail-open", pauseScroll); window.removeEventListener("service-detail-close", resumeScroll); window.removeEventListener("hero-editor-open", pauseScroll); window.removeEventListener("hero-editor-close", resumeScroll); context.revert(); lenis.destroy(); gsap.ticker.remove(update); };
  }, []);
  return <>{children}</>;
}
