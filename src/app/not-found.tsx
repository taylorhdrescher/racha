import Link from "next/link";
import { buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="space-y-4 py-16 text-center">
      <div className="text-5xl" aria-hidden>
        🤷
      </div>
      <h1 className="text-2xl font-bold">Página não encontrada</h1>
      <p className="text-zinc-600">
        Esse endereço não existe, ou você não tem acesso a ele.
      </p>
      <Link href="/grupos" className={buttonClass}>
        Ir para meus grupos
      </Link>
    </div>
  );
}
