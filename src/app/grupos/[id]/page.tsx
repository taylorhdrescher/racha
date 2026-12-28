import type { Metadata } from "next";
import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { cardClass, secondaryButtonClass } from "@/components/ui";
import { requireGroupMember } from "@/lib/dal";
import { env } from "@/lib/env";
import { getGroupOverview } from "@/lib/groups";
import { formatCents } from "@/lib/money";
import { recordSettlement } from "@/app/grupos/actions";
import { DeleteExpenseButton } from "@/app/grupos/[id]/delete-expense-button";
import { ExpenseForm } from "@/app/grupos/[id]/expense-form";
import { InviteCard } from "@/app/grupos/[id]/invite-card";

export const metadata: Metadata = { title: "Grupo" };

/** Data de hoje no fuso de Brasília, no formato do <input type="date">. */
function todayInBrazil() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(
    new Date(),
  );
}

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
});

export default async function GroupPage({ params }: PageProps<"/grupos/[id]">) {
  const { id } = await params;
  // Porteiro: se a pessoa não for do grupo, a página responde 404.
  const user = await requireGroupMember(id);
  const group = await getGroupOverview(id);

  const nameOf = (userId: string) =>
    userId === user.id
      ? "Você"
      : (group.members.find((m) => m.id === userId)?.name ?? "Alguém");

  const myBalance = group.balances.get(user.id) ?? 0;

  return (
    <div className="space-y-8">
      <div>
        <Link href="/grupos" className="text-sm text-zinc-500 hover:text-zinc-800">
          ← Meus grupos
        </Link>
        <h1 className="mt-2 text-3xl font-bold">{group.name}</h1>
        <p className="mt-1 text-zinc-600">
          {group.members.length} {group.members.length === 1 ? "pessoa" : "pessoas"} ·{" "}
          {formatCents(group.totalSpentCents)} em despesas
        </p>
      </div>

      {/* Resumo do usuário logado */}
      <section
        className={`rounded-2xl p-6 text-white shadow-sm ${
          myBalance > 0 ? "bg-emerald-600" : myBalance < 0 ? "bg-rose-600" : "bg-zinc-700"
        }`}
      >
        <p className="text-sm opacity-90">Sua situação</p>
        <p className="mt-1 text-3xl font-bold">
          {myBalance > 0 && `Você tem ${formatCents(myBalance)} a receber`}
          {myBalance < 0 && `Você deve ${formatCents(-myBalance)}`}
          {myBalance === 0 && "Tudo certo, você não deve nada 🎉"}
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Saldos de todo mundo */}
        <section className={cardClass}>
          <h2 className="font-semibold">Saldos</h2>
          <ul className="mt-3 divide-y divide-zinc-100">
            {group.members.map((member) => {
              const balance = group.balances.get(member.id) ?? 0;
              return (
                <li key={member.id} className="flex items-center justify-between py-2 text-sm">
                  <span>{nameOf(member.id)}</span>
                  <span
                    className={`font-semibold ${
                      balance > 0
                        ? "text-emerald-600"
                        : balance < 0
                          ? "text-rose-600"
                          : "text-zinc-400"
                    }`}
                  >
                    {balance > 0 && "+"}
                    {formatCents(balance)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Como acertar as contas */}
        <section className={cardClass}>
          <h2 className="font-semibold">Como acertar</h2>
          {group.suggestions.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">Ninguém deve nada. 🙌</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {group.suggestions.map((t) => {
                const involvesMe = t.fromUserId === user.id || t.toUserId === user.id;
                return (
                  <li
                    key={`${t.fromUserId}-${t.toUserId}`}
                    className="flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <span>
                      <strong>{nameOf(t.fromUserId)}</strong> paga{" "}
                      <strong>{formatCents(t.amountCents)}</strong> para{" "}
                      <strong>{nameOf(t.toUserId)}</strong>
                    </span>
                    {involvesMe && (
                      <form
                        action={recordSettlement.bind(
                          null,
                          group.id,
                          t.fromUserId,
                          t.toUserId,
                          t.amountCents,
                        )}
                      >
                        <SubmitButton
                          pendingText="Registrando…"
                          className={`${secondaryButtonClass} px-3 py-1 text-xs`}
                        >
                          Marcar como pago
                        </SubmitButton>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className={cardClass}>
        <h2 className="mb-4 font-semibold">Nova despesa</h2>
        <ExpenseForm
          groupId={group.id}
          members={group.members}
          currentUserId={user.id}
          today={todayInBrazil()}
        />
      </section>

      <section className={cardClass}>
        <h2 className="font-semibold">Histórico</h2>
        {group.expenses.length === 0 && group.settlements.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-500">Nenhuma despesa ainda.</p>
        ) : (
          <ul className="mt-3 divide-y divide-zinc-100">
            {group.expenses.map((expense) => {
              const canDelete =
                expense.createdById === user.id || group.ownerId === user.id;
              return (
                <li key={expense.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{expense.description}</p>
                    <p className="text-xs text-zinc-500">
                      {dateFormat.format(expense.date)} · {nameOf(expense.paidById)} pagou ·
                      dividido entre {expense.splits.length}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-semibold">{formatCents(expense.amountCents)}</span>
                    {canDelete && (
                      <DeleteExpenseButton
                        groupId={group.id}
                        expenseId={expense.id}
                        description={expense.description}
                      />
                    )}
                  </div>
                </li>
              );
            })}
            {group.settlements.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-3 text-sm">
                <span className="text-zinc-600">
                  🤝 {nameOf(s.fromUserId)} pagou {nameOf(s.toUserId)}
                </span>
                <span className="font-semibold text-emerald-600">
                  {formatCents(s.amountCents)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <InviteCard
        groupId={group.id}
        inviteUrl={`${env.BETTER_AUTH_URL}/convite/${group.inviteCode}`}
        isOwner={group.ownerId === user.id}
      />
    </div>
  );
}
