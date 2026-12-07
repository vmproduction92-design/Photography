"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { heroSchema, type HeroContent } from "@/validators/hero.schema";
import { HeroMediaEditor } from "./HeroMediaEditor";
import { HeroTextEditor } from "./HeroTextEditor";
import { HeroHistory, type HeroVersion } from "./HeroHistory";
import { LoadingSpinner } from "./LoadingSpinner";
import { SkeletonLoader } from "./SkeletonLoader";
import { Toast } from "./Toast";
import { adminRequest, SessionExpiredError } from "./adminRequest";
import { FloatingAdminToolbar } from "./FloatingAdminToolbar";
import { SelectedWorkEditor } from "./SelectedWorkEditor";
import { DraftManager } from "./DraftManager";
import { FeaturedStoryEditor } from "./FeaturedStoryEditor";
import { SectionToolbar } from "./SectionToolbar";
import "./hero-editor.css";

type EditorData = { draft: HeroContent; published: HeroContent; version: number };
type Section = "text" | "media" | "history" | "publish" | "discard" | "restore" | "delete-version" | "leave" | null;
type PageSection = "hero" | "selectedWork" | "featuredStory" | "services" | "about" | "films" | "contact" | "footer";
const SECTION_SELECTORS: Array<[PageSection, string]> = [["hero", ".hero"], ["selectedWork", ".selected-work"], ["featuredStory", ".feature-zoom"], ["services", ".interactive-services"], ["about", ".about"], ["films", ".films"], ["contact", ".contact"], ["footer", ".contact footer"]];
const SECTION_NAMES: Partial<Record<PageSection, string>> = { services: "Services", about: "About", films: "Photography Films", contact: "Contact", footer: "Footer" };

function changes(draft: HeroContent, published: HeroContent) {
  const result: string[] = [];
  if (draft.heading !== published.heading || draft.emphasizedHeading !== published.emphasizedHeading || draft.eyebrow !== published.eyebrow) result.push("Hero headings updated");
  if (draft.description !== published.description) result.push("Description updated");
  if (draft.video !== published.video) result.push("Background video replaced");
  if (draft.poster !== published.poster) result.push("Video poster updated");
  if (draft.ctaLabel !== published.ctaLabel || draft.ctaUrl !== published.ctaUrl) result.push("Button updated");
  if (JSON.stringify(draft.textStyles) !== JSON.stringify(published.textStyles)) result.push("Text appearance or visibility updated");
  return result;
}

export function HeroEditor({ published, onChange, onPublishedChange, onPreviewChange }: { published: HeroContent; onChange: (hero: HeroContent) => void; onPublishedChange: (hero: HeroContent) => void; onPreviewChange: (preview: boolean) => void }) {
  const [data, setData] = useState<EditorData | null>(null);
  const [form, setForm] = useState(published);
  const [section, setSection] = useState<Section>(null);
  const [versions, setVersions] = useState<HeroVersion[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(true);
  const [activeAction, setActiveAction] = useState("");
  const [activeTarget, setActiveTarget] = useState("");
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [modalError, setModalError] = useState("");
  const [mediaBusy, setMediaBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [deleteId, setDeleteId] = useState("");
  const [restoreId, setRestoreId] = useState("");
  const [deleteUncertain, setDeleteUncertain] = useState(false);
  const [publishUncertain, setPublishUncertain] = useState(false);
  const [note, setNote] = useState("");
  const [workIndex, setWorkIndex] = useState<number | null>(null);
  const [featuredActive, setFeaturedActive] = useState(false);
  const [featuredPreview, setFeaturedPreview] = useState(false);
  const [featuredAutoOpen, setFeaturedAutoOpen] = useState(true);
  const [otherSection, setOtherSection] = useState<PageSection | null>(null);
  const [draftManager, setDraftManager] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const formRef = useRef(form);
  const mutationRef = useRef(false);
  const mountedRef = useRef(true);
  const historyRef = useRef<AbortController | null>(null);
  const navigationTarget = useRef<PageSection | null>(null);
  const activeSection = useRef<PageSection>("hero");
  const dismissToast = useCallback(() => setMessage(""), []);
  useEffect(() => { formRef.current = form; }, [form]);
  useEffect(() => {
    const elements = SECTION_SELECTORS.flatMap(([name, selector]) => { const element = document.querySelector(selector); return element ? [{ name, element }] : []; });
    const present = new Set<Element>();
    const updateSection: IntersectionObserverCallback = (entries) => {
      for (const entry of entries) { if (entry.isIntersecting) present.add(entry.target); else present.delete(entry.target); }
      const current = [...elements].reverse().find(({ element }) => present.has(element))?.name;
      if (!current || document.querySelector('[aria-modal="true"]') || mutationRef.current) return;
      if (navigationTarget.current && navigationTarget.current !== current) return;
      navigationTarget.current = null;
      if (current === activeSection.current) return;
      activeSection.current = current;
      setSection(null); setOtherSection(SECTION_NAMES[current] ? current : null);
      setFeaturedPreview(false); setFeaturedAutoOpen(false);
      setFeaturedActive(current === "featuredStory"); setWorkIndex(current === "selectedWork" ? -3 : null);
      if (current !== "hero") { setPreview(false); onPreviewChange(false); }
    };
    let observer: IntersectionObserver;
    const observe = () => { observer?.disconnect(); present.clear(); const margin = Math.round(window.innerHeight * 0.45); observer = new IntersectionObserver(updateSection, { rootMargin: `-${margin}px 0px -${margin}px 0px`, threshold: 0 }); elements.forEach(({ element }) => observer.observe(element)); };
    observe(); window.addEventListener("resize", observe);
    let resyncFrame = 0;
    const resync = () => { cancelAnimationFrame(resyncFrame); resyncFrame = requestAnimationFrame(() => updateSection([], observer)); };
    window.addEventListener("hero-editor-close", resync);
    const cancelNavigation = () => { navigationTarget.current = null; };
    window.addEventListener("wheel", cancelNavigation, { passive: true }); window.addEventListener("touchstart", cancelNavigation, { passive: true });
    return () => { cancelAnimationFrame(resyncFrame); observer.disconnect(); window.removeEventListener("resize", observe); window.removeEventListener("hero-editor-close", resync); window.removeEventListener("wheel", cancelNavigation); window.removeEventListener("touchstart", cancelNavigation); };
  }, [onPreviewChange]);
  const loadEditor = useCallback(async (signal?: AbortSignal) => {
    setBusy(true); setMessage("");
    try {
      const result = await adminRequest<EditorData>("/api/admin/content", { signal });
      if (signal?.aborted || !mountedRef.current) return false;
      setData(result); setForm(result.draft); onChange(result.draft); onPublishedChange(result.published); onPreviewChange(false);
      if (JSON.stringify(result.draft) !== JSON.stringify(result.published)) { setFailed(false); setMessage("You have unpublished changes."); }
      return true;
    } catch (error) {
      if (!signal?.aborted && mountedRef.current) { setFailed(true); setMessage(error instanceof SessionExpiredError ? error.message : "Unable to load the editor. Please try again."); }
      return false;
    } finally { if (!signal?.aborted && mountedRef.current) setBusy(false); }
  }, [onChange, onPublishedChange, onPreviewChange]);
  useEffect(() => {
    mountedRef.current = true;
    const controller = new AbortController();
    void Promise.resolve().then(() => { if (!controller.signal.aborted) return loadEditor(controller.signal); });
    return () => { mountedRef.current = false; controller.abort(); historyRef.current?.abort(); };
  }, [loadEditor]);
  useEffect(() => {
    if (!section) return;
    window.dispatchEvent(new Event("hero-editor-open"));
    const previousOverflow = document.documentElement.style.overflow;
    const previousOverscroll = document.body.style.overscrollBehavior;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    const preventBackgroundScroll = (event: Event) => { if (event.target instanceof Node && !dialogRef.current?.contains(event.target)) event.preventDefault(); };
    window.addEventListener("wheel", preventBackgroundScroll, { passive: false });
    window.addEventListener("touchmove", preventBackgroundScroll, { passive: false });
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { if (mutationRef.current || mediaBusy) return; historyRef.current?.abort(); historyRef.current = null; if (section === "leave") { setSection("text"); return; } if (section === "text" && data && JSON.stringify(formRef.current) !== JSON.stringify(data.draft)) { setSection("leave"); return; } if (section === "text" && data) onChange(data.draft); setSection(null); return; }
      if (event.key !== "Tab") return;
      const controls = dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), a[href], select:not([disabled])');
      if (!controls?.length) { event.preventDefault(); return; }
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", escape);
    return () => { window.removeEventListener("keydown", escape); window.removeEventListener("wheel", preventBackgroundScroll); window.removeEventListener("touchmove", preventBackgroundScroll); document.documentElement.style.overflow = previousOverflow; document.body.style.overscrollBehavior = previousOverscroll; previousFocus?.focus({ preventScroll: true }); window.dispatchEvent(new Event("hero-editor-close")); };
  }, [section, data, onChange, mediaBusy]);
  useEffect(() => {
    const select = (event: Event) => {
      const selected = (event as CustomEvent<string>).detail;
      if (data && !mutationRef.current && !mediaBusy && (selected === "text" || selected === "media")) { activeSection.current = "hero"; navigationTarget.current = null; setOtherSection(null); setFeaturedActive(false); setWorkIndex(null); setPreview(false); onPreviewChange(false); setForm(data.draft); setSection(selected); }
    };
    window.addEventListener("hero-editor-select", select);
    return () => window.removeEventListener("hero-editor-select", select);
  }, [data, mediaBusy, onPreviewChange]);
  useEffect(() => {
    const refresh = () => { void loadEditor(); };
    const showDraft = (event: Event) => {
      const target = (event as CustomEvent<PageSection>).detail;
      navigationTarget.current = target; activeSection.current = target; setOtherSection(null);
      if (target === "selectedWork") { setFeaturedActive(false); setWorkIndex(-2); return; }
      if (target === "featuredStory") { setWorkIndex(null); setFeaturedAutoOpen(false); setFeaturedPreview(true); setFeaturedActive(true); return; }
      if ((event as CustomEvent<string>).detail === "hero") {
        setFeaturedActive(false); setWorkIndex(null);
        void adminRequest<EditorData>("/api/admin/content").then((result) => { setData(result); setForm(result.draft); onChange(result.draft); onPublishedChange(result.published); setPreview(true); onPreviewChange(true); document.querySelector(".hero")?.scrollIntoView({ behavior: "smooth" }); }).catch((error: unknown) => { setFailed(true); setMessage(error instanceof SessionExpiredError ? error.message : "Unable to preview the draft. Please try again."); });
      }
    };
    window.addEventListener("cms-drafts-changed", refresh); window.addEventListener("cms-preview-draft", showDraft);
    return () => { window.removeEventListener("cms-drafts-changed", refresh); window.removeEventListener("cms-preview-draft", showDraft); };
  }, [loadEditor, onChange, onPublishedChange, onPreviewChange]);
  useEffect(() => {
    const selectWork = (event: Event) => {
      if (mutationRef.current || mediaBusy || section || workIndex !== null) return;
      const index = (event as CustomEvent<number | undefined>).detail;
      activeSection.current = "selectedWork"; navigationTarget.current = null; setOtherSection(null); setFeaturedActive(false); setWorkIndex(typeof index === "number" ? index : -1);
    };
    window.addEventListener("selected-work-edit", selectWork);
    return () => window.removeEventListener("selected-work-edit", selectWork);
  }, [mediaBusy, section, workIndex]);
  useEffect(() => {
    const select = () => { if (mutationRef.current || mediaBusy || section) return; activeSection.current = "featuredStory"; navigationTarget.current = null; setOtherSection(null); setWorkIndex(null); setFeaturedAutoOpen(true); setFeaturedPreview(false); setFeaturedActive(true); };
    window.addEventListener("featured-story-edit", select); return () => window.removeEventListener("featured-story-edit", select);
  }, [mediaBusy, section]);

  async function command(body: { action: string; hero?: HeroContent; id?: string; note?: string }) {
    if (mutationRef.current) return;
    mutationRef.current = true;
    setBusy(true); setActiveAction(body.action); setActiveTarget(body.id ?? ""); setModalError(""); setMessage(""); setFailed(false);
    if (body.action === "publish") setPublishing(true);
    try {
      const result = await adminRequest<EditorData>("/api/admin/content", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!mountedRef.current) return;
      setData(result); setForm(result.draft); onChange(result.draft); onPublishedChange(result.published); setSection(null);
      setMessage(({ save: "Draft saved", publish: "Published successfully", discard: "Unpublished changes discarded", restore: "Version restored as draft", "delete-version": "Version deleted. Its media was retained to protect shared content." } as Record<string, string>)[body.action] ?? "Changes saved");
    } catch (error) {
      if (!mountedRef.current) return;
      const errors: Record<string, string> = { save: "Changes could not be saved. Please try again.", publish: "Could not confirm publication. Refresh the page to check the live version before trying again.", discard: "Could not confirm whether the draft was discarded. Refresh before trying again.", restore: "Unable to restore this version. Please try again.", "delete-version": "Could not confirm deletion. Refresh history before trying again. No media was removed." };
      const text = error instanceof SessionExpiredError ? error.message : errors[body.action] ?? "Unable to complete the action. Please try again.";
      if (body.action === "delete-version") setDeleteUncertain(true);
      if (body.action === "publish") setPublishUncertain(true);
      setFailed(true); setModalError(text); setMessage(text);
    } finally { mutationRef.current = false; if (mountedRef.current) { setBusy(false); setActiveAction(""); setActiveTarget(""); setPublishing(false); } }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const result = heroSchema.safeParse(form);
    if (!result.success) { setFailed(true); setModalError(result.error.issues[0]?.message ?? "Check the entered details."); return; }
    void command({ action: "save", hero: result.data });
  }
  async function showHistory() {
    if (historyRef.current) return;
    const controller = new AbortController(); historyRef.current = controller;
    setSection("history"); setHistoryLoading(true); setHistoryError("");
    try {
      const result = await adminRequest<HeroVersion[]>("/api/admin/versions", { signal: controller.signal });
      if (!controller.signal.aborted && mountedRef.current) { setVersions(result); setDeleteUncertain(false); }
    } catch (error) {
      if (!controller.signal.aborted && mountedRef.current) setHistoryError(error instanceof SessionExpiredError ? error.message : "Unable to load publication history. Try again.");
    } finally { if (historyRef.current === controller) { historyRef.current = null; if (mountedRef.current) setHistoryLoading(false); } }
  }
  function closeDialog() { if (mutationRef.current || mediaBusy) return; historyRef.current?.abort(); historyRef.current = null; if (section === "leave") { setSection("text"); return; } if (section === "text" && data && JSON.stringify(form) !== JSON.stringify(data.draft)) { setSection("leave"); return; } if (section === "text" && data) onChange(data.draft); setModalError(""); setSection(null); }
  function showPreview(hero: HeroContent) { onChange(hero); setPreview(true); onPreviewChange(true); setSection(null); }
  const dirty = !!data && JSON.stringify(data.draft) !== JSON.stringify(data.published);
  const unsaved = section === "text" && !!data && JSON.stringify(form) !== JSON.stringify(data.draft);
  const status = publishing ? "Publishing" : unsaved ? "Unsaved changes" : message.startsWith("Publishing failed") ? "Publishing failed" : message === "Published successfully" ? "Published successfully" : dirty ? "Draft saved" : "Published";

  if (otherSection) return <SectionToolbar name={SECTION_NAMES[otherSection] ?? otherSection} />;
  if (featuredActive) return <FeaturedStoryEditor initialPreview={featuredPreview} autoOpen={featuredAutoOpen} />;
  if (workIndex !== null) return <SelectedWorkEditor initialIndex={workIndex} onExit={() => setWorkIndex(null)} />;

  return <>
    <FloatingAdminToolbar interactionActive={!!section || !!activeAction || mediaBusy}>
    <div className="hero-editor-bar">
      <div className="hero-editor-status"><strong>{preview ? "Draft preview" : "Hero editing"}</strong><span>{data ? status : busy ? <LoadingSpinner compact label="Loading editor" /> : "Editor unavailable"}</span>{!data && !busy && <button onClick={() => void loadEditor()}>Retry</button>}</div>
      {data && <div className="hero-editor-actions">{preview ? <button onClick={() => { setPreview(false); onPreviewChange(false); onChange(data.draft); }}>Return to editing</button> : <>
        <button disabled={busy} onClick={() => { setForm(data.draft); setSection("text"); }}>Edit text</button><button disabled={busy} onClick={() => setSection("media")}>Edit video</button><button disabled={busy} onClick={showHistory}>History</button><button disabled={busy || unsaved} onClick={() => setDraftManager(true)}>Draft manager</button>
      </>}</div>}
    </div>
    </FloatingAdminToolbar>
    {draftManager && <DraftManager onClose={() => setDraftManager(false)} />}
    {message && <Toast message={{ text: message, kind: failed ? "error" : message === "You have unpublished changes." ? "warning" : message === "Your video is being processed." ? "info" : "success" }} onDismiss={dismissToast} />}
    {section && <div className="hero-editor-backdrop" onClick={closeDialog}>
      <div ref={dialogRef} tabIndex={-1} data-lenis-prevent className="hero-editor-dialog" role="dialog" aria-modal="true" aria-label={section === "history" ? "Hero history" : section === "publish" ? "Confirm publication" : section === "discard" ? "Confirm discard" : section === "restore" ? "Confirm restore" : section === "delete-version" ? "Confirm deletion" : "Edit hero"} onClick={(event) => event.stopPropagation()}>
        <button type="button" className="hero-editor-close" disabled={!!activeAction || mediaBusy} onClick={closeDialog} aria-label="Close">×</button>
        {modalError && <p className="admin-inline-error" role="alert">{modalError}</p>}
        {section === "text" && <HeroTextEditor value={form} onChange={(hero) => { setForm(hero); onChange(hero); }} onSave={save} busy={busy} />}
        {section === "leave" && <><h2>You have unsaved changes in Hero.</h2><div className="hero-confirm-actions"><button onClick={() => setSection("text")}>Stay and continue editing</button><button onClick={() => { if (data) { setForm(data.draft); onChange(data.draft); } setSection(null); }}>Discard unsaved changes</button><button className="hero-button-primary" disabled={busy} onClick={() => { const result = heroSchema.safeParse(form); if (!result.success) { setModalError(result.error.issues[0]?.message ?? "Check the entered details."); setSection("text"); return; } void command({ action: "save", hero: result.data }); }}>Save draft and continue</button></div></>}
        {section === "media" && data && <HeroMediaEditor hero={data.draft} saving={activeAction === "save"} onBusyChange={setMediaBusy} onApply={(hero) => void command({ action: "save", hero })} onNotify={(notice, error) => { setFailed(!!error); setMessage(notice); }} />}
        {section === "history" && (historyLoading ? <><h2>Hero history</h2><SkeletonLoader /></> : historyError ? <><h2>Hero history</h2><p className="admin-inline-error" role="alert">{historyError}</p><button onClick={() => void showHistory()}>Retry loading history</button></> : <HeroHistory versions={versions} busy={busy} activeAction={activeAction} activeTarget={activeTarget} onPreview={showPreview} onRestore={(id) => { setRestoreId(id); setModalError(""); setSection("restore"); }} onDelete={(id) => { setDeleteId(id); setModalError(""); setSection("delete-version"); }} />)}
        {section === "publish" && data && <><h2>You’re about to publish your changes.</h2><p>These changes will become visible to everyone visiting Meraj Visuals.</p><ul>{changes(data.draft, data.published).map((change) => <li key={change}>{change}</li>)}</ul><label>Optional change note<textarea disabled={busy} maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} /></label><div className="hero-confirm-actions"><button disabled={busy} onClick={closeDialog}>Cancel</button>{publishUncertain && <button disabled={busy} onClick={() => { void loadEditor().then((ok) => { if (ok) { setPublishUncertain(false); setModalError(""); setSection(null); setFailed(false); setMessage("Latest publication status loaded."); } }); }}>Check live status</button>}<button className="hero-button-primary" disabled={busy || publishUncertain} onClick={() => void command({ action: "publish", note })}>{publishing ? <LoadingSpinner compact label="Publishing…" /> : "Publish changes"}</button></div></>}
        {section === "discard" && <><h2>Discard unpublished changes?</h2><p>All changes made since the last published version will be removed. Your current live website will remain unchanged.</p><div className="hero-confirm-actions"><button disabled={busy} onClick={closeDialog}>Keep editing</button><button className="hero-button-danger" disabled={busy} onClick={() => void command({ action: "discard" })}>{activeAction === "discard" ? <LoadingSpinner compact label="Discarding…" /> : "Discard changes"}</button></div></>}
        {section === "restore" && <><h2>Restore this version as a draft?</h2><p>This replaces the current hero draft. The live website will stay unchanged until you publish.</p><div className="hero-confirm-actions"><button disabled={busy} onClick={() => { setModalError(""); setSection("history"); }}>Cancel</button><button className="hero-button-primary" disabled={busy} onClick={() => void command({ action: "restore", id: restoreId })}>{activeAction === "restore" ? <LoadingSpinner compact label="Restoring version…" /> : "Restore as draft"}</button></div></>}
        {section === "delete-version" && <><h2>Delete this historical version?</h2><p>Its saved content will be permanently removed. The media will be retained to protect other content that may use it.</p><div className="hero-confirm-actions"><button disabled={busy} onClick={() => { setModalError(""); if (deleteUncertain) void showHistory(); else setSection("history"); }}>{deleteUncertain ? "Refresh history" : "Cancel"}</button><button className="hero-button-danger" disabled={busy || deleteUncertain} onClick={() => void command({ action: "delete-version", id: deleteId })}>{activeAction === "delete-version" ? <LoadingSpinner compact label="Deleting…" /> : "Delete version"}</button></div></>}
      </div>
    </div>}
  </>;
}
