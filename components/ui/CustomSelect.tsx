"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface CustomSelectOption {
  readonly value: string;
  readonly label: string;
}

interface CustomSelectProps {
  readonly options: readonly CustomSelectOption[];
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly placeholder?: string;
  readonly className?: string;
  readonly buttonClassName?: string;
  readonly ariaLabel?: string;
}

export function CustomSelect({
  options,
  value,
  onChange,
  placeholder = "Sélectionner…",
  className = "",
  buttonClassName = "h-10 px-3 text-sm",
  ariaLabel,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  const activeOption = options.find((opt) => opt.value === value);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 border border-cg-shellstone bg-cg-white text-left font-medium text-cg-ink transition-colors hover:border-cg-royale focus:border-cg-royale focus:outline-none ${buttonClassName}`}
      >
        <span className="truncate">{activeOption?.label ?? placeholder}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-cg-royale transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 left-0 z-40 mt-1 max-h-60 overflow-y-auto border border-cg-royale bg-cg-white shadow-lg">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors ${
                  isSelected
                    ? "bg-cg-royale font-semibold text-cg-white"
                    : "text-cg-ink hover:bg-cg-swan hover:text-cg-royale"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-cg-quicksand" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
