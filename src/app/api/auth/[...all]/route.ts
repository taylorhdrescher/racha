import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

// Todas as rotas /api/auth/* (cadastro, login, logout, sessão)
// são respondidas pelo Better Auth.
export const { GET, POST } = toNextJsHandler(auth);
