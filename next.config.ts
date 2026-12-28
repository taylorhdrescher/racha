import type { NextConfig } from "next";

/**
 * Cabeçalhos de segurança enviados em TODA resposta.
 * São instruções para o navegador se proteger:
 */
const securityHeaders = [
  // Proíbe que o Racha seja carregado dentro de um <iframe> de outro site
  // (protege contra "clickjacking": botão invisível por cima do nosso).
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  // Não deixa o navegador "adivinhar" o tipo de um arquivo.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Ao clicar num link externo, não vaza o endereço completo da página.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // O app não usa câmera, microfone nem localização: bloqueamos.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false, // não anuncia "X-Powered-By: Next.js"
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
