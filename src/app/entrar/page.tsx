import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Entrar" };

export default function SignInPage() {
  return (
    // O formulário lê o ?next= da URL, que só existe na hora da
    // requisição. Por isso ele fica dentro de um <Suspense>.
    <Suspense>
      <AuthForm mode="entrar" />
    </Suspense>
  );
}
