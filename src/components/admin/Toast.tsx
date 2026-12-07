"use client";

import { useEffect } from "react";

export type ToastKind = "success" | "error" | "warning" | "info";
export type ToastMessage = { text: string; kind: ToastKind };
const icons: Record<ToastKind, string> = { success: "✓", error: "!", warning: "!", info: "i" };

export function Toast({ message, onDismiss }: { message: ToastMessage; onDismiss: () => void }) {
  useEffect(() => {
    if (message.kind === "error" || message.kind === "warning") return;
    const timer = window.setTimeout(onDismiss, 6500);
    return () => window.clearTimeout(timer);
  }, [message.kind, message.text, onDismiss]);
  return <div className={`hero-editor-toast toast--${message.kind}`} role={message.kind === "error" ? "alert" : "status"}><span className="toast-icon" aria-hidden="true">{icons[message.kind]}</span><span>{message.text}</span><button type="button" aria-label="Dismiss notification" onClick={onDismiss}>×</button></div>;
}
