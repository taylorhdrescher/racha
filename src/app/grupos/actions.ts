"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireGroupMember, requireUser } from "@/lib/dal";
import { generateInviteCode } from "@/lib/invite";
import { splitEvenly } from "@/lib/money";
import {
  expenseSchema,
  firstError,
  groupSchema,
  settlementSchema,
} from "@/lib/validation";

/**
 * Server Actions: funções que rodam NO SERVIDOR, chamadas pelos
 * formulários. Cada uma segue sempre a mesma receita:
 *
 *   1. Quem é você?            -> requireUser / requireGroupMember
 *   2. Os dados fazem sentido? -> validação com Zod
 *   3. Você pode fazer isso?   -> checagem de permissão
 *   4. Grava no banco e atualiza a tela.
 *
 * Mesmo que alguém pule o nosso formulário e chame a action direto,
 * ela continua protegida, porque as checagens estão aqui dentro.
 */

export type FormState = { error?: string; success?: string } | undefined;

/** IDs de quem é membro do grupo, para conferir dados enviados. */
async function getMemberIds(groupId: string): Promise<Set<string>> {
  const members = await prisma.groupMember.findMany({
    where: { groupId },
    select: { userId: true },
  });
  return new Set(members.map((m) => m.userId));
}

export async function createGroup(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();

  const parsed = groupSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const group = await prisma.group.create({
    data: {
      name: parsed.data.name,
      ownerId: user.id,
      inviteCode: generateInviteCode(),
      members: { create: { userId: user.id } },
    },
    select: { id: true },
  });

  redirect(`/grupos/${group.id}`);
}

export async function addExpense(
  groupId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireGroupMember(groupId);

  const parsed = expenseSchema.safeParse({
    description: formData.get("description"),
    amountCents: formData.get("amount"),
    paidById: formData.get("paidById"),
    participantIds: formData.getAll("participantIds"),
    date: formData.get("date"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const { description, amountCents, paidById, participantIds, date } = parsed.data;

  // Segurança: quem pagou e quem divide PRECISAM ser do grupo.
  // Sem isso, alguém poderia mandar o ID de um estranho e
  // "colocar uma dívida" na conta de quem nem está no grupo.
  const memberIds = await getMemberIds(groupId);
  const everyoneIsMember =
    memberIds.has(paidById) && participantIds.every((id) => memberIds.has(id));
  if (!everyoneIsMember) {
    return { error: "Só é possível usar pessoas que fazem parte do grupo." };
  }

  await prisma.expense.create({
    data: {
      groupId,
      description,
      amountCents,
      paidById,
      createdById: user.id,
      // Meio-dia UTC evita que o fuso horário mude o dia da despesa.
      date: new Date(`${date}T12:00:00Z`),
      splits: { create: splitEvenly(amountCents, participantIds) },
    },
  });

  revalidatePath(`/grupos/${groupId}`);
  return { success: "Despesa adicionada!" };
}

export async function deleteExpense(groupId: string, expenseId: string) {
  const user = await requireGroupMember(groupId);

  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
    select: { groupId: true, createdById: true, group: { select: { ownerId: true } } },
  });

  // A despesa precisa ser DESTE grupo. Sem essa checagem, um membro do
  // grupo A poderia apagar despesas do grupo B só trocando o ID
  // (falha conhecida como IDOR: Insecure Direct Object Reference).
  if (!expense || expense.groupId !== groupId) notFound();

  const canDelete =
    expense.createdById === user.id || expense.group.ownerId === user.id;
  if (!canDelete) {
    throw new Error("Só quem lançou a despesa ou o dono do grupo pode apagá-la.");
  }

  await prisma.expense.delete({ where: { id: expenseId } });
  revalidatePath(`/grupos/${groupId}`);
}

export async function recordSettlement(
  groupId: string,
  fromUserId: string,
  toUserId: string,
  amountCents: number,
) {
  const user = await requireGroupMember(groupId);

  const parsed = settlementSchema.safeParse({ fromUserId, toUserId, amountCents });
  if (!parsed.success) throw new Error(firstError(parsed.error));

  // Só quem paga ou quem recebe pode registrar o pagamento.
  if (user.id !== parsed.data.fromUserId && user.id !== parsed.data.toUserId) {
    throw new Error("Só quem pagou ou quem recebeu pode registrar o pagamento.");
  }

  const memberIds = await getMemberIds(groupId);
  if (!memberIds.has(parsed.data.fromUserId) || !memberIds.has(parsed.data.toUserId)) {
    throw new Error("As duas pessoas precisam ser do grupo.");
  }

  await prisma.settlement.create({ data: { groupId, ...parsed.data } });
  revalidatePath(`/grupos/${groupId}`);
}

export async function regenerateInvite(groupId: string) {
  const user = await requireGroupMember(groupId);

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    select: { ownerId: true },
  });
  if (group?.ownerId !== user.id) {
    throw new Error("Só o dono do grupo pode gerar um novo convite.");
  }

  // O link antigo para de funcionar na hora.
  await prisma.group.update({
    where: { id: groupId },
    data: { inviteCode: generateInviteCode() },
  });
  revalidatePath(`/grupos/${groupId}`);
}

export async function joinGroup(inviteCode: string) {
  const user = await requireUser();

  const group = await prisma.group.findUnique({
    where: { inviteCode },
    select: { id: true },
  });
  if (!group) notFound();

  // upsert = "cria se não existir". Clicar duas vezes não duplica.
  await prisma.groupMember.upsert({
    where: { groupId_userId: { groupId: group.id, userId: user.id } },
    create: { groupId: group.id, userId: user.id },
    update: {},
  });

  redirect(`/grupos/${group.id}`);
}
