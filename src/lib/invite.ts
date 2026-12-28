import { randomBytes } from "node:crypto";

/**
 * Gera o código secreto do link de convite.
 *
 * 16 bytes aleatórios do gerador criptográfico do sistema = 128 bits,
 * ou seja, cerca de 3,4 × 10^38 combinações: inviável de adivinhar.
 * (`Math.random()` NÃO serve para isso: ele é previsível.)
 */
export function generateInviteCode(): string {
  return randomBytes(16).toString("base64url");
}
