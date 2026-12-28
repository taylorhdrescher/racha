"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { inputClass } from "@/components/ui";
import { createGroup } from "@/app/grupos/actions";

export function CreateGroupForm() {
  // useActionState liga o formulário à Server Action e guarda a
  // resposta dela (por exemplo, uma mensagem de erro).
  const [state, formAction] = useActionState(createGroup, undefined);

  return (
    <form action={formAction} className="space-y-2">
      <div className="flex gap-2">
        <label htmlFor="group-name" className="sr-only">
          Nome do grupo
        </label>
        <input
          id="group-name"
          name="name"
          required
          minLength={2}
          maxLength={60}
          placeholder="Ex.: República Toca do Lobo"
          className={inputClass}
        />
        <SubmitButton pendingText="Criando…">Criar grupo</SubmitButton>
      </div>
      {state?.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
    </form>
  );
}
