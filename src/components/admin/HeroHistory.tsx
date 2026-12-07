"use client";

import Image from "next/image";
import type { HeroContent } from "@/validators/hero.schema";
import { LoadingSpinner } from "./LoadingSpinner";

export type HeroVersion = { id: string; version: number; date: string; author: string; hero: HeroContent; summary: string; note: string; live: boolean; media: { duration?: number; format?: string; name?: string } };

export function HeroHistory({ versions, busy, activeAction, activeTarget, onPreview, onRestore, onDelete }: { versions: HeroVersion[]; busy: boolean; activeAction: string; activeTarget: string; onPreview: (hero: HeroContent) => void; onRestore: (id: string) => void; onDelete: (id: string) => void }) {
  return <><h2>Hero history</h2><p>Preview an earlier version or restore it as a draft.</p>
    {versions.length === 0 && <p className="hero-editor-empty">Published versions will appear here.</p>}
    <div className="hero-history-list">{versions.map((version) => <article className="hero-history-item" key={version.id}>
      <div className="hero-history-image"><Image unoptimized src={version.hero.poster} alt="" fill sizes="120px" /><span>Video</span></div>
      <div><strong>Version {version.version}</strong>{version.live && <span className="hero-history-live"> ● Currently live</span>}<p>{new Date(version.date).toLocaleString()} · {version.author}</p><p>{version.hero.heading} {version.hero.emphasizedHeading}</p><p>{version.summary}</p>{version.note && <p>Note: {version.note}</p>}<small>{version.media.name} · {version.media.format?.toUpperCase()}{version.media.duration ? ` · ${Math.round(version.media.duration)} sec` : ""}</small>
        <div className="hero-field-actions"><button type="button" disabled={busy} onClick={() => onPreview(version.hero)}>Preview</button>{!version.live && <><button type="button" disabled={busy} onClick={() => onRestore(version.id)}>{activeAction === "restore" && activeTarget === version.id ? <LoadingSpinner compact label="Restoring version…" /> : "Restore as draft"}</button><button type="button" className="hero-button-danger" disabled={busy} onClick={() => onDelete(version.id)}>Delete</button></>}</div></div>
    </article>)}</div>
  </>;
}
