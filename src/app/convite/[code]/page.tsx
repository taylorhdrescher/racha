import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SubmitButton } from "@/components/submit-button";
import { cardClass } from "@/components/ui";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { joinGroup } from "@/app/grupos/actions";

export const metadata: Metadata = { title: "Convite" };

export default async function InvitePage({ params }: PageProps<"/convite/[code]">) {
  const { code } = await params;
  const user = await requireUser();

  const group = await prisma.group.findUnique({
    where: { inviteCode: code },
    select: {
      id: true,
      name: true,
      owner: { select: { name: true } },
      _count: { select: { members: true } },
      members: { where: { userId: user.id }, select: { id: true } },
    },
  });
  if (!group) notFound();

  // Já é do grupo? Vai direto pra ele.
  if (group.members.length > 0) redirect(`/grupos/${group.id}`);

  return (
    <div className={`${cardClass} mx-auto max-w-md text-center`}>
      <div className="text-4xl" aria-hidden>
        ✉️
      </div>
      <h1 className="mt-3 text-2xl font-bold">Você foi convidado!</h1>
      <p className="mt-2 text-zinc-600">
        <strong>{group.owner.name}</strong> te chamou para o grupo{" "}
        <strong>{group.name}</strong> ({group._count.members}{" "}
        {group._count.members === 1 ? "pessoa" : "pessoas"}).
      </p>
      <form action={joinGroup.bind(null, code)} className="mt-6">
        <SubmitButton pendingText="Entrando…">Entrar no grupo</SubmitButton>
      </form>
    </div>
  );
}
