"use client";

import { useTransition } from "react";
import { deleteExpense } from "@/app/grupos/actions";

export function DeleteExpenseButton({
  groupId,
  expenseId,
  description,
}: {
  groupId: string;
  expenseId: string;
  description: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!confirm(`Apagar a despesa "${description}"?`)) return;
        startTransition(() => deleteExpense(groupId, expenseId));
      }}
      className="text-xs font-medium text-zinc-400 hover:text-red-600 disabled:opacity-50"
      aria-label={`Apagar despesa ${description}`}
    >
      {pending ? "Apagando…" : "Apagar"}
    </button>
  );
}
