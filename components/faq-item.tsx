"use client";

import { useId, useState } from "react";

export function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <div className="faq-item" data-open={open}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {question}<span aria-hidden="true">{open ? "−" : "+"}</span>
        </button>
      </h3>
      <div id={id} className="faq-answer" aria-hidden={!open} inert={!open}>
        <div><p>{answer}</p></div>
      </div>
    </div>
  );
}
