"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { VMLoader } from "./VMLoader";

const ReadyContext = createContext<(() => void) | null>(null);

export function HomeLoadExperience({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [blocked, setBlocked] = useState(true);
  const ready = useCallback(() => setLoading(false), []);
  return <ReadyContext.Provider value={ready}>
    <VMLoader isLoading={loading} onExited={() => setBlocked(false)} />
    <div inert={blocked || undefined}>{children}</div>
  </ReadyContext.Provider>;
}

export function HomeReady() {
  const ready = useContext(ReadyContext);
  useEffect(() => { ready?.(); }, [ready]);
  return null;
}
