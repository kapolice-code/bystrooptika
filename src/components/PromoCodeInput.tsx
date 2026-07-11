"use client";

import { useState } from "react";
import { Tag, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

type PromoCodeInputProps = {
  onApply: (code: string | null) => void;
  className?: string;
};

export function PromoCodeInput({ onApply, className }: PromoCodeInputProps) {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<"idle" | "valid" | "invalid">("idle");
  const [message, setMessage] = useState("");

  async function handleApply() {
    if (!code.trim()) return;

    const res = await fetch("/api/promo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: code.trim() }),
    });

    const data = await res.json();

    if (data.valid) {
      setStatus("valid");
      setMessage(data.description);
      onApply(code.trim());
    } else {
      setStatus("invalid");
      setMessage("Промокод не найден");
      onApply(null);
    }
  }

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Tag className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setStatus("idle");
            }}
            onKeyDown={(e) => e.key === "Enter" && handleApply()}
            placeholder="Промокод"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100 transition-all"
          />
        </div>
        <button
          onClick={handleApply}
          className="rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-medium text-ink hover:bg-slate-200 transition-colors"
        >
          Применить
        </button>
      </div>
      {status !== "idle" && (
        <p
          className={cn(
            "flex items-center gap-1.5 text-xs font-medium",
            status === "valid" ? "text-emerald-600" : "text-red-500",
          )}
        >
          {status === "valid" ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <X className="h-3.5 w-3.5" />
          )}
          {message}
        </p>
      )}
    </div>
  );
}
