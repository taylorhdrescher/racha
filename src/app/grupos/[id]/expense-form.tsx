"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { inputClass, labelClass } from "@/components/ui";
import { addExpense } from "@/app/grupos/actions";

type Member = { id: string; name: string };

export function ExpenseForm({
  groupId,
  members,
  currentUserId,
  today,
}: {
  groupId: string;
  members: Member[];
  currentUserId: string;
  today: string;
}) {
  // `.bind` "pré-preenche" o primeiro argumento da action (o ID do grupo).
  const [state, formAction] = useActionState(addExpense.bind(null, groupId), undefined);

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="description" className={labelClass}>
            Descrição
          </label>
          <input
            id="description"
            name="description"
            required
            maxLength={100}
            placeholder="Ex.: Mercado do mês"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="amount" className={labelClass}>
            Valor (R$)
          </label>
          <input
            id="amount"
            name="amount"
            required
            inputMode="decimal"
            placeholder="0,00"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="date" className={labelClass}>
            Data
          </label>
          <input
            id="date"
            name="date"
            type="date"
            required
            defaultValue={today}
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="paidById" className={labelClass}>
            Quem pagou
          </label>
          <select
            id="paidById"
            name="paidById"
            defaultValue={currentUserId}
            className={inputClass}
          >
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
                {member.id === currentUserId ? " (você)" : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset>
        <legend className={labelClass}>Dividir igualmente entre</legend>
        <div className="flex flex-wrap gap-2">
          {members.map((member) => (
            <label
              key={member.id}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm has-checked:border-emerald-500 has-checked:bg-emerald-50"
            >
              <input
                type="checkbox"
                name="participantIds"
                value={member.id}
                defaultChecked
                className="accent-emerald-600"
              />
              {member.name}
            </label>
          ))}
        </div>
      </fieldset>

      {state?.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state?.success && (
        <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {state.success}
        </p>
      )}

      <SubmitButton pendingText="Adicionando…">Adicionar despesa</SubmitButton>
    </form>
  );
}
