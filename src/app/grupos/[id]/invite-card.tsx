"use client";

import { useState, useTransition } from "react";
import { cardClass, inputClass, secondaryButtonClass } from "@/components/ui";
import { regenerateInvite } from "@/app/grupos/actions";

export function InviteCard({
  groupId,
  inviteUrl,
  isOwner,
}: {
  groupId: string;
  inviteUrl: string;
  isOwner: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  async function copy() {
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className={cardClass}>
      <h2 className="font-semibold">Convidar pessoas</h2>
      <p className="mt-1 text-sm text-zinc-600">
        Quem abrir este link e tiver conta no Racha entra no grupo.
      </p>
      <div className="mt-3 flex gap-2">
        <input readOnly value={inviteUrl} className={inputClass} aria-label="Link de convite" />
        <button type="button" onClick={copy} className={secondaryButtonClass}>
          {copied ? "Copiado!" : "Copiar"}
        </button>
      </div>
      {isOwner && (
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!confirm("Gerar um link novo? O link atual vai parar de funcionar.")) return;
            startTransition(() => regenerateInvite(groupId));
          }}
          className="mt-3 text-xs font-medium text-zinc-500 hover:text-zinc-800 disabled:opacity-50"
        >
          {pending ? "Gerando…" : "Gerar novo link (invalida o atual)"}
        </button>
      )}
    </section>
  );
}
