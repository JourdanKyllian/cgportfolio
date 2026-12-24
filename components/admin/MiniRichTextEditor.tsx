"use client";

import { useEffect, useRef } from "react";
import { Bold, Italic, List, Underline } from "lucide-react";

interface MiniRichTextEditorProps {
  readonly value: string;
  readonly onChange: (html: string) => void;
  readonly placeholder?: string;
  readonly minHeight?: string;
}

export function MiniRichTextEditor({
  value,
  onChange,
  placeholder = "Rédigez votre texte…",
  minHeight = "160px",
}: MiniRichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (!initializedRef.current) {
      el.innerHTML = value || "";
      initializedRef.current = true;
    } else if (document.activeElement !== el && el.innerHTML !== value) {
      el.innerHTML = value || "";
    }
  }, [value]);

  const exec = (command: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false);
    onChange(el.innerHTML);
  };

  const isEmpty =
    !value ||
    (value.replace(/<[^>]*>/g, "").replace(/\u200B/g, "").trim().length === 0 &&
      !value.includes("<li"));

  return (
    <div className="overflow-hidden border border-cg-shellstone bg-cg-white focus-within:border-cg-royale">
      <div className="flex items-center gap-0.5 border-b border-cg-shellstone/70 bg-cg-swan/50 px-2 py-1.5">
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("bold");
          }}
          title="Gras"
          className="p-1.5 text-cg-muted transition-colors hover:bg-cg-white hover:text-cg-royale"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("italic");
          }}
          title="Italique"
          className="p-1.5 text-cg-muted transition-colors hover:bg-cg-white hover:text-cg-royale"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("underline");
          }}
          title="Souligné"
          className="p-1.5 text-cg-muted transition-colors hover:bg-cg-white hover:text-cg-royale"
        >
          <Underline className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("insertUnorderedList");
          }}
          title="Liste à puces"
          className="p-1.5 text-cg-muted transition-colors hover:bg-cg-white hover:text-cg-royale"
        >
          <List className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="relative">
        {isEmpty && (
          <span className="pointer-events-none absolute top-3 left-3.5 text-sm text-cg-muted/60 select-none">
            {placeholder}
          </span>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={() => onChange(editorRef.current?.innerHTML ?? "")}
          onBlur={() => onChange(editorRef.current?.innerHTML ?? "")}
          style={{ minHeight }}
          className="w-full px-3.5 py-3 text-sm leading-relaxed text-cg-ink break-words focus:outline-none [&_ul]:list-disc [&_ul]:pl-5"
        />
      </div>
    </div>
  );
}
