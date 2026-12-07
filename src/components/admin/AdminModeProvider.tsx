"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type AdminMode = {
  isAdmin: boolean;
  isEditing: boolean;
  setEditing: (enabled: boolean) => void;
};

const AdminModeContext = createContext<AdminMode | null>(null);

export function AdminModeProvider({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/session", { signal: controller.signal, cache: "no-store" })
      .then((response) => setIsAdmin(response.ok))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const value = useMemo(() => ({
    isAdmin,
    isEditing: isAdmin && editing,
    setEditing: (enabled: boolean) => setEditing(isAdmin && enabled),
  }), [isAdmin, editing]);

  return <AdminModeContext.Provider value={value}>{children}</AdminModeContext.Provider>;
}

export function useAdminMode() {
  const context = useContext(AdminModeContext);
  if (!context) throw new Error("Admin mode must be used within AdminModeProvider.");
  return context;
}
