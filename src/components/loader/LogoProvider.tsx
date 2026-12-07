"use client";

import { createContext, useContext, type ReactNode } from "react";

const LogoContext = createContext("");

export function LogoProvider({ svg, children }: { svg: string; children: ReactNode }) {
  return <LogoContext.Provider value={svg}>{children}</LogoContext.Provider>;
}

export function useLogoSvg() {
  return useContext(LogoContext);
}
