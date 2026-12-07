"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { describeHeroChanges } from "@/lib/content/heroChanges";
import type { HeroContent } from "@/validators/hero.schema";
import type { SelectedProject } from "@/validators/siteContent";
import { adminRequest, SessionExpiredError } from "./adminRequest";
import { describeFeaturedChanges, type FeaturedStory } from "@/validators/featuredStory";

type Section = "hero" | "selectedWork" | "featuredStory";
type Data<T> = { draft: T; published: T; draftSavedAt: string | null };
type Draft = { section: Section; name: string; changes: string[]; date: string | null; thumbnail?: string };
type Pending = { action: "publish" | "discard"; sections: Section[] };
const URLS: Record<Section, string> = { hero: "/api/admin/content", selectedWork: "/api/admin/selected-work", featuredStory: "/api/admin/featured-story" };

function workChanges(before: SelectedProject[], after: SelectedProject[]) {
  const changes: string[] = [];
  if (after.length > before.length) changes.push(`${after.length - before.length} project(s) added`);
  if (after.length < before.length) changes.push(`${before.length - after.length} project(s) removed`);
  if (JSON.stringify(before) !== JSON.stringify(after) && before.length === after.length) changes.push("Project details, media or order updated");
  return changes;
}

export function DraftManager({ onClose }: { onClose: () => void }) {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [results, setResults] = useState<string[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const running = useRef(false);
  const load = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const [hero, work, featured] = await Promise.all([adminRequest<Data<HeroContent>>(URLS.hero), adminRequest<Data<SelectedProject[]>>(URLS.selectedWork), adminRequest<Data<FeaturedStory>>(URLS.featuredStory)]);
      const next: Draft[] = [];
      const heroChanges = describeHeroChanges(hero.published, hero.draft);
      if (JSON.stringify(hero.draft) !== JSON.stringify(hero.published)) next.push({ section: "hero", name: "Hero", changes: heroChanges.length ? heroChanges : ["Hero content updated"], date: hero.draftSavedAt, thumbnail: hero.draft.poster });
      const selectedChanges = workChanges(work.published, work.draft);
      if (selectedChanges.length) next.push({ section: "selectedWork", name: "Selected Work", changes: selectedChanges, date: work.draftSavedAt, thumbnail: work.draft[0]?.poster ?? (work.draft[0]?.mediaType === "video" ? undefined : work.draft[0]?.image) });
      const featuredChanges = describeFeaturedChanges(featured.published, featured.draft);
      if (featuredChanges.length) next.push({ section: "featuredStory", name: "Featured Story", changes: featuredChanges, date: featured.draftSavedAt, thumbnail: featured.draft.image });
      setDrafts(next);
    } catch (caught) { setDrafts([]); setError(caught instanceof SessionExpiredError ? caught.message : "Unable to load drafts. Try again."); }
    finally { setBusy(false); }
  }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  useEffect(() => {
    const previous = document.documentElement.style.overflow;
    const focus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.documentElement.style.overflow = "hidden";
    window.dispatchEvent(new Event("hero-editor-open"));
    dialog.current?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !running.current) { if (pending) setPending(null); else onClose(); return; }
      if (event.key !== "Tab") return;
      const controls = dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]');
      if (!controls?.length) { event.preventDefault(); return; }
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    const prevent = (event: Event) => { if (event.target instanceof Node && !dialog.current?.contains(event.target)) event.preventDefault(); };
    window.addEventListener("keydown", keydown); window.addEventListener("wheel", prevent, { passive: false }); window.addEventListener("touchmove", prevent, { passive: false });
    return () => { document.documentElement.style.overflow = previous; window.removeEventListener("keydown", keydown); window.removeEventListener("wheel", prevent); window.removeEventListener("touchmove", prevent); focus?.focus({ preventScroll: true }); window.dispatchEvent(new Event("hero-editor-close")); };
  }, [onClose, pending]);

  async function apply() {
    if (!pending || running.current) return;
    running.current = true; setBusy(true); setError("");
    const messages: string[] = [];
    for (const section of pending.sections) {
      const name = drafts.find((draft) => draft.section === section)?.name ?? section;
      try {
        await adminRequest(URLS[section], { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: pending.action }) });
        messages.push(`${name}: ${pending.action === "publish" ? "published" : "discarded"}.`);
      } catch (caught) {
        messages.push(`${name}: result could not be confirmed; check the current status before retrying.`);
        if (caught instanceof SessionExpiredError) { messages.push(caught.message); break; }
      }
    }
    setResults(messages); setPending(null); window.dispatchEvent(new Event("cms-drafts-changed"));
    running.current = false; await load();
  }

  return <div className="hero-editor-backdrop"><div ref={dialog} tabIndex={-1} data-lenis-prevent className="hero-editor-dialog" role="dialog" aria-modal="true" aria-label="Draft manager">
    <button className="hero-editor-close" onClick={onClose} disabled={busy} aria-label="Close">×</button>
    {pending ? <><h2>{pending.action === "publish" ? "Publish drafts?" : "Discard drafts?"}</h2><p>{pending.action === "publish" ? "These sections will become visible to visitors. Each section is published separately; results will be reported individually." : "Published content and history will remain unchanged."}</p><ul>{drafts.filter((draft) => pending.sections.includes(draft.section)).map((draft) => <li key={draft.section}>{draft.name}: {draft.changes.join(", ")}</li>)}</ul><div className="hero-confirm-actions"><button disabled={busy} onClick={() => setPending(null)}>Cancel</button><button disabled={busy} className={pending.action === "discard" ? "hero-button-danger" : "hero-button-primary"} onClick={() => void apply()}>{busy ? "Working…" : pending.action === "publish" ? "Publish" : "Discard"}</button></div></> : <><h2>Draft manager</h2>{error && <p role="alert" className="admin-inline-error">{error} <button onClick={() => void load()}>Retry</button></p>}{results.map((result) => <p role="status" key={result}>{result}</p>)}{busy ? <p>Loading drafts…</p> : !error && !drafts.length ? <p>No unpublished changes.</p> : <>{drafts.length > 1 && <div className="hero-field-actions"><button onClick={() => setPending({ action: "publish", sections: drafts.map((draft) => draft.section) })}>Publish all</button><button className="hero-button-danger" onClick={() => setPending({ action: "discard", sections: drafts.map((draft) => draft.section) })}>Discard all</button></div>}{drafts.map((draft) => <article className="hero-history-item" key={draft.section}><div className="draft-thumbnail">{draft.thumbnail && <Image unoptimized src={draft.thumbnail} alt="" fill sizes="(max-width: 700px) 90px, 120px" />}</div><div><strong>{draft.name}</strong><p>Draft saved · {draft.changes.length} change(s){draft.date ? ` · ${new Date(draft.date).toLocaleString()}` : " · Save date unavailable"}</p><p>{draft.changes.join(" · ")}</p><div className="hero-field-actions"><button onClick={() => { window.dispatchEvent(new CustomEvent("cms-preview-draft", { detail: draft.section })); onClose(); }}>Preview</button><button onClick={() => setPending({ action: "publish", sections: [draft.section] })}>Publish</button><button className="hero-button-danger" onClick={() => setPending({ action: "discard", sections: [draft.section] })}>Discard</button></div></div></article>)}</>}</>}
  </div></div>;
}
