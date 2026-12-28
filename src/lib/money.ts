/**
 * Regras de dinheiro do Racha.
 *
 * Tudo aqui é "função pura": recebe dados, devolve um resultado, não
 * acessa banco nem tela. Isso deixa a lógica fácil de testar
 * (veja money.test.ts) e de entender isoladamente.
 *
 * Todos os valores estão em CENTAVOS (números inteiros).
 */

export type Transfer = {
  fromUserId: string;
  toUserId: string;
  amountCents: number;
};

export type ExpenseInput = {
  paidById: string;
  amountCents: number;
  splits: { userId: string; amountCents: number }[];
};

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** 1250 -> "R$ 12,50" */
export function formatCents(cents: number): string {
  return brl.format(cents / 100);
}

/**
 * Converte o que a pessoa digitou em centavos.
 * Aceita "12", "12,5", "12,50", "12.50", "1.234,56" e "R$ 12,50".
 * Devolve `null` se não for um valor válido.
 */
export function parseAmountToCents(input: string): number | null {
  const s = input.replace(/R\$/i, "").replace(/\s/g, "");
  if (s.length === 0) return null;

  let normalized: string;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) {
    // formato brasileiro com milhar: 1.234,56
    normalized = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d+(,\d{1,2})?$/.test(s)) {
    // 12 ou 12,50
    normalized = s.replace(",", ".");
  } else if (/^\d+(\.\d{1,2})?$/.test(s)) {
    // 12.50
    normalized = s;
  } else {
    return null;
  }

  const [reais, centavos = ""] = normalized.split(".");
  const cents = Number(reais) * 100 + Number(centavos.padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}

/**
 * Divide um valor igualmente entre as pessoas.
 *
 * O problema clássico: R$ 10,00 para 3 pessoas = 333,33... centavos.
 * Centavo não se divide, então os centavos que sobram vão, um para cada,
 * para as primeiras pessoas da lista: 334 + 333 + 333 = 1000.
 * Assim a soma das partes é SEMPRE igual ao total.
 */
export function splitEvenly(
  totalCents: number,
  userIds: string[],
): { userId: string; amountCents: number }[] {
  if (!Number.isInteger(totalCents) || totalCents <= 0) {
    throw new Error("O valor precisa ser um inteiro positivo de centavos.");
  }
  const unique = [...new Set(userIds)];
  if (unique.length === 0) {
    throw new Error("É preciso pelo menos uma pessoa para dividir.");
  }

  const base = Math.floor(totalCents / unique.length);
  const remainder = totalCents % unique.length;

  return unique.map((userId, index) => ({
    userId,
    amountCents: base + (index < remainder ? 1 : 0),
  }));
}

/**
 * Calcula o saldo de cada pessoa no grupo.
 *
 * Saldo positivo = tem dinheiro a RECEBER.
 * Saldo negativo = está DEVENDO.
 * A soma de todos os saldos é sempre zero.
 */
export function computeBalances(
  memberIds: string[],
  expenses: ExpenseInput[],
  settlements: Transfer[],
): Map<string, number> {
  const balances = new Map<string, number>(memberIds.map((id) => [id, 0]));
  const add = (userId: string, cents: number) =>
    balances.set(userId, (balances.get(userId) ?? 0) + cents);

  for (const expense of expenses) {
    add(expense.paidById, expense.amountCents); // pagou a conta inteira
    for (const split of expense.splits) {
      add(split.userId, -split.amountCents); // consumiu a sua parte
    }
  }

  for (const payment of settlements) {
    add(payment.fromUserId, payment.amountCents); // pagou parte da dívida
    add(payment.toUserId, -payment.amountCents); // recebeu, tem menos a receber
  }

  return balances;
}

/**
 * Sugere o MENOR número de pagamentos (na prática) para zerar tudo.
 *
 * Algoritmo guloso: quem mais deve paga para quem mais tem a receber,
 * e repetimos até não sobrar dívida. Com N pessoas, são no máximo
 * N - 1 pagamentos, em vez de cada um pagar cada um.
 */
export function suggestTransfers(balances: Map<string, number>): Transfer[] {
  const byAmountThenId = (
    a: { id: string; cents: number },
    b: { id: string; cents: number },
  ) => b.cents - a.cents || a.id.localeCompare(b.id);

  const creditors = [...balances]
    .filter(([, cents]) => cents > 0)
    .map(([id, cents]) => ({ id, cents }))
    .sort(byAmountThenId);
  const debtors = [...balances]
    .filter(([, cents]) => cents < 0)
    .map(([id, cents]) => ({ id, cents: -cents }))
    .sort(byAmountThenId);

  const transfers: Transfer[] = [];
  let c = 0;
  let d = 0;

  while (c < creditors.length && d < debtors.length) {
    const creditor = creditors[c];
    const debtor = debtors[d];
    const amount = Math.min(creditor.cents, debtor.cents);

    transfers.push({
      fromUserId: debtor.id,
      toUserId: creditor.id,
      amountCents: amount,
    });

    creditor.cents -= amount;
    debtor.cents -= amount;
    if (creditor.cents === 0) c++;
    if (debtor.cents === 0) d++;
  }

  return transfers;
}
