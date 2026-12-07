"use client";
import { useState } from "react";
import { DraftManager } from "./DraftManager";
import { FloatingAdminToolbar } from "./FloatingAdminToolbar";

export function SectionToolbar({ name }: { name: string }) {
  const [managerOpen, setManagerOpen] = useState(false);
  return <><FloatingAdminToolbar interactionActive={managerOpen}><div className="hero-editor-bar"><div className="hero-editor-status"><strong>{name}</strong><span>Editing is not available yet</span></div><div className="hero-editor-actions"><button onClick={() => setManagerOpen(true)}>Draft manager</button></div></div></FloatingAdminToolbar>{managerOpen && <DraftManager onClose={() => setManagerOpen(false)} />}</>;
}
