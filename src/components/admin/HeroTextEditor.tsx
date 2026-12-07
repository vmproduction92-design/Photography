"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { DEFAULT_TEXT_STYLES, heroTextNames, type HeroContent, type HeroTextName } from "@/validators/hero.schema";
import { LoadingSpinner } from "./LoadingSpinner";

const labels: Record<HeroTextName, string> = { eyebrow: "Small heading", heading: "Main heading", emphasizedHeading: "Emphasized heading", description: "Description" };

export function HeroTextEditor({ value, onChange, onSave, busy, defaults = DEFAULT_TEXT_STYLES, title = "Edit hero text", multilineHeading = false, children }: { value: HeroContent; onChange: (hero: HeroContent) => void; onSave: (event: FormEvent) => void; busy: boolean; defaults?: HeroContent["textStyles"]; title?: string; multilineHeading?: boolean; children?: ReactNode }) {
  const [tab, setTab] = useState<"content" | "typography">("content");
  const [confirmReset, setConfirmReset] = useState(false);
  const updateText = (name: HeroTextName, text: string) => onChange({ ...value, [name]: text });
  const updateStyle = (name: HeroTextName, patch: Partial<HeroContent["textStyles"][HeroTextName]>) => onChange({ ...value, textStyles: { ...value.textStyles, [name]: { ...value.textStyles[name], ...patch } } });
  const isModified = (name: HeroTextName) => {
    const current = value.textStyles[name], initial = defaults[name];
    return current.size !== initial.size || current.bold !== initial.bold || current.italic !== initial.italic;
  };
  const resetStyle = (name: HeroTextName) => {
    const { size, bold, italic } = defaults[name];
    updateStyle(name, { size, bold, italic });
  };
  const resetAll = () => {
    const textStyles = { ...value.textStyles };
    for (const name of heroTextNames) {
      const { size, bold, italic } = defaults[name];
      textStyles[name] = { ...textStyles[name], size, bold, italic };
    }
    onChange({ ...value, textStyles });
    setConfirmReset(false);
  };
  return <form onSubmit={onSave} className="hero-text-editor">
    <h2>{title}</h2><p>Change the words and their appearance.</p>
    <div className="hero-editor-tabs" aria-label="Text settings">
      <button type="button" disabled={busy} aria-pressed={tab === "content"} onClick={() => { setConfirmReset(false); setTab("content"); }}>Content</button>
      <button type="button" disabled={busy} aria-pressed={tab === "typography"} onClick={() => setTab("typography")}>Typography</button>
    </div>
    {tab === "content" ? <>
      {heroTextNames.map((name) => <fieldset className="hero-field-group" disabled={busy} key={name}><legend>{labels[name]}</legend>
        <label><span className="sr-only">{labels[name]}</span>{name === "description" || (name === "heading" && multilineHeading) ? <textarea maxLength={name === "description" ? 300 : 80} value={value[name]} onChange={(event) => updateText(name, event.target.value)} /> : <input maxLength={80} value={value[name]} onChange={(event) => updateText(name, event.target.value)} />}</label>
        <div className="hero-field-actions"><button type="button" aria-pressed={!value.textStyles[name].visible} onClick={() => updateStyle(name, { visible: !value.textStyles[name].visible })}>{value.textStyles[name].visible ? "Hide" : "Show"}</button><button type="button" onClick={() => updateText(name, "")}>Clear text</button></div>
      </fieldset>)}
      <fieldset className="hero-field-group" disabled={busy}><legend>Button</legend><label>Button text<input maxLength={40} value={value.ctaLabel} onChange={(event) => onChange({ ...value, ctaLabel: event.target.value })} /></label><label>Button destination<input value={value.ctaUrl} onChange={(event) => onChange({ ...value, ctaUrl: event.target.value })} /></label></fieldset>
    </> : <>
    {heroTextNames.some(isModified) && <div className="hero-typography-reset-all">
      {!confirmReset ? <button type="button" disabled={busy} onClick={() => setConfirmReset(true)}>Reset all typography</button> : <div role="group" aria-label="Confirm typography reset"><span>Reset all typography to its defaults?</span><div className="hero-field-actions"><button type="button" disabled={busy} onClick={() => setConfirmReset(false)}>Cancel</button><button type="button" disabled={busy} onClick={resetAll}>Reset all</button></div></div>}
    </div>}
    {heroTextNames.map((name) => <fieldset className="hero-field-group" disabled={busy} key={name}><legend>{labels[name]}</legend><div className="hero-typography-controls">
      <label>Size (px)<input type="number" min="9" max="180" value={value.textStyles[name].size} onChange={(event) => updateStyle(name, { size: Number(event.target.value) })} /></label>
      <button type="button" aria-label={`Decrease ${labels[name]} size`} onClick={() => updateStyle(name, { size: Math.max(9, value.textStyles[name].size - 1) })}>−</button><button type="button" aria-label={`Increase ${labels[name]} size`} onClick={() => updateStyle(name, { size: Math.min(180, value.textStyles[name].size + 1) })}>+</button>
      <button type="button" aria-pressed={value.textStyles[name].bold} onClick={() => updateStyle(name, { bold: !value.textStyles[name].bold })}><b>Bold</b></button><button type="button" aria-pressed={value.textStyles[name].italic} onClick={() => updateStyle(name, { italic: !value.textStyles[name].italic })}><i>Italic</i></button>
      {isModified(name) && <button type="button" aria-label={`Reset ${labels[name]} typography`} onClick={() => resetStyle(name)}>Reset</button>}
    </div><small>Gotham · sizes adapt to smaller screens</small></fieldset>)}
    </>}
    {tab === "content" && children}
    <button className="hero-button-primary" disabled={busy} type="submit">{busy ? <LoadingSpinner compact label="Saving draft…" /> : "Save draft"}</button>
  </form>;
}
