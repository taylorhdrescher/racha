import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";

/**
 * Configuração do login (Better Auth).
 *
 * Regra de ouro de segurança: não invente seu próprio sistema de login.
 * O Better Auth já cuida de:
 * - guardar só o HASH da senha (scrypt), nunca a senha em si;
 * - criar a sessão num cookie httpOnly (o JavaScript da página não lê);
 * - proteger contra CSRF (só aceita requisições da origem do app);
 * - limitar tentativas de login (rate limit) contra ataques de força bruta.
 */
export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: prismaAdapter(prisma, { provider: "sqlite" }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // a sessão vale 7 dias
    updateAge: 60 * 60 * 24, // e é renovada uma vez por dia de uso
  },

  rateLimit: {
    enabled: true, // por padrão só liga em produção; ligamos sempre
    window: 60, // janela de 60 segundos
    max: 100, // até 100 requisições por janela (geral)
    customRules: {
      // Login e cadastro são os alvos de força bruta: bem mais restritos.
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
    },
  },

  // Permite que Server Actions do Next.js gravem o cookie de sessão.
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
