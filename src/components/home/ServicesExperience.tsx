"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { serviceDetails } from "./services/serviceDetails";
import { ServiceCard } from "./services/ServiceCard";
import { ServiceDetail } from "./services/ServiceDetail";
import type { ServiceDetail as ServiceData } from "./services/serviceDetails";

export function ServicesExperience() {
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const maskPathRef = useRef<SVGPathElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [selected, setSelected] = useState<{ service: ServiceData; origin: HTMLButtonElement } | null>(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const track = trackRef.current;
    if (!stage || !track) return;

    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(min-width: 901px) and (prefers-reduced-motion: no-preference)", () => {
      const cards = gsap.utils.toArray<HTMLElement>("[data-service-card]", track);
      const first = cards[0];
      const last = cards[cards.length - 1];
      const path = pathRef.current;
      const maskPath = maskPathRef.current;
      const svg = svgRef.current;
      if (!first || !last || !path || !maskPath || !svg) return;

      const distanceX = () => last.offsetLeft - first.offsetLeft;
      const distanceY = () => last.offsetTop - first.offsetTop;
      let pathLength = 0;
      const measurePath = () => {
        const points = cards.map((card) => ({ x: card.offsetLeft + card.offsetWidth / 2, y: card.offsetTop + card.offsetHeight / 2 }));
        const firstPoint = points[0];
        if (!firstPoint) return;
        const segments = points.slice(1).map((point, index) => {
          const previous = points[index];
          const dx = point.x - previous.x;
          const dy = point.y - previous.y;
          return `C ${previous.x + dx * 0.35} ${previous.y - dy * 0.25}, ${point.x - dx * 0.35} ${point.y + dy * 0.25}, ${point.x} ${point.y}`;
        });
        const d = `M ${firstPoint.x} ${firstPoint.y} ${segments.join(" ")}`;
        path.setAttribute("d", d);
        maskPath.setAttribute("d", d);
        svg.setAttribute("width", String(last.offsetLeft + last.offsetWidth));
        svg.setAttribute("height", String(last.offsetTop + last.offsetHeight));
        pathLength = maskPath.getTotalLength();
        maskPath.style.strokeDasharray = `${pathLength}`;
      };
      const updatePath = (progress: number) => {
        maskPath.style.strokeDashoffset = String(pathLength * (1 - progress));
      };
      let centeredIndex = -1;
      const updateCenteredCard = (progress: number) => {
        const nextIndex = Math.round(progress * (cards.length - 1));
        if (nextIndex === centeredIndex) return;
        cards[centeredIndex]?.classList.remove("is-centered");
        cards[nextIndex]?.classList.add("is-centered");
        centeredIndex = nextIndex;
      };
      measurePath();
      updatePath(0);
      updateCenteredCard(0);
      const tween = gsap.to(track, {
        x: () => -distanceX(),
        y: () => -distanceY(),
        ease: "none",
        scrollTrigger: {
          trigger: stage,
          start: "top top",
          end: () => `+=${Math.hypot(distanceX(), distanceY())}`,
          pin: true,
          scrub: true,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          refreshPriority: -1,
          onUpdate: (trigger) => { updateCenteredCard(trigger.progress); updatePath(trigger.progress); },
          onRefresh: (trigger) => { measurePath(); updateCenteredCard(trigger.progress); updatePath(trigger.progress); },
        },
      });
      return () => { tween.kill(); cards.forEach((card) => card.classList.remove("is-centered")); };
    });
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    return () => { window.removeEventListener("load", refresh); media.revert(); };
  }, []);

  return (
    <section className="interactive-services" id="services" aria-labelledby="services-title">
      <div className="interactive-services__intro">
        <p>02 / Services</p>
        <h2 id="services-title">For every chapter worth remembering.</h2>
        <p>Explore the occasions, people and details we photograph.</p>
      </div>
      <div className="interactive-services__stage" ref={stageRef}>
        <div className="interactive-services__track" ref={trackRef}>
          <svg ref={svgRef} className="interactive-services__path" aria-hidden="true" focusable="false">
            <defs><mask id="services-path-reveal" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><path ref={maskPathRef} className="interactive-services__path-mask" /></mask></defs>
            <path ref={pathRef} className="interactive-services__path-line" mask="url(#services-path-reveal)" />
          </svg>
          {serviceDetails.map((service, index) => (
            <ServiceCard service={service} index={index} key={service.id} onSelect={(service, origin) => setSelected({ service, origin })} />
          ))}
        </div>
        <span className="interactive-services__hint" aria-hidden="true">Scroll to explore ↓</span>
      </div>
      {selected && <ServiceDetail service={selected.service} origin={selected.origin} onClose={() => setSelected(null)} />}
    </section>
  );
}
