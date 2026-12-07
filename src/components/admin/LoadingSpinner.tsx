import { VMLoader } from "@/components/loader/VMLoader";

export function LoadingSpinner({ label = "Loading", compact = false }: { label?: string; compact?: boolean }) {
  return <span className={`loading-indicator${compact ? " loading-indicator--compact" : ""}`} role="status"><VMLoader isLoading variant="inline" /><span>{label}</span></span>;
}
