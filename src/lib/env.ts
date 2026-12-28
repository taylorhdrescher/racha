import "server-only";
import { z } from "zod";

/**
 * Valida as variáveis de ambiente assim que o servidor sobe.
 * Se faltar alguma (ou estiver errada), o app falha na hora com uma
 * mensagem clara, em vez de quebrar de um jeito misterioso depois.
 *
 * `server-only` garante que este arquivo nunca vá parar no navegador,
 * porque ele contém segredos.
 */
const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL é obrigatória"),
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, "BETTER_AUTH_SECRET precisa ter pelo menos 32 caracteres"),
  BETTER_AUTH_URL: z.url("BETTER_AUTH_URL precisa ser uma URL válida"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Variáveis de ambiente inválidas:");
  console.error(z.prettifyError(parsed.error));
  throw new Error(
    "Configure o arquivo .env (veja o .env.example) antes de rodar o app.",
  );
}

export const env = parsed.data;
