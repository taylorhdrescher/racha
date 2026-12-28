import { describe, expect, it } from "vitest";
import {
  computeBalances,
  formatCents,
  parseAmountToCents,
  splitEvenly,
  suggestTransfers,
} from "@/lib/money";

// O Intl usa um espaço "não separável" entre R$ e o número.
const normalizeSpaces = (s: string) => s.replace(/\s/g, " ");

describe("formatCents", () => {
  it("formata centavos em reais", () => {
    expect(normalizeSpaces(formatCents(1250))).toBe("R$ 12,50");
    expect(normalizeSpaces(formatCents(123456))).toBe("R$ 1.234,56");
    expect(normalizeSpaces(formatCents(0))).toBe("R$ 0,00");
  });
});

describe("parseAmountToCents", () => {
  it.each([
    ["12", 1200],
    ["12,5", 1250],
    ["12,50", 1250],
    ["12.50", 1250],
    ["1.234,56", 123456],
    ["1.500", 150000],
    ["R$ 25,90", 2590],
    [" 7 ", 700],
  ])("entende %j como %i centavos", (input, expected) => {
    expect(parseAmountToCents(input)).toBe(expected);
  });

  it.each(["", "abc", "12,345", "-5", "1,2,3", "12.5.0", "1e5"])(
    "rejeita %j",
    (input) => {
      expect(parseAmountToCents(input)).toBeNull();
    },
  );
});

describe("splitEvenly", () => {
  it("divide valores exatos igualmente", () => {
    expect(splitEvenly(900, ["a", "b", "c"])).toEqual([
      { userId: "a", amountCents: 300 },
      { userId: "b", amountCents: 300 },
      { userId: "c", amountCents: 300 },
    ]);
  });

  it("distribui os centavos que sobram sem perder nenhum", () => {
    const parts = splitEvenly(1000, ["a", "b", "c"]);
    expect(parts.map((p) => p.amountCents)).toEqual([334, 333, 333]);
    expect(parts.reduce((sum, p) => sum + p.amountCents, 0)).toBe(1000);
  });

  it("ignora pessoas repetidas", () => {
    expect(splitEvenly(100, ["a", "a", "b"])).toHaveLength(2);
  });

  it("recusa valores inválidos e lista vazia", () => {
    expect(() => splitEvenly(0, ["a"])).toThrow();
    expect(() => splitEvenly(-10, ["a"])).toThrow();
    expect(() => splitEvenly(10.5, ["a"])).toThrow();
    expect(() => splitEvenly(100, [])).toThrow();
  });
});

describe("computeBalances", () => {
  it("quem paga fica com saldo positivo e quem consome, negativo", () => {
    // Ana pagou R$ 30 de pizza dividida entre Ana, Bia e Caio.
    const balances = computeBalances(
      ["ana", "bia", "caio"],
      [
        {
          paidById: "ana",
          amountCents: 3000,
          splits: splitEvenly(3000, ["ana", "bia", "caio"]),
        },
      ],
      [],
    );
    expect(Object.fromEntries(balances)).toEqual({
      ana: 2000,
      bia: -1000,
      caio: -1000,
    });
  });

  it("pagamentos registrados reduzem a dívida", () => {
    const balances = computeBalances(
      ["ana", "bia"],
      [{ paidById: "ana", amountCents: 2000, splits: splitEvenly(2000, ["ana", "bia"]) }],
      [{ fromUserId: "bia", toUserId: "ana", amountCents: 1000 }],
    );
    expect(Object.fromEntries(balances)).toEqual({ ana: 0, bia: 0 });
  });

  it("a soma dos saldos é sempre zero", () => {
    const balances = computeBalances(
      ["a", "b", "c", "d"],
      [
        { paidById: "a", amountCents: 1000, splits: splitEvenly(1000, ["a", "b", "c"]) },
        { paidById: "b", amountCents: 777, splits: splitEvenly(777, ["b", "c", "d"]) },
        { paidById: "d", amountCents: 5001, splits: splitEvenly(5001, ["a", "b", "c", "d"]) },
      ],
      [{ fromUserId: "c", toUserId: "a", amountCents: 250 }],
    );
    const total = [...balances.values()].reduce((sum, v) => sum + v, 0);
    expect(total).toBe(0);
  });
});

describe("suggestTransfers", () => {
  it("não sugere nada quando está tudo acertado", () => {
    expect(suggestTransfers(new Map([["a", 0], ["b", 0]]))).toEqual([]);
  });

  it("quem deve paga quem tem a receber", () => {
    const transfers = suggestTransfers(
      new Map([
        ["ana", 2000],
        ["bia", -1000],
        ["caio", -1000],
      ]),
    );
    expect(transfers).toEqual([
      { fromUserId: "bia", toUserId: "ana", amountCents: 1000 },
      { fromUserId: "caio", toUserId: "ana", amountCents: 1000 },
    ]);
  });

  it("zera todos os saldos com no máximo N-1 pagamentos", () => {
    const balances = new Map([
      ["a", 4500],
      ["b", -2000],
      ["c", 1500],
      ["d", -3000],
      ["e", -1000],
    ]);
    const transfers = suggestTransfers(balances);
    expect(transfers.length).toBeLessThanOrEqual(balances.size - 1);

    const after = new Map(balances);
    for (const t of transfers) {
      after.set(t.fromUserId, after.get(t.fromUserId)! + t.amountCents);
      after.set(t.toUserId, after.get(t.toUserId)! - t.amountCents);
    }
    expect([...after.values()].every((v) => v === 0)).toBe(true);
  });
});
