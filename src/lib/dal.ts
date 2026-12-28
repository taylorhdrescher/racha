import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

/**
 * DAL = Data Access Layer (camada de acesso a dados).
 *
 * É o "porteiro" do app: TODA leitura ou escrita de dados passa por
 * aqui, e aqui conferimos quem está logado e se a pessoa tem permissão.
 * Esconder um botão na tela NÃO é segurança. Segurança é o servidor
 * recusar o pedido.
 *
 * O `cache` do React faz com que, numa mesma renderização, a sessão
 * seja buscada uma vez só, mesmo que vários componentes chamem.
 */

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
};

/** Retorna o usuário logado ou `null`, sem redirecionar. */
export const getOptionalUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  // Devolvemos só o necessário (DTO), nunca o objeto inteiro do banco.
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
  };
});

/** Exige login. Sem sessão, manda para a página de entrar. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getOptionalUser();
  if (!user) redirect("/entrar");
  return user;
}

/**
 * Exige que o usuário logado seja membro do grupo.
 *
 * Se não for, respondemos "página não encontrada" (404) em vez de
 * "acesso negado" (403): assim ninguém consegue descobrir quais IDs
 * de grupo existem tentando vários.
 */
export async function requireGroupMember(groupId: string) {
  const user = await requireUser();
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId: user.id } },
    select: { id: true },
  });
  if (!membership) notFound();
  return user;
}
