"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { sanitizeHtml } from "@/lib/sanitizeHtml";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Download,
  FilePlus2,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  Palette,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Trash2,
  Underline,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Logo } from "@/components/Logo";

interface CompteRenduDocumentEditorProps {
  readonly title?: string;
  readonly initialHtml: string;
  readonly clientName?: string | null;
  readonly onChange: (serializedContent: string) => void;
}

const TEXT_COLORS = [
  { label: "Noir", value: "#1A1917" },
  { label: "Gris foncé", value: "#59544E" },
  { label: "Royale Blue", value: "#0F234D" },
  { label: "Sapphire", value: "#3B5284" },
  { label: "Quicksand", value: "#A68A4C" },
  { label: "Rouge", value: "#B91C1C" },
  { label: "Vert", value: "#15803D" },
];

const HIGHLIGHT_COLORS = [
  { label: "Aucun", value: "transparent" },
  { label: "Sable", value: "#F5F3EE" },
  { label: "Or pâle", value: "#FEF08A" },
  { label: "Bleu pâle", value: "#DBEAFE" },
  { label: "Vert pâle", value: "#DCFCE7" },
  { label: "Rose pâle", value: "#FCE7F3" },
];

const FONT_SIZES = [10, 11, 12, 14, 15, 18, 20, 24, 28, 32, 36, 48];
const ZOOM_STEPS = [75, 90, 100, 115, 125];

function parsePages(raw: string): string[] {
  if (raw.startsWith('{"cgPages":true,')) {
    try {
      const parsed = JSON.parse(raw) as { cgPages?: boolean; pages?: unknown };
      if (parsed.cgPages && Array.isArray(parsed.pages) && parsed.pages.length > 0) {
        return parsed.pages.map((p) => (typeof p === "string" ? p : ""));
      }
    } catch {
      // Fallback page unique
    }
  }
  return [raw];
}

function serializePages(pages: string[]): string {
  if (pages.length <= 1) return pages[0] ?? "";
  return JSON.stringify({ cgPages: true, pages });
}

function isHtmlEmpty(html: string): boolean {
  return (
    html
      .replace(/<[^>]*>/g, "")
      .replace(/\u200B/g, "")
      .trim().length === 0 && !html.includes("<li")
  );
}

export default function CompteRenduDocumentEditor({
  title = "Compte-rendu",
  initialHtml,
  clientName,
  onChange,
}: CompteRenduDocumentEditorProps) {
  const [pages, setPages] = useState<string[]>(() => parsePages(initialHtml));
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [openMenu, setOpenMenu] = useState<"color" | "highlight" | null>(null);
  const [selectedSize, setSelectedSize] = useState(15);
  const [printPages, setPrintPages] = useState<string[] | null>(null);

  const pageRefs = useRef<Array<HTMLDivElement | null>>([]);
  const pagesDataRef = useRef<string[]>(pages);
  const pendingFocusIndexRef = useRef<number | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    pages.forEach((html, idx) => {
      const el = pageRefs.current[idx];
      if (el && el.dataset.initialized !== "true") {
        el.innerHTML = html;
        el.dataset.initialized = "true";
      }
    });

    if (pendingFocusIndexRef.current !== null) {
      const target = pageRefs.current[pendingFocusIndexRef.current];
      pendingFocusIndexRef.current = null;
      if (target) {
        target.focus();
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [pages]);

  useEffect(() => {
    if (!openMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [openMenu]);

  function syncPageHtml(idx: number) {
    const el = pageRefs.current[idx];
    if (!el) return;
    const nextPages = [...pagesDataRef.current];
    nextPages[idx] = el.innerHTML;
    pagesDataRef.current = nextPages;
    setPages(nextPages);
    onChange(serializePages(nextPages));
  }

  function insertNewPageAfter(idx: number) {
    const nextPages = [...pagesDataRef.current];
    nextPages.splice(idx + 1, 0, "");
    pagesDataRef.current = nextPages;
    pendingFocusIndexRef.current = idx + 1;
    setActivePageIndex(idx + 1);
    setPages(nextPages);
    onChange(serializePages(nextPages));
  }

  function removePageAt(idx: number) {
    if (pagesDataRef.current.length <= 1) return;
    const nextPages = pagesDataRef.current.filter((_, i) => i !== idx);
    pagesDataRef.current = nextPages;
    pageRefs.current.forEach((el) => {
      if (el) delete el.dataset.initialized;
    });
    const nextFocus = Math.max(0, idx - 1);
    pendingFocusIndexRef.current = nextFocus;
    setActivePageIndex(nextFocus);
    setPages(nextPages);
    onChange(serializePages(nextPages));
  }

  function exec(command: string, value?: string) {
    const el = pageRefs.current[activePageIndex] ?? pageRefs.current[0];
    if (!el) return;
    el.focus();
    document.execCommand(command, false, value);
    syncPageHtml(activePageIndex);
  }

  function handleSizeChange(sizePx: number) {
    setSelectedSize(sizePx);
    const editor = pageRefs.current[activePageIndex] ?? pageRefs.current[0];
    if (!editor) return;
    editor.focus();

    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) {
      document.execCommand("fontSize", false, "7");
      const fonts = editor.querySelectorAll('font[size="7"]');
      fonts.forEach((fontEl) => {
        const span = document.createElement("span");
        span.style.fontSize = `${sizePx}px`;
        span.innerHTML = fontEl.innerHTML;
        fontEl.replaceWith(span);
      });
    } else {
      const span = document.createElement("span");
      span.style.fontSize = `${sizePx}px`;
      span.appendChild(document.createTextNode("\u200B"));
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        range.insertNode(span);
        const nextRange = document.createRange();
        nextRange.setStart(span.firstChild!, 1);
        nextRange.collapse(true);
        selection.removeAllRanges();
        selection.addRange(nextRange);
      } else {
        editor.appendChild(span);
      }
    }
    syncPageHtml(activePageIndex);
  }

  function changeZoom(delta: number) {
    const idx = ZOOM_STEPS.indexOf(zoom);
    const nextIdx = Math.min(Math.max(idx + delta, 0), ZOOM_STEPS.length - 1);
    setZoom(ZOOM_STEPS[nextIdx]);
  }

  function handleExportPdf() {
    const snapshot = pagesDataRef.current.map((fallback, idx) => {
      const el = pageRefs.current[idx];
      return el ? el.innerHTML : fallback;
    });
    const prevTitle = document.title;
    document.title = title.trim() || "Compte-rendu";
    setPrintPages(snapshot);
    document.body.classList.add("printing-moodboard");

    const cleanup = () => {
      document.body.classList.remove("printing-moodboard");
      document.title = prevTitle;
      setPrintPages(null);
      window.removeEventListener("afterprint", cleanup);
    };

    window.addEventListener("afterprint", cleanup);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-cg-swan">
      {/* BARRE D'OUTILS TRAITEMENT DE TEXTE (Charte CG Audiovisuel) */}
      <div
        ref={toolbarRef}
        className="flex shrink-0 flex-wrap items-center gap-1 border-b border-cg-shellstone bg-cg-white px-3 py-2"
      >
        <div className="flex items-center gap-0.5 border-r border-cg-shellstone pr-2">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("undo");
            }}
            title="Annuler"
            className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale"
          >
            <Undo2 size={14} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("redo");
            }}
            title="Rétablir"
            className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale"
          >
            <Redo2 size={14} />
          </button>
        </div>

        <div className="border-r border-cg-shellstone pr-2">
          <CustomSelect
            value={String(selectedSize)}
            onChange={(val) => handleSizeChange(Number(val))}
            ariaLabel="Taille de police"
            className="w-16"
            buttonClassName="h-7 px-2 text-xs tabular-nums bg-cg-swan/50"
            options={FONT_SIZES.map((s) => ({ value: String(s), label: String(s) }))}
          />
        </div>

        <div className="flex items-center gap-0.5 border-r border-cg-shellstone pr-2">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("bold");
            }}
            title="Gras"
            className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale"
          >
            <Bold size={14} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("italic");
            }}
            title="Italique"
            className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale"
          >
            <Italic size={14} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("underline");
            }}
            title="Souligné"
            className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale"
          >
            <Underline size={14} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("strikeThrough");
            }}
            title="Barré"
            className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale"
          >
            <Strikethrough size={14} />
          </button>
        </div>

        {/* Couleur texte & Surlignage */}
        <div className="relative flex items-center gap-0.5 border-r border-cg-shellstone pr-2">
          <div className="relative">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                setOpenMenu((prev) => (prev === "color" ? null : "color"));
              }}
              title="Couleur du texte"
              className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale"
            >
              <Palette size={14} />
            </button>
            {openMenu === "color" && (
              <div className="absolute top-full left-0 z-30 mt-1.5 flex items-center gap-1.5 border border-cg-royale bg-cg-white p-2 shadow-lg">
                {TEXT_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    title={c.label}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      exec("foreColor", c.value);
                      setOpenMenu(null);
                    }}
                    className="h-5 w-5 rounded-full border border-cg-shellstone transition-transform hover:scale-110"
                    style={{ backgroundColor: c.value }}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                setOpenMenu((prev) =>
                  prev === "highlight" ? null : "highlight"
                );
              }}
              title="Surligner"
              className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale"
            >
              <Highlighter size={14} />
            </button>
            {openMenu === "highlight" && (
              <div className="absolute top-full left-0 z-30 mt-1.5 flex items-center gap-1.5 border border-cg-royale bg-cg-white p-2 shadow-lg">
                {HIGHLIGHT_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    title={c.label}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      exec("hiliteColor", c.value);
                      setOpenMenu(null);
                    }}
                    className="flex h-5 w-5 items-center justify-center rounded-full border border-cg-shellstone text-[10px] text-cg-ink transition-transform hover:scale-110"
                    style={{
                      backgroundColor:
                        c.value === "transparent" ? "#FFFFFF" : c.value,
                    }}
                  >
                    {c.value === "transparent" ? "×" : ""}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Alignement */}
        <div className="flex items-center gap-0.5 border-r border-cg-shellstone pr-2">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("justifyLeft");
            }}
            title="Aligner à gauche"
            className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale"
          >
            <AlignLeft size={14} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("justifyCenter");
            }}
            title="Centrer"
            className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale"
          >
            <AlignCenter size={14} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("justifyRight");
            }}
            title="Aligner à droite"
            className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale"
          >
            <AlignRight size={14} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("justifyFull");
            }}
            title="Justifier"
            className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale"
          >
            <AlignJustify size={14} />
          </button>
        </div>

        {/* Listes & Effacer formatage */}
        <div className="flex items-center gap-0.5 border-r border-cg-shellstone pr-2">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("insertUnorderedList");
            }}
            title="Liste à puces"
            className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale"
          >
            <List size={14} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("insertOrderedList");
            }}
            title="Liste numérotée"
            className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale"
          >
            <ListOrdered size={14} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec("removeFormat");
            }}
            title="Effacer la mise en forme"
            className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale"
          >
            <RemoveFormatting size={14} />
          </button>
        </div>

        {/* Ajouter une page */}
        <div className="flex items-center gap-1 border-r border-cg-shellstone pr-2">
          <button
            type="button"
            onClick={() => insertNewPageAfter(activePageIndex)}
            title="Nouvelle page (Ctrl + Entrée)"
            className="inline-flex items-center gap-1 border border-cg-royale/30 bg-cg-royale/10 px-2.5 py-1 text-[11px] font-semibold text-cg-royale transition-colors hover:bg-cg-royale hover:text-cg-white"
          >
            <FilePlus2 size={13} />
            <span className="hidden sm:inline">Page</span>
          </button>
        </div>

        {/* Zoom & Export PDF A4 */}
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => changeZoom(-1)}
            disabled={zoom <= ZOOM_STEPS[0]}
            title="Dézoomer"
            className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale disabled:opacity-35"
          >
            <ZoomOut size={14} />
          </button>
          <span className="w-10 text-center text-[11px] font-medium text-cg-muted tabular-nums">
            {zoom}%
          </span>
          <button
            type="button"
            onClick={() => changeZoom(1)}
            disabled={zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
            title="Zoomer"
            className="p-1.5 text-cg-muted transition-colors hover:bg-cg-swan hover:text-cg-royale disabled:opacity-35"
          >
            <ZoomIn size={14} />
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            title="Imprimer / Exporter en PDF (format A4)"
            aria-label="Imprimer ou exporter en PDF"
            className="ml-1 border border-cg-royale bg-cg-royale p-1.5 text-cg-white transition-colors hover:bg-cg-sapphire"
          >
            <Download size={14} />
          </button>
        </div>
      </div>

      {/* FEUILLES BLANCHES A4 MULTI-PAGES (794×1123px) */}
      <div className="flex min-h-0 flex-1 flex-col items-center gap-6 overflow-x-hidden overflow-y-auto p-4 sm:p-8">
        {pages.map((pageHtml, idx) => {
          const empty = isHtmlEmpty(pageHtml);
          return (
            <div
              key={idx}
              className="relative flex min-h-[1123px] w-full max-w-[794px] shrink-0 flex-col border border-cg-shellstone bg-cg-white text-cg-ink shadow-md transition-all duration-150"
              style={{ zoom: `${zoom}%` }}
            >
              {idx === 0 ? (
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-cg-shellstone px-7 pt-7 pb-4 select-none sm:px-12">
                  <Logo />

                  {clientName && (
                    <div className="text-right">
                      <span className="block text-[9px] font-semibold tracking-[0.2em] text-cg-muted uppercase">
                        Client dédié
                      </span>
                      <span className="text-xs font-semibold text-cg-black sm:text-sm">
                        {clientName}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex shrink-0 items-center justify-between border-b border-cg-shellstone/60 px-7 pt-5 pb-2 text-[10px] text-cg-muted select-none sm:px-12">
                  <span>{title}</span>
                  {pages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePageAt(idx)}
                      title="Supprimer cette page"
                      className="inline-flex items-center gap-1 text-red-600 hover:text-red-800"
                    >
                      <Trash2 size={11} />
                      Supprimer la page
                    </button>
                  )}
                </div>
              )}

              <div className="relative flex flex-1 flex-col">
                {empty && (
                  <span className="pointer-events-none absolute top-8 left-7 text-sm text-cg-muted/60 select-none sm:left-12">
                    {idx === 0
                      ? "Rédigez votre compte-rendu… (Ctrl + Entrée pour ajouter une page)"
                      : `Page ${idx + 1} — continuez votre document…`}
                  </span>
                )}
                <div
                  ref={(el) => {
                    pageRefs.current[idx] = el;
                  }}
                  dir="ltr"
                  contentEditable
                  suppressContentEditableWarning
                  onFocus={() => setActivePageIndex(idx)}
                  onInput={() => syncPageHtml(idx)}
                  onBlur={() => syncPageHtml(idx)}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                      e.preventDefault();
                      insertNewPageAfter(idx);
                    }
                  }}
                  className="w-full flex-1 px-7 py-7 text-[15px] leading-relaxed break-words focus:outline-none sm:px-12 sm:py-8 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6 [&_li]:my-1"
                />
              </div>

              <div className="flex shrink-0 items-center justify-end px-7 pt-3 pb-6 text-[11px] text-cg-muted tabular-nums select-none sm:px-12">
                <span>
                  Page {idx + 1} / {pages.length}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* PORTAIL D'IMPRESSION / EXPORT PDF A4 */}
      {printPages &&
        typeof document !== "undefined" &&
        createPortal(
          <div id="moodboard-print-portal" className="hidden">
            {printPages.map((html, idx) => (
              <div key={idx} className="moodboard-print-page">
                {idx === 0 ? (
                  <div className="flex shrink-0 items-center justify-between gap-3 border-b border-cg-shellstone px-12 pt-9 pb-4">
                    <Logo />
                    {clientName && (
                      <div className="text-right">
                        <span className="block text-[9px] font-semibold tracking-[0.2em] text-cg-muted uppercase">
                          Client dédié
                        </span>
                        <span className="text-sm font-semibold text-cg-black">
                          {clientName}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="shrink-0 border-b border-cg-shellstone/60 px-12 pt-6 pb-2 text-[10px] text-cg-muted">
                    {title}
                  </div>
                )}

                <div
                  className="flex-1 px-12 py-8 text-[15px] leading-relaxed break-words [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6 [&_li]:my-1"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }}
                />

                <div className="flex shrink-0 items-center justify-end px-12 pt-3 pb-7 text-[11px] text-cg-muted tabular-nums">
                  <span>
                    Page {idx + 1} / {printPages.length}
                  </span>
                </div>
              </div>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}
