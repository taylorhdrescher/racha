"use client";

import { useFormStatus } from "react-dom";
import { buttonClass } from "@/components/ui";

/** Botão de enviar que se desabilita enquanto o formulário é processado. */
export function SubmitButton({
  children,
  pendingText = "Salvando…",
  className = buttonClass,
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingText : children}
    </button>
  );
}
