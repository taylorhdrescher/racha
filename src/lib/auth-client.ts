import { createAuthClient } from "better-auth/react";

/**
 * Cliente de login usado nos componentes que rodam no navegador
 * (formulários de entrar, cadastrar e o botão de sair).
 * Ele conversa com a rota /api/auth do nosso próprio servidor.
 */
export const authClient = createAuthClient();
