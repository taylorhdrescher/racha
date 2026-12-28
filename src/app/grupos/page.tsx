import type { Metadata } from "next";
import Link from "next/link";
import { cardClass } from "@/components/ui";
import { requireUser } from "@/lib/dal";
import { listGroupsForUser } from "@/lib/groups";
import { CreateGroupForm } from "@/app/grupos/create-group-form";

export const metadata: Metadata = { title: "Meus grupos" };

export default async function GroupsPage() {
  const user = await requireUser();
  const groups = await listGroupsForUser(user.id);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Olá, {user.name.split(" ")[0]} 👋</h1>
        <p className="mt-1 text-zinc-600">Seus grupos de despesas.</p>
      </div>

      <section className={cardClass}>
        <h2 className="mb-3 font-semibold">Novo grupo</h2>
        <CreateGroupForm />
      </section>

      {groups.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-zinc-500">
          Você ainda não está em nenhum grupo. Crie um acima ou peça o link de
          convite para alguém.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {groups.map((group) => (
            <li key={group.id}>
              <Link
                href={`/grupos/${group.id}`}
                className={`${cardClass} block transition hover:border-emerald-400 hover:shadow-md`}
              >
                <h3 className="font-semibold">{group.name}</h3>
                <p className="mt-1 text-sm text-zinc-500">
                  {group.memberCount} {group.memberCount === 1 ? "pessoa" : "pessoas"} ·{" "}
                  {group.expenseCount} {group.expenseCount === 1 ? "despesa" : "despesas"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
