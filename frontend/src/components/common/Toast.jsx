import { AlertTriangle, CheckCircle2 } from "lucide-react";

export default function Toast({ toast }) {
  if (!toast) return null;

  return (
    <div className={`toast toast-${toast.type}`} role="status">
      {toast.type === "success" ? (
        <CheckCircle2 size={15} />
      ) : (
        <AlertTriangle size={15} />
      )}
      <span>{toast.message}</span>
    </div>
  );
}
