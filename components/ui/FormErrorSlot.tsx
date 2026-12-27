"use client";

interface FormErrorSlotProps {
  readonly message: string | null | undefined;
  readonly id?: string;
  readonly className?: string;
}

/**
 * Emplacement d'erreur réservé dans le DOM (aucun décalage de mise en page / CLS = 0).
 * Le texte est toujours dans une zone de hauteur fixe, simplement révélé en rouge via CSS.
 */
export function FormErrorSlot({
  message,
  id,
  className = "",
}: FormErrorSlotProps) {
  const hasError = Boolean(message && message.trim().length > 0);
  return (
    <p
      id={id}
      role={hasError ? "alert" : undefined}
      aria-live="polite"
      className={`min-h-[1.15rem] text-[11px] leading-snug font-medium text-red-700 transition-opacity duration-150 ${
        hasError ? "opacity-100" : "pointer-events-none opacity-0 select-none"
      } ${className}`}
    >
      {hasError ? message : "\u00A0"}
    </p>
  );
}
