import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { UserMenu } from "@/components/user-menu";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Racha · divida as contas sem treta", template: "%s · Racha" },
  description:
    "Divida despesas com amigos, república ou viagem e saiba exatamente quem deve pagar quem.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        <header className="border-b border-zinc-200 bg-white">
          <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between px-4">
            <Link href="/" className="text-lg font-bold tracking-tight">
              <span aria-hidden>💸</span> Racha
            </Link>
            <Suspense fallback={<div className="h-8 w-32" />}>
              <UserMenu />
            </Suspense>
          </div>
        </header>

        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">{children}</main>

        <footer className="border-t border-zinc-200 py-6 text-center text-xs text-zinc-500">
          Feito com Next.js, Prisma e Better Auth.
        </footer>
      </body>
    </html>
  );
}
