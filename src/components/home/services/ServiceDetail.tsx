"use client";

import Image from "next/image";
import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BookingForm } from "../BookingForm";
import type { ServiceDetail as ServiceData } from "./serviceDetails";

type Props = { service: ServiceData; origin: HTMLButtonElement; onClose: () => void };

export function ServiceDetail({ service, origin, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const heroImageRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const cloneRef = useRef<HTMLImageElement | null>(null);
  const openingRef = useRef<gsap.core.Timeline | null>(null);
  const closingRef = useRef(false);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const hero = heroImageRef.current;
    const source = origin.querySelector<HTMLImageElement>("img");
    if (!dialog || !hero || !source) return;

    const previousOverflow = document.body.style.overflow;
    const sourceVisibility = source.style.visibility;
    const bounds = source.getBoundingClientRect();
    const clone = document.createElement("img");
    clone.src = source.currentSrc || source.src;
    clone.alt = "";
    clone.setAttribute("aria-hidden", "true");
    Object.assign(clone.style, { position: "fixed", zIndex: "999", objectFit: "cover", objectPosition: getComputedStyle(source).objectPosition, margin: "0", pointerEvents: "none", willChange: "left, top, width, height" });
    document.body.appendChild(clone);
    cloneRef.current = clone;
    source.style.visibility = "hidden";
    hero.style.visibility = "hidden";
    document.body.style.overflow = "hidden";
    window.dispatchEvent(new Event("service-detail-open"));
    gsap.set(clone, { left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height });
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const heroSection = dialog.querySelector<HTMLElement>(".service-detail__hero");
    const shade = dialog.querySelector<HTMLElement>(".service-detail__shade");
    const heroPhoto = hero.querySelector<HTMLImageElement>("img");
    let active = true;
    gsap.set(dialog, { backgroundColor: "transparent" });
    gsap.set(heroSection, { backgroundColor: "transparent" });
    gsap.set([shade, closeRef.current, ...dialog.querySelectorAll("[data-hero-reveal]")], { autoAlpha: 0 });
    const animation = gsap.timeline();
    openingRef.current = animation;
    animation.to(clone, { left: 0, top: 0, width: "100vw", height: "100svh", duration: reducedMotion ? 0 : 0.85, ease: "power2.inOut" })
      .call(() => {
        if (!active || closingRef.current) return;
        const revealPhoto = () => {
          if (!active || closingRef.current) return;
          gsap.set(dialog, { clearProps: "backgroundColor" });
          gsap.set(heroSection, { clearProps: "backgroundColor" });
          hero.style.visibility = "visible";
          clone.style.visibility = "hidden";
        };
        if (heroPhoto?.complete && heroPhoto.naturalWidth > 0) revealPhoto();
        else if (heroPhoto) heroPhoto.decode().then(revealPhoto).catch(() => { /* Keep the already loaded transition image visible. */ });
        else revealPhoto();
        closeRef.current?.focus({ preventScroll: true });
      })
      .to(shade, { autoAlpha: 1, duration: reducedMotion ? 0 : 0.35 }, ">")
      .fromTo(dialog.querySelectorAll("[data-hero-reveal]"), { y: reducedMotion ? 0 : 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: reducedMotion ? 0 : 0.55, stagger: reducedMotion ? 0 : 0.09, ease: "power3.out" }, "<")
      .to(closeRef.current, { autoAlpha: 1, duration: reducedMotion ? 0 : 0.3 }, "<");

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); closeRef.current?.click(); }
      if (event.key !== "Tab") return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", handleKeyDown);
    gsap.registerPlugin(ScrollTrigger);
    const reveals = gsap.context(() => {
      if (reducedMotion) return;
      dialog.querySelectorAll<HTMLElement>(".service-detail__photo").forEach((photo) => {
        gsap.from(photo, { y: 35, opacity: 0, duration: 0.85, ease: "power3.out", scrollTrigger: { trigger: photo, scroller: dialog, start: "top 90%", once: true } });
      });
    }, dialog);
    return () => {
      active = false;
      animation.kill();
      reveals.revert();
      gsap.killTweensOf(clone);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      window.dispatchEvent(new Event("service-detail-close"));
      source.style.visibility = sourceVisibility;
      clone.remove();
      origin.focus({ preventScroll: true });
    };
  }, [origin]);

  const handleClose = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    const dialog = dialogRef.current;
    const hero = heroImageRef.current;
    const clone = cloneRef.current;
    const source = origin.querySelector<HTMLImageElement>("img");
    if (!dialog || !hero || !clone || !source) { onClose(); return; }
    openingRef.current?.kill();
    dialog.scrollTop = 0;
    const bounds = source.getBoundingClientRect();
    clone.style.visibility = "visible";
    hero.style.visibility = "hidden";
    gsap.killTweensOf(clone);
    gsap.set(clone, { left: 0, top: 0, width: "100vw", height: "100svh" });
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.7;
    gsap.timeline({ onComplete: onClose })
      .to(dialog, { opacity: 0, duration: duration ? 0.2 : 0 })
      .to(clone, { left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height, duration, ease: "power2.inOut" }, "<");
  };

  return createPortal(
    <div ref={dialogRef} className="service-detail" role="dialog" aria-modal="true" aria-labelledby="service-detail-title" data-lenis-prevent>
      <button ref={closeRef} className="service-detail__close" type="button" onClick={handleClose}>← Back to services</button>
      <section className="service-detail__hero">
        <div className="service-detail__hero-image" ref={heroImageRef}><Image src={service.image} alt={service.imageAlt} fill sizes="100vw" priority /></div>
        <div className="service-detail__shade" />
        <div className="service-detail__hero-copy"><p data-hero-reveal>{service.number} / {service.title}</p><h2 id="service-detail-title" data-hero-reveal>{service.heading}</h2><p data-hero-reveal>{service.description}</p><span data-hero-reveal>Scroll to explore ↓</span></div>
      </section>
      <section className="service-detail__story"><p className="service-detail__label">01 / The approach</p><div><h3>{service.heading}</h3><p>{service.story}</p></div></section>
      {service.gallery.length > 0 && <section className="service-detail__gallery" aria-label={`${service.title} gallery`}>{service.gallery.map((item, index) => <figure key={item.image} className={`service-detail__photo service-detail__photo--${index % 3}`}><Image src={item.image} alt={item.alt} fill sizes="(max-width: 700px) 50vw, 33vw" /></figure>)}</section>}
      <section className="service-detail__enquiry"><div className="service-detail__enquiry-copy"><p className="service-detail__label">02 / Make an enquiry</p><h3>Let&apos;s talk about your occasion.</h3><p>Tell us what you&apos;re planning and the moments you want to remember.</p><a href={`https://wa.me/919099292884?text=${encodeURIComponent(`Hello, I would like to enquire about ${service.title}.`)}`} target="_blank" rel="noreferrer">Enquire on WhatsApp ↗</a></div><BookingForm key={service.id} initialService={service.title} /></section>
    </div>, document.body,
  );
}
