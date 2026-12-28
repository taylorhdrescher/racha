import Link from "next/link";
import { getOptionalUser } from "@/lib/dal";
import { SignOutButton } from "@/components/sign-out-button";

/**
 * Menu do topo. Ele lê a sessão (um dado de cada requisição), por isso
 * fica dentro de um <Suspense> no layout: o resto da página carrega na
 * hora e só este pedacinho espera.
 */
export async function UserMenu() {
  const user = await getOptionalUser();

  if (!user) {
    return (
      <nav className="flex items-center gap-4 text-sm font-medium">
        <Link href="/entrar" className="text-zinc-600 hover:text-zinc-900">
          Entrar
        </Link>
        <Link
          href="/cadastro"
          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-white hover:bg-emerald-700"
        >
          Criar conta
        </Link>
      </nav>
    );
  }

  return (
    <nav className="flex items-center gap-4 text-sm font-medium">
      <Link href="/grupos" className="text-zinc-600 hover:text-zinc-900">
        Meus grupos
      </Link>
      <span className="hidden text-zinc-400 sm:inline">{user.name}</span>
      <SignOutButton />
    </nav>
  );
}
