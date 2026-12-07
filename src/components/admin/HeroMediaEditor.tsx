"use client";

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import type { HeroContent } from "@/validators/hero.schema";
import { adminRequest, SessionExpiredError } from "./adminRequest";
import { LoadingSpinner } from "./LoadingSpinner";

type UploadSetup = { id: string; cloudName: string; apiKey: string; params: Record<string, string | number>; signature: string; type: "video" };
type UploadResult = { id: string; type: "video"; url: string; poster?: string; width: number; height: number; bytes: number; duration?: number; rotation?: number };
type Stage = "" | "preparing" | "uploading" | "processing" | "rotation" | "poster";

function mediaRequest<T>(body: object, signal: AbortSignal) {
  return adminRequest<T>("/api/admin/media", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
}

function upload(file: File, setup: UploadSetup, signal: AbortSignal, progress: (value: number) => void, processing: () => void) {
  return new Promise<void>((resolve, reject) => {
    const form = new FormData();
    form.set("file", file); form.set("api_key", setup.apiKey); form.set("signature", setup.signature);
    Object.entries(setup.params).forEach(([key, value]) => form.set(key, String(value)));
    const request = new XMLHttpRequest();
    const abort = () => request.abort();
    signal.addEventListener("abort", abort, { once: true });
    request.open("POST", `https://api.cloudinary.com/v1_1/${encodeURIComponent(setup.cloudName)}/video/upload`);
    request.upload.onprogress = (event) => { if (event.lengthComputable) progress(Math.round(event.loaded / event.total * 100)); };
    request.upload.onload = processing;
    request.onload = () => request.status >= 200 && request.status < 300 ? resolve() : reject(new Error("Upload failed"));
    request.onerror = () => reject(new Error("Upload failed"));
    request.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
    request.onloadend = () => signal.removeEventListener("abort", abort);
    request.send(form);
  });
}

function videoDuration(file: File) {
  return new Promise<number>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => { URL.revokeObjectURL(url); resolve(video.duration); };
    video.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Unable to read video")); };
    video.src = url;
  });
}

export function HeroMediaEditor({ hero, saving, onBusyChange, onApply, onNotify }: { hero: HeroContent; saving: boolean; onBusyChange: (busy: boolean) => void; onApply: (hero: HeroContent) => void; onNotify: (message: string, error?: boolean) => void }) {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [retryKind, setRetryKind] = useState<"" | "upload" | "processing">("");
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<Stage>("");
  const [candidate, setCandidate] = useState<UploadResult | null>(null);
  const [fileName, setFileName] = useState("");
  const [posterFrame, setPosterFrame] = useState(0);
  const [appliedFrame, setAppliedFrame] = useState(0);
  const fileRef = useRef<File | null>(null);
  const pendingIdRef = useRef<string | null>(null);
  const uploadConfirmedRef = useRef(false);
  const controllerRef = useRef<AbortController | null>(null);
  const busy = !!stage || saving;

  useEffect(() => () => { controllerRef.current?.abort(); onBusyChange(false); }, [onBusyChange]);
  function begin(nextStage: Stage) {
    if (controllerRef.current || saving) return null;
    const controller = new AbortController(); controllerRef.current = controller;
    setError(""); setStage(nextStage); onBusyChange(true);
    return controller;
  }
  function finish(controller: AbortController) {
    if (controllerRef.current !== controller) return;
    controllerRef.current = null;
    if (!controller.signal.aborted) { setStage(""); onBusyChange(false); }
  }
  function fail(controller: AbortController, caught: unknown, fallback: string) {
    if (controller.signal.aborted) return;
    const text = caught instanceof SessionExpiredError ? caught.message : fallback;
    setError(text); onNotify(text, true);
  }
  async function finishUpload(id: string, controller: AbortController) {
    setStage("processing"); setStatus("Processing and verifying video…");
    const result = await mediaRequest<UploadResult>({ action: "finish", id }, controller.signal);
    if (controller.signal.aborted) return;
    pendingIdRef.current = null; setRetryKind(""); setCandidate(result); setStatus("Video and poster are ready to preview."); onNotify("Upload and video processing completed.");
  }
  async function selectFile(file: File | undefined) {
    if (!file || controllerRef.current || saving) return;
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!["mp4", "mov", "webm"].includes(extension ?? "")) { setError("This video format is not supported."); return; }
    if (file.size > 90 * 1024 * 1024) { setError("The selected file exceeds the allowed upload size of 90 MB."); return; }
    const controller = begin("preparing"); if (!controller) return;
    fileRef.current = file; pendingIdRef.current = null; uploadConfirmedRef.current = false; setRetryKind(""); setCandidate(null); setProgress(0); setPosterFrame(0); setAppliedFrame(0); setFileName(file.name);
    try {
      const duration = await videoDuration(file).catch(() => null);
      if (duration !== null && duration > 120) { setError("Choose a video no longer than two minutes."); return; }
      if (controller.signal.aborted) return;
      setStatus("Preparing upload…");
      const setup = await mediaRequest<UploadSetup>({ action: "prepare", type: "video" }, controller.signal);
      setStage("uploading"); setStatus("Uploading video…");
      await upload(file, setup, controller.signal, setProgress, () => { pendingIdRef.current = setup.id; setStage("processing"); setStatus("Processing video…"); onNotify("Your video is being processed."); });
      pendingIdRef.current = setup.id;
      uploadConfirmedRef.current = true;
      await finishUpload(setup.id, controller);
    } catch (caught) { if (!controller.signal.aborted) setRetryKind(pendingIdRef.current ? "processing" : "upload"); fail(controller, caught, pendingIdRef.current ? uploadConfirmedRef.current ? "Video processing could not be verified. Your original upload has been preserved." : "Upload status is uncertain. Retry verification before uploading again." : "Video upload failed. Check your connection and retry."); }
    finally { finish(controller); }
  }
  async function retry() {
    if (pendingIdRef.current) {
      const controller = begin("processing"); if (!controller) return;
      try { await finishUpload(pendingIdRef.current, controller); }
      catch (caught) { fail(controller, caught, uploadConfirmedRef.current ? "Video processing could not be verified. Your original upload has been preserved." : "Upload status is uncertain. Retry verification or choose the file again."); }
      finally { finish(controller); }
    } else if (fileRef.current) await selectFile(fileRef.current);
  }
  const drop = (event: DragEvent<HTMLLabelElement>) => { event.preventDefault(); if (!busy) void selectFile(event.dataTransfer.files[0]); };
  const choose = (event: ChangeEvent<HTMLInputElement>) => { void selectFile(event.target.files?.[0]); event.target.value = ""; };
  async function rotate(rotation: number) {
    if (!candidate) return;
    const controller = begin("rotation"); if (!controller) return;
    setStatus("Processing rotated video…");
    try { const result = await mediaRequest<UploadResult>({ action: "rotate", id: candidate.id, rotation }, controller.signal); if (!controller.signal.aborted) { setCandidate(result); setPosterFrame(0); setAppliedFrame(0); setStatus("Video processing completed."); onNotify("Video processing completed."); } }
    catch (caught) { fail(controller, caught, "Video processing failed. Your original upload has been preserved."); }
    finally { finish(controller); }
  }
  async function selectPoster() {
    if (!candidate) return;
    if (!Number.isFinite(posterFrame) || posterFrame < 0 || posterFrame >= (candidate.duration ?? 120)) { setError("Choose a frame within the video."); return; }
    const controller = begin("poster"); if (!controller) return;
    setStatus("Generating poster…");
    try { const result = await mediaRequest<{ poster: string }>({ action: "poster", id: candidate.id, rotation: candidate.rotation ?? 0, offset: posterFrame }, controller.signal); if (!controller.signal.aborted) { setCandidate({ ...candidate, poster: result.poster }); setAppliedFrame(posterFrame); setStatus("Poster ready."); onNotify("Poster generated."); } }
    catch (caught) { fail(controller, caught, "Could not generate the poster. Please try again."); }
    finally { finish(controller); }
  }
  return <div className="hero-media-editor"><h2>Hero video</h2><p>Choose a video up to two minutes and 90 MB. Its poster is generated automatically.</p>
    <label className="hero-media-drop" onDragOver={(event) => event.preventDefault()} onDrop={drop}>Drop a file here or choose a file<input disabled={busy} type="file" accept=".mp4,.mov,.webm" onChange={choose} /></label>
    {stage === "uploading" && <progress value={progress} max="100" aria-label="Video upload progress" />}
    {stage && <LoadingSpinner label={stage === "preparing" ? "Preparing upload…" : stage === "uploading" ? `Uploading video… ${progress}%` : stage === "poster" ? "Generating poster…" : "Processing video…"} />}
    {status && !stage && <p role="status">{status}</p>}
    {error && <div className="admin-inline-error" role="alert"><p>{error}</p>{retryKind && !candidate && <button disabled={busy} onClick={() => void retry()}>{retryKind === "processing" ? "Retry processing" : "Retry upload"}</button>}</div>}
    {candidate && <><p>{fileName} · {candidate.width} × {candidate.height} · {(candidate.bytes / 1024 / 1024).toFixed(1)} MB{candidate.duration ? ` · ${Math.round(candidate.duration)} sec` : ""}</p><video key={candidate.url} controls playsInline src={candidate.url} poster={candidate.poster} />
      <div className="hero-rotation-actions"><span>Rotate video</span><button type="button" disabled={busy} onClick={() => void rotate(((candidate.rotation ?? 0) + 270) % 360)}>↶ 90°</button><button type="button" disabled={busy} onClick={() => void rotate(((candidate.rotation ?? 0) + 90) % 360)}>↷ 90°</button><button type="button" disabled={busy} onClick={() => void rotate(((candidate.rotation ?? 0) + 180) % 360)}>180°</button><button type="button" disabled={busy} onClick={() => void rotate(0)}>Reset</button></div>
      <label>Poster frame (seconds)<input type="number" disabled={busy} min={0} max={Math.max(0, (candidate.duration ?? 120) - 0.1)} step="0.1" value={posterFrame} onChange={(event) => setPosterFrame(Number(event.target.value))} /></label><button type="button" disabled={busy} onClick={() => void selectPoster()}>{stage === "poster" ? <LoadingSpinner compact label="Generating…" /> : "Generate poster"}</button>
      <button className="hero-button-primary" disabled={busy || !candidate.poster || posterFrame !== appliedFrame} onClick={() => onApply({ ...hero, video: candidate.url, poster: candidate.poster!, videoMediaId: candidate.id, rotation: (candidate.rotation ?? 0) as 0 | 90 | 180 | 270, posterFrame: appliedFrame })}>{saving ? <LoadingSpinner compact label="Saving draft…" /> : "Use in draft"}</button></>}
  </div>;
}
