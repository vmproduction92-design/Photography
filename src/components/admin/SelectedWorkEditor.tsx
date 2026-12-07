"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { SelectedProject } from "@/validators/siteContent";
import { selectedProjectsSchema } from "@/validators/siteContent";
import { FloatingAdminToolbar } from "./FloatingAdminToolbar";
import { LoadingSpinner } from "./LoadingSpinner";
import { SkeletonLoader } from "./SkeletonLoader";
import { Toast } from "./Toast";
import { WorkMediaUpload } from "./WorkMediaUpload";
import { DraftManager } from "./DraftManager";
import { adminRequest, SessionExpiredError } from "./adminRequest";
import Image from "next/image";

type Data = { draft: SelectedProject[]; published: SelectedProject[]; version: number };
type Version = { id: string; version: number; date: string | null; author: string; summary: string; projects: SelectedProject[]; live: boolean };
type Panel = "project" | "history" | "publish" | "discard" | "remove" | "restore" | "delete-version" | "leave" | null;

const notifyGallery = (name: string, projects: SelectedProject[]) => window.dispatchEvent(new CustomEvent(name, { detail: projects }));

export function SelectedWorkEditor({ initialIndex, onExit }: { initialIndex: number; onExit: () => void }) {
  const [data, setData] = useState<Data | null>(null);
  const [items, setItems] = useState<SelectedProject[]>([]);
  const [index, setIndex] = useState(initialIndex);
  const [panel, setPanel] = useState<Panel>(null);
  const [versions, setVersions] = useState<Version[]>([]);
  const [historyError, setHistoryError] = useState("");
  const [targetId, setTargetId] = useState("");
  const [busy, setBusy] = useState(true);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [action, setAction] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [preview, setPreview] = useState(false);
  const [draftManager, setDraftManager] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const pending = useRef(false);
  const itemsRef = useRef(items);
  const savedDraft = useRef<SelectedProject[] | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const dismiss = useCallback(() => setMessage(""), []);
  useEffect(() => { itemsRef.current = items; }, [items]);
  useEffect(() => { savedDraft.current = data?.draft ?? null; }, [data]);
  useEffect(() => () => { if (savedDraft.current) notifyGallery("selected-work-preview", savedDraft.current); }, []);
  useEffect(() => { window.dispatchEvent(new CustomEvent("selected-work-preview-mode", { detail: preview })); return () => { window.dispatchEvent(new CustomEvent("selected-work-preview-mode", { detail: false })); }; }, [preview]);

  const load = useCallback(async (signal?: AbortSignal) => {
    setBusy(true);
    try {
      const result = await adminRequest<Data>("/api/admin/selected-work", { signal });
      if (signal?.aborted) return;
      setData(result); setItems(result.draft); setUncertain(false); notifyGallery("selected-work-preview", result.draft); notifyGallery("selected-work-published", result.published);
      if (signal && initialIndex >= -1 && initialIndex < result.draft.length && result.draft.length) { setIndex(Math.max(0, initialIndex)); setPanel("project"); }
      if (signal && initialIndex === -2) { setPreview(true); document.querySelector("#work")?.scrollIntoView({ behavior: "smooth" }); }
    } catch (caught) { if (!signal?.aborted) { setError(true); setMessage(caught instanceof SessionExpiredError ? caught.message : "Unable to load selected work. Please try again."); } }
    finally { if (!signal?.aborted) setBusy(false); }
  }, [initialIndex]);
  useEffect(() => { const controller = new AbortController(); void Promise.resolve().then(() => load(controller.signal)); return () => controller.abort(); }, [load]);
  useEffect(() => { const refresh = () => { void load(); }; window.addEventListener("cms-drafts-changed", refresh); return () => window.removeEventListener("cms-drafts-changed", refresh); }, [load]);
  useEffect(() => {
    const show = (event: Event) => { if ((event as CustomEvent<string>).detail === "selectedWork" && data) { notifyGallery("selected-work-preview", data.draft); setPreview(true); document.querySelector("#work")?.scrollIntoView({ behavior: "smooth" }); } };
    window.addEventListener("cms-preview-draft", show); return () => window.removeEventListener("cms-preview-draft", show);
  }, [data]);
  useEffect(() => {
    const open = (event: Event) => {
      if (!data || busy || mediaBusy || panel || preview) return;
      const selected = (event as CustomEvent<number | undefined>).detail;
      setItems(data.draft); setIndex(typeof selected === "number" ? selected : 0); setPanel("project");
    };
    window.addEventListener("selected-work-edit", open);
    return () => window.removeEventListener("selected-work-edit", open);
  }, [data, busy, mediaBusy, panel, preview]);
  useEffect(() => { if (panel === "project") notifyGallery("selected-work-preview", items.filter((item) => item.image)); }, [items, panel]);
  useEffect(() => {
    if (!panel) return;
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden"; window.dispatchEvent(new Event("hero-editor-open"));
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !pending.current && !mediaBusy) { if (panel === "leave") setPanel("project"); else if (panel === "project" && data && JSON.stringify(itemsRef.current) !== JSON.stringify(data.draft)) setPanel("leave"); else { setItems(data?.draft ?? []); if (data) notifyGallery("selected-work-preview", data.draft); setPanel(null); } return; }
      if (event.key !== "Tab") return;
      const controls = dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])');
      if (!controls?.length) { event.preventDefault(); return; }
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", keydown);
    const prevent = (event: Event) => { if (event.target instanceof Element && !event.target.closest(".hero-editor-dialog")) event.preventDefault(); };
    window.addEventListener("wheel", prevent, { passive: false }); window.addEventListener("touchmove", prevent, { passive: false });
    return () => { document.documentElement.style.overflow = overflow; window.removeEventListener("keydown", keydown); window.removeEventListener("wheel", prevent); window.removeEventListener("touchmove", prevent); previousFocus?.focus({ preventScroll: true }); window.dispatchEvent(new Event("hero-editor-close")); };
  }, [panel, mediaBusy, data]);

  async function command(body: object, name: string) {
    if (pending.current || uncertain) return;
    pending.current = true; setBusy(true); setAction(name); setMessage("");
    try {
      const result = await adminRequest<Data>("/api/admin/selected-work", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      setData(result); setItems(result.draft); notifyGallery("selected-work-preview", result.draft); notifyGallery("selected-work-published", result.published); setPanel(null); setError(false);
      setMessage(name === "publish" ? "Selected work published." : name === "restore" ? "Version restored as a draft." : name === "delete-version" ? "Version deleted; media was retained." : name === "discard" ? "Draft discarded." : "Draft saved.");
    } catch (caught) { setError(true); if (name === "publish" || name === "delete-version") { setUncertain(true); setPanel(null); } setMessage(caught instanceof SessionExpiredError ? caught.message : name === "publish" || name === "delete-version" ? "Could not confirm the result. Reload the editor and check before trying again." : "Unable to complete this action. Please try again."); }
    finally { pending.current = false; setBusy(false); setAction(""); }
  }

  async function history() {
    if (pending.current) return;
    setPanel("history"); setBusy(true); setHistoryError("");
    try { setVersions(await adminRequest<Version[]>("/api/admin/selected-work?history=1")); }
    catch (caught) { setHistoryError(caught instanceof SessionExpiredError ? caught.message : "Unable to load history. Please try again."); }
    finally { setBusy(false); }
  }
  const update = (patch: Partial<SelectedProject>) => setItems((current) => current.map((item, position) => position === index ? { ...item, ...patch } : item));
  const dirty = !!data && JSON.stringify(data.draft) !== JSON.stringify(data.published);
  const unsaved = !!data && JSON.stringify(items) !== JSON.stringify(data.draft);
  const close = () => { if (busy || mediaBusy) return; if (panel === "leave") { setPanel("project"); return; } if (panel === "project" && unsaved) { setPanel("leave"); return; } setItems(data?.draft ?? []); if (data) notifyGallery("selected-work-preview", data.draft); setPanel(null); };
  const save = (event: FormEvent) => {
    event.preventDefault();
    const parsed = selectedProjectsSchema.safeParse(items);
    if (!parsed.success || items.some((item) => !item.title.trim() || !item.image || !item.alt.trim())) { setError(true); setMessage("Add a title, media and description for each project."); return; }
    void command({ action: "save", projects: parsed.data }, "save");
  };
  const move = (from: number, to: number) => setItems((current) => { const next = [...current]; if (to < 0 || to >= next.length) return next; [next[from], next[to]] = [next[to], next[from]]; setIndex(to); return next; });
  return <>
    <FloatingAdminToolbar interactionActive={!!panel || busy || mediaBusy}>
      <div className="hero-editor-bar"><div className="hero-editor-status"><strong>{preview ? "Selected work preview" : "Selected work"}</strong><span>{busy ? <LoadingSpinner compact label="Loading…" /> : uncertain ? "Check current state" : !data ? "Editor unavailable" : unsaved ? "Unsaved changes" : dirty ? "Draft saved" : "Published"}</span>{(!data || uncertain) && !busy && <><button onClick={() => { setPanel(null); void load(); }}>Reload</button>{!data && <button onClick={onExit}>Hero</button>}</>}</div>
        {data && <div className="hero-editor-actions">{preview ? <button disabled={busy} onClick={() => { notifyGallery("selected-work-preview", data.draft); setPreview(false); }}>Return to editing</button> : <button disabled={busy || uncertain || !items.length} onClick={() => { setItems(data.draft); setIndex(0); setPanel("project"); }}>Edit projects</button>}<button disabled={busy} onClick={() => void history()}>History</button><button disabled={busy || unsaved} onClick={() => setDraftManager(true)}>Draft manager</button>{!preview && <button disabled={busy || uncertain || items.length >= 100} onClick={() => { setItems([...items, { title: "", category: "", caption: "", image: "", alt: "", shape: "portrait", featured: true }]); setIndex(items.length); setPanel("project"); }}>Add project</button>}</div>}
      </div>
    </FloatingAdminToolbar>
    {draftManager && <DraftManager onClose={() => setDraftManager(false)} />}
    {message && <Toast message={{ text: message, kind: error ? "error" : "success" }} onDismiss={dismiss} />}
    {panel && <div className="hero-editor-backdrop" onClick={close}><div ref={dialogRef} tabIndex={-1} data-lenis-prevent className="hero-editor-dialog" role="dialog" aria-modal="true" aria-label="Selected work editor" onClick={(event) => event.stopPropagation()}><button type="button" className="hero-editor-close" disabled={busy || mediaBusy} onClick={close} aria-label="Close">×</button>
      {panel === "project" && <form onSubmit={save}><h2>Edit selected work</h2><p>Select a project to edit. Changes are saved as a private draft.</p><div className="work-project-picker">{items.map((item, i) => <button type="button" key={i} disabled={busy || mediaBusy} aria-pressed={i === index} onClick={() => setIndex(i)}>{item.title || `New project ${i + 1}`}</button>)}</div>
        {items[index] && <fieldset className="hero-field-group" disabled={busy || mediaBusy}><legend>Project details</legend><label>Title<input value={items[index].title} maxLength={200} onChange={(event) => update({ title: event.target.value })} /></label><label>Category<input value={items[index].category} maxLength={200} onChange={(event) => update({ category: event.target.value })} /></label><label>Caption<textarea value={items[index].caption} maxLength={3000} onChange={(event) => update({ caption: event.target.value })} /></label><label>Image description<input value={items[index].alt} maxLength={200} onChange={(event) => update({ alt: event.target.value })} /></label><label>Shape<select value={items[index].shape} onChange={(event) => update({ shape: event.target.value as SelectedProject["shape"] })}><option value="portrait">Portrait</option><option value="landscape">Landscape</option><option value="square">Square</option></select></label><label><input type="checkbox" checked={items[index].featured !== false} onChange={(event) => update({ featured: event.target.checked })} /> Show on homepage</label><WorkMediaUpload disabled={busy} onBusyChange={setMediaBusy} onChange={update} /><div className="hero-field-actions"><button type="button" disabled={index === 0} onClick={() => move(index, index - 1)}>Move earlier</button><button type="button" disabled={index === items.length - 1} onClick={() => move(index, index + 1)}>Move later</button><button type="button" className="hero-button-danger" onClick={() => setPanel("remove")}>Remove project</button></div></fieldset>}
        <button type="submit" className="hero-button-primary" disabled={busy || mediaBusy || !unsaved}>{action === "save" ? <LoadingSpinner compact label="Saving…" /> : "Save draft"}</button></form>}
      {panel === "remove" && <><h2>Remove this project?</h2><p>The change stays in your draft until publication. The original media will be retained.</p><div className="hero-confirm-actions"><button onClick={() => setPanel("project")}>Cancel</button><button className="hero-button-danger" onClick={() => { setItems(items.filter((_, i) => i !== index)); setIndex(Math.max(0, index - 1)); setPanel("project"); }}>Remove project</button></div></>}
      {panel === "leave" && <><h2>You have unsaved changes in Selected Work.</h2><div className="hero-confirm-actions"><button onClick={() => setPanel("project")}>Stay and continue editing</button><button onClick={() => { setItems(data?.draft ?? []); if (data) notifyGallery("selected-work-preview", data.draft); setPanel(null); }}>Discard unsaved changes</button><button className="hero-button-primary" disabled={busy} onClick={() => { const parsed = selectedProjectsSchema.safeParse(items); if (!parsed.success) { setPanel("project"); setError(true); setMessage("Add a title, media and description for each project."); return; } void command({ action: "save", projects: parsed.data }, "save"); }}>Save draft and continue</button></div></>}
      {panel === "history" && <><h2>Selected work history</h2>{busy ? <SkeletonLoader /> : historyError ? <><p role="alert">{historyError}</p><button onClick={() => void history()}>Retry</button></> : versions.length ? versions.map((version) => <article className="hero-history-item" key={version.id}><div>{version.projects[0]?.image && <Image unoptimized src={version.projects[0].poster ?? version.projects[0].image} alt="" width={120} height={120} />}</div><div><strong>Version {version.version}</strong>{version.live && <span className="hero-history-live"> ● Currently live</span>}<p>{version.date ? new Date(version.date).toLocaleString() : "Original website"} · {version.author}</p><p>{version.summary}</p><div className="hero-field-actions"><button onClick={() => { notifyGallery("selected-work-preview", version.projects); setPreview(true); setPanel(null); }}>Preview</button>{!version.live && <><button onClick={() => { setTargetId(version.id); setPanel("restore"); }}>Restore as draft</button><button className="hero-button-danger" onClick={() => { setTargetId(version.id); setPanel("delete-version"); }}>Delete</button></>}</div></div></article>) : <p>No earlier versions.</p>}</>}
      {panel === "publish" && <><h2>Publish selected work?</h2><p>Your saved projects will become visible to visitors.</p><button disabled={busy} onClick={() => void command({ action: "publish" }, "publish")}>{busy ? "Publishing…" : "Publish"}</button></>}
      {panel === "discard" && <><h2>Discard selected work draft?</h2><p>The published projects will remain unchanged.</p><button disabled={busy} className="hero-button-danger" onClick={() => void command({ action: "discard" }, "discard")}>{busy ? "Discarding…" : "Discard draft"}</button></>}
      {panel === "restore" && <><h2>Restore this version?</h2><p>This replaces the current draft; the live gallery stays unchanged until publication.</p><button disabled={busy} onClick={() => void command({ action: "restore", id: targetId }, "restore")}>{busy ? "Restoring…" : "Restore as draft"}</button></>}
      {panel === "delete-version" && <><h2>Delete this version?</h2><p>The saved version will be removed. Its media will be retained to protect shared content.</p><button disabled={busy} className="hero-button-danger" onClick={() => void command({ action: "delete-version", id: targetId }, "delete-version")}>{busy ? "Deleting…" : "Delete version"}</button></>}
    </div></div>}
  </>;
}
