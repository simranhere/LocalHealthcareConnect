import { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";

// Small floating toast
export default function useToast() {
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);
  const node = toast ? (
    <div className="fixed bottom-6 left-1/2 z-[100] -translate-x-1/2">
      <div className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${toast.type === "success" ? "bg-ink" : "bg-danger"}`}>
        {toast.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />} {toast.text}
      </div>
    </div>
  ) : null;
  return {
    toastNode: node,
    success: (text: string) => setToast({ type: "success", text }),
    error: (text: string) => setToast({ type: "error", text }),
  };
}

