"use client";

import Image from "next/image";
import { Fragment, useEffect, useState } from "react";
import { useAdminMode } from "@/components/admin/AdminModeProvider";
import type { SelectedProject } from "@/validators/siteContent";
import { galleryInterludes } from "./siteContent";

export function SelectedWorkGallery({ published }: { published: SelectedProject[] }) {
  const [shown, setShown] = useState(published);
  const [live, setLive] = useState(published);
  const [preview, setPreview] = useState(false);
  const { isEditing } = useAdminMode();
  useEffect(() => {
    const update = (event: Event) => setShown((event as CustomEvent<SelectedProject[]>).detail);
    const updateLive = (event: Event) => setLive((event as CustomEvent<SelectedProject[]>).detail);
    const updatePreview = (event: Event) => setPreview((event as CustomEvent<boolean>).detail);
    window.addEventListener("selected-work-preview", update);
    window.addEventListener("selected-work-published", updateLive);
    window.addEventListener("selected-work-preview-mode", updatePreview);
    return () => { window.removeEventListener("selected-work-preview", update); window.removeEventListener("selected-work-published", updateLive); window.removeEventListener("selected-work-preview-mode", updatePreview); };
  }, []);
  const open = (index?: number) => window.dispatchEvent(new CustomEvent("selected-work-edit", { detail: index }));
  const displayed = isEditing ? shown : live;
  return <section className="selected-work" id="work">
    <div className="section-heading reveal-on-scroll"><p className="eyebrow">01 / Selected work</p><h2>Stories in<br />their own light.</h2><p>A selection of weddings, portraits and celebrations, seen through the moments that make each one distinct.</p></div>
    {isEditing && !preview && <button type="button" className="selected-work-edit" onClick={() => open()}>Edit selected work</button>}
    <div className="project-gallery">{displayed.map((project, index) => {
      if (project.featured === false && (!isEditing || preview)) return null;
      const interlude = galleryInterludes[index];
      return <Fragment key={`${project.image}-${index}`}><article className={`work-card work-card--${project.shape}`}>
        <div className="work-image">{project.mediaType === "video" ? <video src={project.image} poster={project.poster} muted loop playsInline autoPlay aria-label={project.alt} /> : <Image src={project.image} alt={project.alt} fill unoptimized={project.image.startsWith("https://")} sizes="(max-width: 600px) 90vw, (max-width: 960px) 66vw, 58vw" />}{isEditing && !preview && <button type="button" className="selected-work-edit selected-work-edit--card" onClick={() => open(index)}>Edit project</button>}</div>
        <div className="work-caption"><div className="work-caption__meta"><span className="work-caption__num">{String(index + 1).padStart(2, "0")}</span><span className="work-caption__cat">{project.category}</span></div><h3 className="work-caption__title">{project.title}</h3><p className="work-caption__note">{project.caption}</p></div>
      </article>{interlude && <aside className="gallery-interlude reveal-on-scroll" aria-label={interlude.eyebrow}><span className="eyebrow">{interlude.eyebrow}</span><h3>{interlude.heading}</h3><p>{interlude.description}</p></aside>}</Fragment>;
    })}</div>
  </section>;
}
