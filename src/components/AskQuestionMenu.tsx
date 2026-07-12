"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, MessageCircleQuestion } from "lucide-react";
import { AskQuestionPanel } from "@/components/AskQuestionForm";

export function AskQuestionMenu() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  return (
    <div className="ask-menu" ref={wrapRef}>
      <button
        type="button"
        className="ask-menu__toggle"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <MessageCircleQuestion size={16} />
        <span>Задать вопрос</span>
        <ChevronDown
          size={14}
          className={`ask-menu__chevron${open ? " ask-menu__chevron--open" : ""}`}
        />
      </button>
      <AskQuestionPanel
        open={open}
        onClose={() => setOpen(false)}
        compact
      />
    </div>
  );
}
