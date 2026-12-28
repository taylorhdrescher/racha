import { describe, expect, it } from "vitest";
import { expenseSchema, groupSchema, settlementSchema } from "@/lib/validation";
import { safeRedirectPath } from "@/lib/safe-redirect";

describe("groupSchema", () => {
  it("aceita um nome válido e remove espaços das pontas", () => {
    expect(groupSchema.parse({ name: "  República  " })).toEqual({ name: "República" });
  });

  it("recusa nomes curtos ou longos demais", () => {
    expect(groupSchema.safeParse({ name: "a" }).success).toBe(false);
    expect(groupSchema.safeParse({ name: "x".repeat(61) }).success).toBe(false);
  });
});

describe("expenseSchema", () => {
  const valid = {
    description: "Mercado",
    amountCents: "150,90",
    paidById: "user_1",
    participantIds: ["user_1", "user_2"],
    date: "2026-12-28",
  };

  it("converte o valor digitado em centavos", () => {
    expect(expenseSchema.parse(valid).amountCents).toBe(15090);
  });

  it("recusa valores zero, negativos ou absurdos", () => {
    for (const amountCents of ["0", "-10", "abc", "99999999,00"]) {
      expect(expenseSchema.safeParse({ ...valid, amountCents }).success).toBe(false);
    }
  });

  it("exige ao menos um participante e uma data válida", () => {
    expect(expenseSchema.safeParse({ ...valid, participantIds: [] }).success).toBe(false);
    expect(expenseSchema.safeParse({ ...valid, date: "28/12/2026" }).success).toBe(false);
  });
});

describe("settlementSchema", () => {
  it("não deixa alguém pagar para si mesmo", () => {
    const result = settlementSchema.safeParse({
      fromUserId: "a",
      toUserId: "a",
      amountCents: 100,
    });
    expect(result.success).toBe(false);
  });
});

describe("safeRedirectPath (proteção contra open redirect)", () => {
  it("aceita caminhos internos", () => {
    expect(safeRedirectPath("/grupos/abc")).toBe("/grupos/abc");
  });

  it.each([
    "https://site-falso.com",
    "//site-falso.com",
    "/\\site-falso.com",
    "javascript:alert(1)",
    "",
    undefined,
    42,
  ])("recusa %j e usa o padrão", (value) => {
    expect(safeRedirectPath(value)).toBe("/grupos");
  });
});
