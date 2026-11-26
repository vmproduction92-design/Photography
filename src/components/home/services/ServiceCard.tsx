"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { gsap } from "gsap";
import type { ServiceDetail } from "./serviceDetails";

export function ServiceCard({ service, index, onSelect }: { service: ServiceDetail; index: number; onSelect: (service: ServiceDetail, button: HTMLButtonElement) => void }) {
  const cardRef = useRef<HTMLElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const card = cardRef.current;
    const visual = visualRef.current;
    if (!card || !visual) return;

    const media = gsap.matchMedia();
    media.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      const rotateX = gsap.quickTo(visual, "rotationX", { duration: 0.45, ease: "power3.out" });
      const rotateY = gsap.quickTo(visual, "rotationY", { duration: 0.45, ease: "power3.out" });
      const lift = gsap.quickTo(visual, "z", { duration: 0.45, ease: "power3.out" });

      const move = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        const rect = card.getBoundingClientRect();
        rotateX(gsap.utils.clamp(-5, 5, (0.5 - (event.clientY - rect.top) / rect.height) * 10));
        rotateY(gsap.utils.clamp(-5, 5, ((event.clientX - rect.left) / rect.width - 0.5) * 10));
        lift(10);
      };
      const reset = () => { rotateX(0); rotateY(0); lift(0); };
      card.addEventListener("pointermove", move);
      card.addEventListener("pointerleave", reset);
      card.addEventListener("pointercancel", reset);
      return () => {
        card.removeEventListener("pointermove", move);
        card.removeEventListener("pointerleave", reset);
        card.removeEventListener("pointercancel", reset);
      };
    });
    return () => media.revert();
  }, []);

  return (
    <article ref={cardRef} className="interactive-services__card" data-service-card style={{ "--card-index": index } as CSSProperties}>
      <div className="interactive-services__visual" ref={visualRef}>
        <button className="interactive-services__surface" type="button" onClick={(event) => onSelect(service, event.currentTarget)} aria-label={`Explore ${service.title}`}>
          <div className="interactive-services__image">
            <Image src={service.image} alt={service.imageAlt} fill sizes="(max-width: 900px) 80vw, 34vw" />
            <span className="interactive-services__overlay" aria-hidden="true" />
          </div>
          <div className="interactive-services__caption">
            <span>{service.number} / {service.label}</span>
            <h3>{service.title}</h3>
            <svg className="interactive-services__arrow" aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M5 19 19 5M7 5h12v12" stroke="currentColor" strokeWidth="1.4" /></svg>
          </div>
        </button>
      </div>
    </article>
  );
}
