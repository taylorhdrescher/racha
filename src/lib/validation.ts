import { z } from "zod";
import { parseAmountToCents } from "@/lib/money";

/**
 * Validação de tudo que chega dos formulários.
 *
 * Regra de segurança: NUNCA confie no que vem do navegador. Qualquer
 * pessoa pode mandar uma requisição "na mão", sem usar nosso formulário,
 * com valores negativos, textos gigantes ou campos faltando.
 * O Zod confere o formato antes de qualquer coisa chegar ao banco.
 */

const MAX_AMOUNT_CENTS = 100_000_000; // R$ 1.000.000,00

const amountSchema = z
  .string({ error: "Informe o valor." })
  .transform((value, ctx) => {
    const cents = parseAmountToCents(value);
    if (cents === null) {
      ctx.addIssue({ code: "custom", message: "Valor inválido. Use algo como 25,90." });
      return z.NEVER;
    }
    return cents;
  })
  .pipe(
    z
      .number()
      .int()
      .positive("O valor precisa ser maior que zero.")
      .max(MAX_AMOUNT_CENTS, "Valor muito alto."),
  );

const idSchema = z.string().min(1).max(64);

export const groupSchema = z.object({
  name: z
    .string({ error: "Informe o nome do grupo." })
    .trim()
    .min(2, "O nome precisa ter pelo menos 2 letras.")
    .max(60, "O nome pode ter no máximo 60 letras."),
});

export const expenseSchema = z.object({
  description: z
    .string({ error: "Informe a descrição." })
    .trim()
    .min(1, "Informe a descrição.")
    .max(100, "A descrição pode ter no máximo 100 letras."),
  amountCents: amountSchema,
  paidById: idSchema,
  participantIds: z
    .array(idSchema)
    .min(1, "Escolha pelo menos uma pessoa para dividir.")
    .max(100),
  date: z.iso.date("Data inválida."),
});

export const settlementSchema = z
  .object({
    fromUserId: idSchema,
    toUserId: idSchema,
    amountCents: z.number().int().positive().max(MAX_AMOUNT_CENTS),
  })
  .refine((data) => data.fromUserId !== data.toUserId, {
    message: "Uma pessoa não pode pagar para ela mesma.",
  });

/** Primeira mensagem de erro, para mostrar no formulário. */
export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Dados inválidos.";
}
