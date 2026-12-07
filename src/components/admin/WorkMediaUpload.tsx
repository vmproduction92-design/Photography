"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { adminRequest } from "./adminRequest";
import { LoadingSpinner } from "./LoadingSpinner";
import type { SelectedProject } from "@/validators/siteContent";

type Setup = { id: string; cloudName: string; apiKey: string; signature: string; params: Record<string, string | number> };
type Asset = { id: string; type: "image" | "video"; url: string; poster?: string };

export function WorkMediaUpload({ disabled, onBusyChange, onChange, imagesOnly = false }: { disabled: boolean; onBusyChange: (busy: boolean) => void; onChange: (asset: Pick<SelectedProject, "image" | "mediaType" | "mediaId" | "poster">) => void; imagesOnly?: boolean }) {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const running = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => () => { abortRef.current?.abort(); onBusyChange(false); }, [onBusyChange]);
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file || running.current || disabled) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    const type = ["jpg", "jpeg", "png", "webp"].includes(ext ?? "") ? "image" : ["mp4", "mov", "webm"].includes(ext ?? "") ? "video" : null;
    if (!type || (imagesOnly && type !== "image") || file.size > 90 * 1024 * 1024) { setMessage(imagesOnly ? "Choose an image under 90 MB." : "Choose an image or video under 90 MB."); return; }
    const controller = new AbortController(); abortRef.current = controller;
    running.current = true; setLoading(true); onBusyChange(true); setProgress(0); setMessage("Preparing upload…");
    try {
      const setup = await adminRequest<Setup>("/api/admin/media", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "prepare", type }), signal: controller.signal });
      const form = new FormData(); form.set("file", file); form.set("api_key", setup.apiKey); form.set("signature", setup.signature);
      Object.entries(setup.params).forEach(([key, value]) => form.set(key, String(value)));
      await new Promise<void>((resolve, reject) => {
        const request = new XMLHttpRequest(); request.open("POST", `https://api.cloudinary.com/v1_1/${encodeURIComponent(setup.cloudName)}/${type}/upload`);
        const abort = () => request.abort(); controller.signal.addEventListener("abort", abort, { once: true });
        request.upload.onprogress = (value) => { if (value.lengthComputable) setProgress(Math.round(value.loaded / value.total * 100)); };
        request.upload.onload = () => setMessage("Processing media…");
        request.onload = () => request.status >= 200 && request.status < 300 ? resolve() : reject(new Error("Upload failed"));
        request.onerror = () => reject(new Error("Upload failed")); request.onabort = () => reject(new Error("Upload cancelled")); request.onloadend = () => controller.signal.removeEventListener("abort", abort); request.send(form);
      });
      setMessage("Verifying media…");
      const asset = await adminRequest<Asset>("/api/admin/media", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "finish", id: setup.id }), signal: controller.signal });
      onChange({ image: asset.url, mediaType: asset.type, mediaId: asset.id, poster: asset.poster }); setMessage("Media ready. Save the draft to keep it.");
    } catch { if (!controller.signal.aborted) setMessage("Upload or processing failed. Please try again."); }
    finally { running.current = false; abortRef.current = null; if (!controller.signal.aborted) { setLoading(false); onBusyChange(false); } }
  }
  return <div><label>{imagesOnly ? "Replace photograph" : "Replace photograph or video"}<input type="file" accept={imagesOnly ? ".jpg,.jpeg,.png,.webp" : ".jpg,.jpeg,.png,.webp,.mp4,.mov,.webm"} disabled={disabled || loading} onChange={(event) => void upload(event)} /></label>{loading && <><progress max="100" value={progress} aria-label="Upload progress" /><LoadingSpinner compact label={message} /></>}{!loading && message && <p role="status">{message}</p>}</div>;
}
