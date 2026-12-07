"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { DEFAULT_HERO, type HeroContent } from "@/validators/hero.schema";
import { FEATURED_TEXT_STYLES, featuredStorySchema, type FeaturedStory } from "@/validators/featuredStory";
import { FloatingAdminToolbar } from "./FloatingAdminToolbar";
import { DraftManager } from "./DraftManager";
import { HeroTextEditor } from "./HeroTextEditor";
import { WorkMediaUpload } from "./WorkMediaUpload";
import { adminRequest, SessionExpiredError } from "./adminRequest";

type Data = { published: FeaturedStory; draft: FeaturedStory; version: number };
type Version = { id: string; version: number; date: string | null; author: string; summary: string; story: FeaturedStory; live: boolean };
type Panel = "text" | "media" | "history" | "leave" | "restore" | "delete" | null;
const send = (name: string, detail: unknown) => window.dispatchEvent(new CustomEvent(name, { detail }));

export function FeaturedStoryEditor({ initialPreview = false, autoOpen = true }: { initialPreview?: boolean; autoOpen?: boolean }) {
  const [data, setData] = useState<Data | null>(null), [form, setForm] = useState<FeaturedStory | null>(null);
  const [panel, setPanel] = useState<Panel>(null), [previousPanel, setPreviousPanel] = useState<"text" | "media">("text");
  const [history, setHistory] = useState<Version[]>([]), [target, setTarget] = useState("");
  const [busy, setBusy] = useState(true), [mediaBusy, setMediaBusy] = useState(false), [manager, setManager] = useState(false), [preview, setPreview] = useState(initialPreview);
  const [message, setMessage] = useState(""), [uncertain, setUncertain] = useState(false);
  const [canEdit, setCanEdit] = useState(false);
  const dialog = useRef<HTMLDivElement>(null), pending = useRef(false), savedDraft = useRef<FeaturedStory | null>(null);
  useEffect(() => { savedDraft.current = data?.draft ?? null; }, [data]);
  useEffect(() => () => { if (savedDraft.current) send("featured-story-preview", savedDraft.current); }, []);
  const load = useCallback(async (signal?: AbortSignal) => {
    setBusy(true);
    try { const result = await adminRequest<Data>("/api/admin/featured-story", { signal }); if (signal?.aborted) return; setData(result); setForm(result.draft); setUncertain(false); send("featured-story-preview", result.draft); send("featured-story-published", result.published); if (signal && initialPreview) document.querySelector(".feature-zoom")?.scrollIntoView({ behavior: "smooth" }); else if (signal && autoOpen) setPanel("text"); }
    catch (error) { if (!signal?.aborted) setMessage(error instanceof SessionExpiredError ? error.message : "Unable to load Featured Story."); }
    finally { if (!signal?.aborted) setBusy(false); }
  }, [initialPreview, autoOpen]);
  useEffect(() => { const controller = new AbortController(); void Promise.resolve().then(() => load(controller.signal)); return () => controller.abort(); }, [load]);
  useEffect(() => { send("featured-story-preview-mode", preview); return () => { send("featured-story-preview-mode", false); }; }, [preview]);
  useEffect(() => { const refresh = () => void load(); window.addEventListener("cms-drafts-changed", refresh); return () => window.removeEventListener("cms-drafts-changed", refresh); }, [load]);
  useEffect(() => { const show = (event: Event) => { if ((event as CustomEvent<string>).detail === "featuredStory" && data) { send("featured-story-preview", data.draft); setPreview(true); document.querySelector(".feature-zoom")?.scrollIntoView({ behavior: "smooth" }); } }; window.addEventListener("cms-preview-draft", show); return () => window.removeEventListener("cms-preview-draft", show); }, [data]);
  useEffect(() => { const edit = () => { if (data && !busy && !mediaBusy && !panel && !preview && !manager) { setForm(data.draft); setPanel("text"); } }; window.addEventListener("featured-story-edit", edit); return () => window.removeEventListener("featured-story-edit", edit); }, [data, busy, mediaBusy, panel, preview, manager]);
  useEffect(() => {
    const update = () => { const image = document.querySelector<HTMLImageElement>(".feature-zoom__image img"); const section = document.querySelector(".feature-zoom"); const ready = window.matchMedia("(prefers-reduced-motion: reduce)").matches || section?.getAttribute("data-feature-ready") === "true"; setCanEdit(!!ready && !!image?.complete && image.naturalWidth > 0); };
    const frame = requestAnimationFrame(update);
    window.addEventListener("featured-story-ready", update); document.addEventListener("load", update, true); document.addEventListener("error", update, true);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("featured-story-ready", update); document.removeEventListener("load", update, true); document.removeEventListener("error", update, true); };
  }, []);
  const unsaved = !!data && !!form && JSON.stringify(form) !== JSON.stringify(data.draft);
  const dirty = !!data && JSON.stringify(data.draft) !== JSON.stringify(data.published);
  const close = useCallback(() => { if (busy || mediaBusy) return; if (panel === "leave") { setPanel(previousPanel); return; } if ((panel === "text" || panel === "media") && unsaved) { setPreviousPanel(panel); setPanel("leave"); return; } if (data) { setForm(data.draft); send("featured-story-preview", data.draft); } setPanel(null); }, [busy, mediaBusy, panel, previousPanel, unsaved, data]);
  const closeRef = useRef(close);
  useEffect(() => { closeRef.current = close; }, [close]);
  useEffect(() => {
    if (!panel) return;
    const previous = document.documentElement.style.overflow, focus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.documentElement.style.overflow = "hidden"; window.dispatchEvent(new Event("hero-editor-open")); dialog.current?.focus();
    const key = (event: KeyboardEvent) => { if (event.key === "Escape" && !pending.current && !mediaBusy) { closeRef.current(); return; } if (event.key !== "Tab") return; const nodes = dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled])'); if (!nodes?.length) { event.preventDefault(); return; } const first = nodes[0], last = nodes[nodes.length - 1]; if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); } };
    const prevent = (event: Event) => { if (event.target instanceof Node && !dialog.current?.contains(event.target)) event.preventDefault(); };
    window.addEventListener("keydown", key); window.addEventListener("wheel", prevent, { passive: false }); window.addEventListener("touchmove", prevent, { passive: false });
    return () => { document.documentElement.style.overflow = previous; window.removeEventListener("keydown", key); window.removeEventListener("wheel", prevent); window.removeEventListener("touchmove", prevent); focus?.focus({ preventScroll: true }); window.dispatchEvent(new Event("hero-editor-close")); };
  }, [panel, mediaBusy]);
  async function command(body: { action: string; story?: FeaturedStory; id?: string }) {
    if (pending.current || uncertain) return; pending.current = true; setBusy(true); setMessage("");
    try { const result = await adminRequest<Data>("/api/admin/featured-story", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); setData(result); setForm(result.draft); send("featured-story-preview", result.draft); send("featured-story-published", result.published); setPanel(null); setMessage(body.action === "save" ? "Featured Story draft saved." : body.action === "restore" ? "Version restored as a draft." : "Version deleted; media retained."); }
    catch (error) { setMessage(error instanceof SessionExpiredError ? error.message : body.action === "save" ? "Could not save the draft. Your changes are still open; please try again." : "Unable to confirm the result. Reload the editor before retrying."); if (body.action !== "save") { setUncertain(true); setPanel(null); } }
    finally { pending.current = false; setBusy(false); }
  }
  function save(event?: FormEvent) { event?.preventDefault(); const result = featuredStorySchema.safeParse(form); if (!result.success) { setMessage(result.error.issues[0]?.message ?? "Check the entered details."); if (panel === "leave") setPanel(previousPanel); return; } void command({ action: "save", story: result.data }); }
  async function showHistory() { setPanel("history"); setBusy(true); try { setHistory(await adminRequest<Version[]>("/api/admin/featured-story?history=1")); } catch { setMessage("Unable to load history."); } finally { setBusy(false); } }
  const heroValue = form && { ...DEFAULT_HERO, ...form };
  return <><FloatingAdminToolbar interactionActive={!!panel || busy || mediaBusy || manager}><div className="hero-editor-bar"><div className="hero-editor-status"><strong>Featured Story{preview ? " preview" : ""}</strong><span>{busy ? "Loading…" : uncertain ? "Check current state" : !data ? "Editor unavailable" : unsaved ? "Unsaved changes" : dirty ? "Draft saved" : "Published"}</span>{(!data || uncertain) && !busy && <button onClick={() => void load()}>Reload</button>}</div>{data && <div className="hero-editor-actions">{preview ? <button onClick={() => { setPreview(false); send("featured-story-preview", data.draft); }}>Return to editing</button> : <><button disabled={busy || uncertain || !canEdit} onClick={() => { setForm(data.draft); setPanel("text"); }}>Edit text</button><button disabled={busy || uncertain || !canEdit} onClick={() => { setForm(data.draft); setPanel("media"); }}>Edit image</button></>}<button disabled={busy} onClick={() => void showHistory()}>History</button><button disabled={busy || unsaved} onClick={() => setManager(true)}>Draft manager</button></div>}</div></FloatingAdminToolbar>
    {manager && <DraftManager onClose={() => setManager(false)} />}{message && <div role="status" className="hero-editor-toast">{message}<button onClick={() => setMessage("")} aria-label="Dismiss">×</button></div>}
    {panel && <div className="hero-editor-backdrop" onClick={close}><div ref={dialog} tabIndex={-1} data-lenis-prevent role="dialog" aria-modal="true" aria-label="Featured Story editor" className="hero-editor-dialog" onClick={(event) => event.stopPropagation()}><button type="button" className="hero-editor-close" disabled={busy || mediaBusy} onClick={close} aria-label="Close">×</button>
      {panel === "text" && form && heroValue && <HeroTextEditor title="Edit Featured Story" multilineHeading defaults={FEATURED_TEXT_STYLES} value={heroValue} busy={busy} onSave={save} onChange={(value: HeroContent) => { const next = { ...form, eyebrow: value.eyebrow, heading: value.heading, emphasizedHeading: value.emphasizedHeading, description: value.description, ctaLabel: value.ctaLabel, ctaUrl: value.ctaUrl, textStyles: value.textStyles }; setForm(next); send("featured-story-preview", next); }}><label>Project label<input value={form.counter} maxLength={100} onChange={(event) => { const next = { ...form, counter: event.target.value }; setForm(next); send("featured-story-preview", next); }} /></label></HeroTextEditor>}
      {panel === "media" && form && <><h2>Edit featured photograph</h2><Image unoptimized src={form.image} alt={form.imageAlt} width={360} height={220} style={{ maxWidth: "100%", height: "auto" }} /><label>Image description<input value={form.imageAlt} maxLength={200} onChange={(event) => setForm({ ...form, imageAlt: event.target.value })} /></label><WorkMediaUpload imagesOnly disabled={busy} onBusyChange={setMediaBusy} onChange={(asset) => { if (asset.mediaType === "image") setForm({ ...form, image: asset.image, imageMediaId: asset.mediaId }); }} /><button disabled={busy || mediaBusy || !unsaved} onClick={() => save()}>Save draft</button></>}
      {panel === "leave" && <><h2>You have unsaved changes in Featured Story.</h2><div className="hero-confirm-actions"><button onClick={() => setPanel(previousPanel)}>Stay and continue editing</button><button onClick={() => { if (data) { setForm(data.draft); send("featured-story-preview", data.draft); } setPanel(null); }}>Discard unsaved changes</button><button disabled={busy} onClick={() => save()}>Save draft and continue</button></div></>}
      {panel === "history" && <><h2>Featured Story history</h2>{busy ? <p>Loading…</p> : history.map((version) => <article className="hero-history-item" key={version.id}><Image unoptimized src={version.story.image} alt="" width={120} height={120} /><div><strong>Version {version.version}{version.live ? " · Currently live" : ""}</strong><p>{version.date ? new Date(version.date).toLocaleString() : "Original website"} · {version.author}</p><p>{version.summary}</p><div className="hero-field-actions"><button onClick={() => { send("featured-story-preview", version.story); setPreview(true); setPanel(null); }}>Preview</button>{!version.live && <><button onClick={() => { setTarget(version.id); setPanel("restore"); }}>Restore as draft</button><button className="hero-button-danger" onClick={() => { setTarget(version.id); setPanel("delete"); }}>Delete</button></>}</div></div></article>)}</>}
      {(panel === "restore" || panel === "delete") && <><h2>{panel === "restore" ? "Restore this version as a draft?" : "Delete this version?"}</h2><p>{panel === "restore" ? "This replaces the current Featured Story draft. The live story stays unchanged until publication." : "The historical record is removed; its media is retained."}</p><button disabled={busy} onClick={() => setPanel("history")}>Cancel</button><button disabled={busy} onClick={() => void command({ action: panel === "restore" ? "restore" : "delete-version", id: target })}>Confirm</button></>}
    </div></div>}
  </>;
}
