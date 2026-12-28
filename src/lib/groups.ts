import "server-only";
import { prisma } from "@/lib/db";
import { computeBalances, suggestTransfers } from "@/lib/money";

/**
 * Consultas de leitura dos grupos.
 * Quem chama estas funções JÁ passou pela DAL (requireUser /
 * requireGroupMember), então aqui só buscamos e organizamos os dados.
 */

export async function listGroupsForUser(userId: string) {
  const groups = await prisma.group.findMany({
    where: { members: { some: { userId } } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      _count: { select: { members: true, expenses: true } },
    },
  });

  return groups.map((group) => ({
    id: group.id,
    name: group.name,
    memberCount: group._count.members,
    expenseCount: group._count.expenses,
  }));
}

export async function getGroupOverview(groupId: string) {
  const group = await prisma.group.findUniqueOrThrow({
    where: { id: groupId },
    select: {
      id: true,
      name: true,
      ownerId: true,
      inviteCode: true,
      members: {
        orderBy: { joinedAt: "asc" },
        // Só o necessário: nunca mandamos e-mail ou dados da sessão
        // de outras pessoas para a tela.
        select: { user: { select: { id: true, name: true } } },
      },
      expenses: {
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        select: {
          id: true,
          description: true,
          amountCents: true,
          date: true,
          paidById: true,
          createdById: true,
          splits: { select: { userId: true, amountCents: true } },
        },
      },
      settlements: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          fromUserId: true,
          toUserId: true,
          amountCents: true,
          createdAt: true,
        },
      },
    },
  });

  const members = group.members.map((m) => m.user);
  const balances = computeBalances(
    members.map((m) => m.id),
    group.expenses,
    group.settlements,
  );

  return {
    id: group.id,
    name: group.name,
    ownerId: group.ownerId,
    inviteCode: group.inviteCode,
    members,
    expenses: group.expenses,
    settlements: group.settlements,
    balances,
    suggestions: suggestTransfers(balances),
    totalSpentCents: group.expenses.reduce((sum, e) => sum + e.amountCents, 0),
  };
}

export type GroupOverview = Awaited<ReturnType<typeof getGroupOverview>>;
