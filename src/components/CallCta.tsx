"use client";

import { useState } from "react";
import { MessageCircleQuestion } from "lucide-react";
import { AskQuestionPanel } from "@/components/AskQuestionForm";

export function CallCta() {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="call-cta"
      role="complementary"
      aria-label="Задать вопрос"
    >
      <AskQuestionPanel open={open} onClose={() => setOpen(false)} />

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="call-cta__button"
        aria-label="Задать вопрос"
        aria-expanded={open}
      >
        <MessageCircleQuestion size={24} />
      </button>
    </div>
  );
}
