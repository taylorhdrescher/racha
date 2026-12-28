/**
 * Proteção contra "open redirect".
 *
 * Depois do login mandamos a pessoa de volta para a página onde ela
 * estava (`?next=/grupos/abc`). Se aceitássemos qualquer valor, um
 * golpista poderia mandar o link `.../entrar?next=https://site-falso.com`
 * e, depois do login, a vítima cairia no site dele achando que é o nosso.
 *
 * Aqui só aceitamos caminhos internos, que começam com uma única "/".
 */
export function safeRedirectPath(
  value: unknown,
  fallback: string = "/grupos",
): string {
  if (typeof value !== "string" || value.length === 0) return fallback;
  if (!value.startsWith("/")) return fallback;
  // "//site.com" e "/\site.com" são entendidos pelo navegador como outro site.
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
