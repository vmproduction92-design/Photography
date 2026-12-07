"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAdminMode } from "@/components/admin/AdminModeProvider";
import "./site-header-admin.css";

const navigation = [
  ["Home", "#home"],
  ["Work", "#work"],
  ["About", "#about"],
] as const;

export function SiteHeader() {
  const [isOpen, setIsOpen] = useState(false);
  const { isAdmin, isEditing, setEditing } = useAdminMode();
  const closeMenu = () => setIsOpen(false);

  return <header className="site-header">
    <a className="brand" href="#home" aria-label="Meraj Visuals home"><Image src="/media/Logo/VM Logo.png" alt="Meraj Visuals" width={34} height={34} /></a>
    <button className="menu-toggle" type="button" onClick={() => setIsOpen((value) => !value)} aria-expanded={isOpen}>{isOpen ? "Close" : "Menu"}</button>
    <nav className={`site-nav ${isOpen ? "is-open" : ""}`} aria-label="Main navigation">
      {navigation.map(([label, href]) => <a key={href} href={href} onClick={closeMenu}>{label}</a>)}
      <a className="nav-contact" href="#contact" onClick={closeMenu}>Let&apos;s talk</a>
      {isAdmin && <>
        <Link href="/admin/dashboard" onClick={closeMenu}>Dashboard</Link>
        <button className="admin-mode-toggle" type="button" aria-pressed={isEditing} aria-label={`Editing mode: ${isEditing ? "Edit" : "Normal"}`} onClick={() => setEditing(!isEditing)}>
          <span className={!isEditing ? "is-active" : undefined}>Normal</span><span className={isEditing ? "is-active" : undefined}>Edit</span>
        </button>
      </>}
    </nav>
  </header>;
}
