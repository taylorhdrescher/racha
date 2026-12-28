"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { buttonClass, cardClass, inputClass, labelClass } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { safeRedirectPath } from "@/lib/safe-redirect";

type Mode = "entrar" | "cadastro";

/** Traduz os códigos de erro do Better Auth para mensagens em português. */
function translateError(code: string | undefined, status: number | undefined) {
  if (status === 429) return "Muitas tentativas. Espere um minuto e tente de novo.";
  switch (code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      // Mensagem genérica de propósito: não contamos se o erro foi no
      // e-mail ou na senha, para não ajudar quem está tentando adivinhar.
      return "E-mail ou senha incorretos.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "Já existe uma conta com esse e-mail.";
    case "PASSWORD_TOO_SHORT":
      return "A senha precisa ter pelo menos 8 caracteres.";
    case "PASSWORD_TOO_LONG":
      return "A senha pode ter no máximo 128 caracteres.";
    case "INVALID_EMAIL":
      return "E-mail inválido.";
    default:
      return "Algo deu errado. Tente novamente.";
  }
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeRedirectPath(searchParams.get("next"));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const isSignUp = mode === "cadastro";

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();

    setError(null);
    startTransition(async () => {
      const result = isSignUp
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({ email, password });

      if (result.error) {
        setError(translateError(result.error.code, result.error.status));
        return;
      }
      router.push(next);
      router.refresh();
    });
  }

  const otherHref = `${isSignUp ? "/entrar" : "/cadastro"}?next=${encodeURIComponent(next)}`;

  return (
    <div className={`${cardClass} mx-auto w-full max-w-sm`}>
      <h1 className="text-2xl font-bold">{isSignUp ? "Criar conta" : "Entrar"}</h1>
      <p className="mt-1 text-sm text-zinc-600">
        {isSignUp
          ? "Leva 10 segundos. Prometo."
          : "Bom te ver de novo! Entre para ver seus grupos."}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {isSignUp && (
          <div>
            <label htmlFor="name" className={labelClass}>
              Nome
            </label>
            <input
              id="name"
              name="name"
              required
              maxLength={60}
              autoComplete="name"
              className={inputClass}
            />
          </div>
        )}
        <div>
          <label htmlFor="email" className={labelClass}>
            E-mail
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="password" className={labelClass}>
            Senha
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            maxLength={128}
            autoComplete={isSignUp ? "new-password" : "current-password"}
            className={inputClass}
          />
          {isSignUp && (
            <p className="mt-1 text-xs text-zinc-500">Mínimo de 8 caracteres.</p>
          )}
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>
          {pending ? "Aguarde…" : isSignUp ? "Criar conta" : "Entrar"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-zinc-600">
        {isSignUp ? "Já tem conta? " : "Ainda não tem conta? "}
        <Link href={otherHref} className="font-semibold text-emerald-700 hover:underline">
          {isSignUp ? "Entrar" : "Criar conta"}
        </Link>
      </p>
    </div>
  );
}
